# backend/app/routes/inventory.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import InventoryState
from app.schemas import InventoryResponse

router = APIRouter(tags=["inventory"])


@router.get("/inventory", response_model=InventoryResponse)
def get_inventory(db: Session = Depends(get_db)) -> InventoryResponse:
    latest = (
        db.query(InventoryState)
        .order_by(InventoryState.last_updated.desc(), InventoryState.id.desc())
        .first()
    )

    if latest is None:
        return InventoryResponse(inbound=0, outbound=0, total=0)

    return InventoryResponse(
        inbound=latest.inbound_count,
        outbound=latest.outbound_count,
        total=latest.total_count,
    )