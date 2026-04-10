# backend/app/routes/logs.py
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MovementLogs
from app.schemas import LogResponse

router = APIRouter(tags=["logs"])


@router.get("/logs", response_model=List[LogResponse])
def get_logs(db: Session = Depends(get_db)) -> List[LogResponse]:
    logs = (
        db.query(MovementLogs)
        .order_by(MovementLogs.timestamp.desc(), MovementLogs.id.desc())
        .limit(20)
        .all()
    )
    return logs