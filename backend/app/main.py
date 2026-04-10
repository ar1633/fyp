# backend/app/main.py
import asyncio
import random
from datetime import datetime
from typing import Dict, Any

from fastapi import FastAPI

from app.database import Base, SessionLocal, engine
from app.models import InventoryState, MovementLogs
from app.routes.inventory import router as inventory_router
from app.routes.logs import router as logs_router
from app.routes.websocket import manager, router as websocket_router

app = FastAPI(title="Warehouse Monitoring Backend")

app.include_router(inventory_router)
app.include_router(logs_router)
app.include_router(websocket_router)


def _simulate_step() -> Dict[str, Any]:
    db = SessionLocal()
    try:
        inventory = (
            db.query(InventoryState)
            .order_by(InventoryState.id.desc())
            .first()
        )

        if inventory is None:
            inventory = InventoryState(
                inbound_count=0,
                outbound_count=0,
                total_count=0,
                last_updated=datetime.utcnow(),
            )
            db.add(inventory)
            db.flush()

        event_type = random.choice(["INBOUND", "OUTBOUND"])

        if event_type == "INBOUND":
            inventory.inbound_count += 1
            inventory.total_count += 1
        else:
            inventory.outbound_count += 1
            inventory.total_count = max(0, inventory.total_count - 1)

        inventory.last_updated = datetime.utcnow()

        now = datetime.utcnow()
        movement = MovementLogs(
            event_type=event_type,
            object_id=inventory.inbound_count + inventory.outbound_count,
            timestamp=now,
        )
        db.add(movement)
        db.commit()
        db.refresh(inventory)

        return {
            "inbound": inventory.inbound_count,
            "outbound": inventory.outbound_count,
            "total": inventory.total_count,
            "event": {
                "event_type": movement.event_type,
                "object_id": movement.object_id,
                "timestamp": movement.timestamp.isoformat(),
            },
        }
    finally:
        db.close()


async def _simulation_loop() -> None:
    while True:
        await asyncio.sleep(2)
        payload = await asyncio.to_thread(_simulate_step)
        await manager.broadcast_json(
            {
                "type": "update",
                "inbound": payload["inbound"],
                "outbound": payload["outbound"],
                "total": payload["total"],
            }
        )
        await manager.broadcast_json(
            {
                "type": "event",
                **payload["event"],
            }
        )


@app.on_event("startup")
async def on_startup() -> None:
    await asyncio.to_thread(lambda: Base.metadata.create_all(bind=engine))
    app.state.simulation_task = asyncio.create_task(_simulation_loop())


@app.on_event("shutdown")
async def on_shutdown() -> None:
    task = getattr(app.state, "simulation_task", None)
    if task is not None:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass