import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship

from app.database import Base


def now_utc():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=now_utc)

    games_played = Column(Integer, default=0, nullable=False)
    wins = Column(Integer, default=0, nullable=False)
    losses = Column(Integer, default=0, nullable=False)

    rooms_hosted = relationship("Room", back_populates="host")


class RoomStatus(str, enum.Enum):
    LOBBY = "lobby"
    IN_PROGRESS = "in_progress"
    FINISHED = "finished"
    CLOSED = "closed"


class Room(Base):
    __tablename__ = "rooms"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    code = Column(String, unique=True, index=True, nullable=False)
    game_type = Column(String, default="bingo", nullable=False)
    host_id = Column(String, ForeignKey("users.id"), nullable=False)
    status = Column(Enum(RoomStatus), default=RoomStatus.LOBBY, nullable=False)
    grid_size = Column(Integer, default=5, nullable=False)
    card_mode = Column(String, default="random", nullable=False)
    created_at = Column(DateTime(timezone=True), default=now_utc)
    closed_at = Column(DateTime(timezone=True), nullable=True)

    host = relationship("User", back_populates="rooms_hosted")
    sessions = relationship("GameSession", back_populates="room")


class GameSession(Base):
    __tablename__ = "game_sessions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    room_id = Column(String, ForeignKey("rooms.id"), nullable=False)
    grid_size = Column(Integer, nullable=True)
    started_at = Column(DateTime(timezone=True), default=now_utc)
    ended_at = Column(DateTime(timezone=True), nullable=True)
    winner_id = Column(String, ForeignKey("users.id"), nullable=True)

    room = relationship("Room", back_populates="sessions")
