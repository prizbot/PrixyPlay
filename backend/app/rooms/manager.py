import random
import string
import threading
from dataclasses import dataclass, field
from typing import Optional

MIN_PLAYERS = 2
MAX_PLAYERS = 10

GAME_LIMITS: dict[str, tuple[int, int]] = {
    "bingo": (2, 10),
    "drawing": (2, 8),
    "sequence13": (2, 2),
}


def get_limits(game_type: str) -> tuple[int, int]:
    return GAME_LIMITS.get(game_type, (MIN_PLAYERS, MAX_PLAYERS))


def generate_room_code() -> str:
    chars = string.ascii_uppercase + string.digits
    return "".join(random.choices(chars, k=6))


@dataclass
class RoomPlayer:
    user_id: str
    username: str
    sid: Optional[str] = None
    connected: bool = True
    is_host: bool = False
    ready: bool = True


@dataclass
class Room:
    code: str
    game_type: str
    host_id: str
    db_room_id: str
    status: str = "lobby"
    grid_size: int = 5
    card_mode: str = "random"
    players: dict[str, RoomPlayer] = field(default_factory=dict)
    join_order: list[str] = field(default_factory=list)
    game_state: Optional[object] = None
    db_session_id: Optional[str] = None

    def player_list(self) -> list[dict]:
        return [
            {
                "user_id": p.user_id,
                "username": p.username,
                "is_host": p.is_host,
                "connected": p.connected,
                "ready": p.ready,
            }
            for p in (self.players[uid] for uid in self.join_order)
            if p.user_id in self.players
        ]

    def connected_count(self) -> int:
        return sum(1 for p in self.players.values() if p.connected)

    @property
    def limits(self) -> tuple[int, int]:
        return get_limits(self.game_type)


class RoomManager:
    def __init__(self):
        self._rooms: dict[str, Room] = {}
        self._sid_to_room: dict[str, str] = {}
        self._sid_to_user: dict[str, str] = {}
        self._lock = threading.Lock()

    def create_room(self, host_id: str, host_username: str, db_room_id: str, game_type: str = "bingo") -> Room:
        with self._lock:
            code = generate_room_code()
            while code in self._rooms:
                code = generate_room_code()
            room = Room(code=code, game_type=game_type, host_id=host_id, db_room_id=db_room_id)
            player = RoomPlayer(user_id=host_id, username=host_username, is_host=True)
            room.players[host_id] = player
            room.join_order.append(host_id)
            self._rooms[code] = room
            return room

    def get_room(self, code: str) -> Optional[Room]:
        return self._rooms.get(code.upper())

    def join_room(self, code: str, user_id: str, username: str) -> tuple[Optional[Room], Optional[str]]:
        with self._lock:
            room = self._rooms.get(code.upper())
            if room is None:
                return None, "Room not found"
            if room.status != "lobby" and user_id not in room.players:
                return None, "Game already in progress"
            if user_id in room.players:
                room.players[user_id].connected = True
                return room, None
            _, max_players = get_limits(room.game_type)
            if len(room.players) >= max_players:
                return None, "Room is full"
            player = RoomPlayer(user_id=user_id, username=username, is_host=False)
            room.players[user_id] = player
            room.join_order.append(user_id)
            return room, None

    def bind_socket(self, sid: str, code: str, user_id: str):
        with self._lock:
            self._sid_to_room[sid] = code.upper()
            self._sid_to_user[sid] = user_id
            room = self._rooms.get(code.upper())
            if room and user_id in room.players:
                room.players[user_id].sid = sid

    def get_room_by_sid(self, sid: str) -> Optional[Room]:
        code = self._sid_to_room.get(sid)
        if not code:
            return None
        return self._rooms.get(code)

    def get_user_by_sid(self, sid: str) -> Optional[str]:
        return self._sid_to_user.get(sid)

    def leave_room(self, code: str, user_id: str) -> Optional[Room]:
        with self._lock:
            room = self._rooms.get(code.upper())
            if not room:
                return None
            room.players.pop(user_id, None)
            room.join_order = [u for u in room.join_order if u != user_id]
            return room

    def disconnect_socket(self, sid: str):
        with self._lock:
            code = self._sid_to_room.pop(sid, None)
            self._sid_to_user.pop(sid, None)
            if not code:
                return None
            room = self._rooms.get(code)
            if room:
                for p in room.players.values():
                    if p.sid == sid:
                        p.connected = False
            return room

    def close_room(self, code: str):
        with self._lock:
            self._rooms.pop(code.upper(), None)

    def rebind_host(self, room: Room, new_host_id: str):
        for p in room.players.values():
            p.is_host = p.user_id == new_host_id
        room.host_id = new_host_id


room_manager = RoomManager()
