# backend/app/models.py
from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String

from app.database import Base


class InventoryState(Base):
    __tablename__ = "inventory_state"

    id = Column(Integer, primary_key=True, index=True)
    inbound_count = Column(Integer, default=0, nullable=False)
    outbound_count = Column(Integer, default=0, nullable=False)
    total_count = Column(Integer, default=0, nullable=False)
    last_updated = Column(DateTime, default=datetime.utcnow, nullable=False)


class MovementLogs(Base):
    __tablename__ = "movement_logs"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String, nullable=False)  # INBOUND or OUTBOUND
    object_id = Column(Integer, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)