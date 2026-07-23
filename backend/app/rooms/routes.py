from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Room as DBRoom, RoomStatus
from app.schemas import RoomOut, RoomJoin, RoomCreate
from app.auth.dependencies import get_current_user
from app.rooms.manager import room_manager, get_limits

SUPPORTED_GAME_TYPES = ("bingo", "drawing", "sequence13")

router = APIRouter(prefix="/api/rooms", tags=["rooms"])


@router.post("/create", response_model=RoomOut)
def create_room(
    payload: RoomCreate = RoomCreate(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    game_type = payload.game_type if payload.game_type in SUPPORTED_GAME_TYPES else "bingo"

    db_room = DBRoom(host_id=current_user.id, code="", game_type=game_type)
    db.add(db_room)
    db.flush()

    room = room_manager.create_room(
        host_id=current_user.id,
        host_username=current_user.username,
        db_room_id=db_room.id,
        game_type=game_type,
    )
    db_room.code = room.code
    db.commit()
    db.refresh(db_room)

    return RoomOut.model_validate(db_room)


@router.post("/join")
def join_room_check(
    payload: RoomJoin,
    current_user: User = Depends(get_current_user),
):
    room = room_manager.get_room(payload.code)
    if room is None:
        raise HTTPException(status_code=404, detail="Room not found")
    if room.status != "lobby" and current_user.id not in room.players:
        raise HTTPException(status_code=400, detail="Game already in progress")
    _, max_players = get_limits(room.game_type)
    if len(room.players) >= max_players and current_user.id not in room.players:
        raise HTTPException(status_code=400, detail="Room is full")
    return {"code": room.code, "game_type": room.game_type}


@router.get("/{code}", response_model=RoomOut)
def get_room(code: str, db: Session = Depends(get_db)):
    db_room = db.query(DBRoom).filter(DBRoom.code == code.upper()).first()
    if not db_room:
        raise HTTPException(status_code=404, detail="Room not found")
    return RoomOut.model_validate(db_room)
