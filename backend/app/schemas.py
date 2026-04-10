# backend/app/schemas.py
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class InventoryResponse(BaseModel):
    inbound: int
    outbound: int
    total: int


class LogResponse(BaseModel):
    id: int
    event_type: str
    object_id: int
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)