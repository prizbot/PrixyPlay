import asyncio
import time
from datetime import datetime, timezone

from app.websocket.sio_server import sio
from app.rooms.manager import room_manager, get_limits
from app.games.bingo.game import BingoGame
from app.games.bingo.engine import SUPPORTED_GRID_SIZES
from app.games.drawing.game import DrawingGame
from app.games.sequence13.game import Sequence13Game
from app.games.sequence13.engine import count_jokers as seq13_count_jokers
from app.database import SessionLocal
from app.models import User, Room as DBRoom, GameSession, RoomStatus
from app.auth.dependencies import get_user_from_token


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def emit_room_state(room):
    min_players, max_players = get_limits(room.game_type)
    await sio.emit(
        "room_state",
        {
            "code": room.code,
            "game_type": room.game_type,
            "status": room.status,
            "host_id": room.host_id,
            "players": room.player_list(),
            "grid_size": room.grid_size,
            "card_mode": room.card_mode,
            "min_players": min_players,
            "max_players": max_players,
        },
        room=room.code,
    )


async def emit_game_state(room):
    if room.game_state is None:
        return
    await sio.emit("game_state", room.game_state.public_state(), room=room.code)


async def send_private_card(room, user_id: str):
    if room.game_state is None:
        return
    card = room.game_state.private_card_for(user_id)
    player = room.players.get(user_id)
    if player and player.sid and card:
        await sio.emit("your_card", {"card": card}, to=player.sid)


def authenticate(token: str):
    db = SessionLocal()
    try:
        return get_user_from_token(token, db)
    finally:
        db.close()


@sio.event
async def connect(sid, environ, auth):
    token = (auth or {}).get("token")
    if not token:
        return False
    user = authenticate(token)
    if not user:
        return False
    return True


@sio.event
async def disconnect(sid):
    room = room_manager.disconnect_socket(sid)
    if room is None:
        return

    user_id = None
    for p in room.players.values():
        if p.sid == sid:
            user_id = p.user_id
            break

    if user_id == room.host_id:
        await sio.emit(
            "room_closed",
            {"reason": "Host disconnected. Room has been closed."},
            room=room.code,
        )
        room_manager.close_room(room.code)
        db = SessionLocal()
        try:
            db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
            if db_room:
                db_room.status = RoomStatus.CLOSED
                db.commit()
        finally:
            db.close()
        return

    if room.game_type == "bingo" and room.game_state is not None:
        game = room.game_state
        if game.winner_id is None and game.current_player_id() == user_id:
            game.advance_turn()
            await emit_game_state(room)
    elif room.game_type == "drawing" and room.game_state is not None:
        game = room.game_state
        if game.round_active and game.current_artist_id == user_id:
            await finish_drawing_round(room)

    await emit_room_state(room)
    await sio.emit(
        "player_disconnected",
        {"user_id": user_id},
        room=room.code,
    )


@sio.on("join_room")
async def join_room(sid, data):
    token = data.get("token")
    code = data.get("code")
    user = authenticate(token)
    if not user or not code:
        await sio.emit("error", {"message": "Invalid join request"}, to=sid)
        return

    room, error = room_manager.join_room(code, user.id, user.username)
    if error:
        await sio.emit("error", {"message": error}, to=sid)
        return

    await sio.enter_room(sid, room.code)
    room_manager.bind_socket(sid, room.code, user.id)

    await emit_room_state(room)
    if room.status == "in_progress" and room.game_state is not None:
        if room.game_type == "bingo":
            await emit_game_state(room)
            await send_private_card(room, user.id)
        elif room.game_type == "drawing":
            await sio.emit("drawing_state", room.game_state.public_state(viewer_id=user.id), to=sid)
        elif room.game_type == "sequence13":
            await sio.emit("seq13_state", room.game_state.state_for(user.id), to=sid)

    await sio.emit(
        "chat_message",
        {
            "username": "System",
            "message": f"{user.username} joined the room",
            "system": True,
            "timestamp": now_iso(),
        },
        room=room.code,
    )


@sio.on("leave_room")
async def leave_room(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id:
        return

    await sio.leave_room(sid, room.code)

    if user_id == room.host_id:
        await sio.emit(
            "room_closed",
            {"reason": "Host left. Room has been closed."},
            room=room.code,
        )
        room_manager.close_room(room.code)
        return

    room_manager.leave_room(room.code, user_id)
    await emit_room_state(room)
    await sio.emit(
        "chat_message",
        {
            "username": "System",
            "message": "A player left the room",
            "system": True,
            "timestamp": now_iso(),
        },
        room=room.code,
    )


@sio.on("start_game")
async def start_game(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or user_id != room.host_id:
        await sio.emit("error", {"message": "Only the host can start the game"}, to=sid)
        return

    min_players, _ = get_limits(room.game_type)
    if room.connected_count() < min_players:
        await sio.emit(
            "error",
            {"message": f"At least {min_players} players are required to start"},
            to=sid,
        )
        return

    if room.game_type == "drawing":
        await start_drawing_game(room, data)
    elif room.game_type == "sequence13":
        await start_sequence13_game(room, data)
    else:
        await start_bingo_game(room, data)


async def start_bingo_game(room, data):
    grid_size = int(data.get("grid_size", 5))
    if grid_size not in SUPPORTED_GRID_SIZES:
        grid_size = 5
    card_mode = data.get("card_mode", "random")
    if card_mode not in ("random", "custom"):
        card_mode = "random"

    room.grid_size = grid_size
    room.card_mode = card_mode
    room.status = "in_progress"

    connected_players = [
        (uid, p.username) for uid, p in room.players.items() if p.connected
    ]
    game = BingoGame(grid_size=grid_size, card_mode=card_mode)
    game.setup_players(connected_players)
    room.game_state = game

    db = SessionLocal()
    try:
        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        session = GameSession(room_id=db_room.id, grid_size=grid_size)
        db.add(session)
        db.commit()
        db.refresh(session)
        room.db_session_id = session.id
        if db_room:
            db_room.status = RoomStatus.IN_PROGRESS
            db_room.grid_size = grid_size
            db_room.card_mode = card_mode
            db.commit()
    finally:
        db.close()

    await emit_room_state(room)
    await emit_game_state(room)

    if card_mode == "random":
        for uid in room.players:
            await send_private_card(room, uid)
    else:
        await sio.emit(
            "submit_card_required",
            {"grid_size": grid_size},
            room=room.code,
        )


@sio.on("submit_card")
async def submit_card(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "bingo":
        return

    card = data.get("card")
    valid, error = room.game_state.submit_custom_card(user_id, card)
    if not valid:
        await sio.emit("error", {"message": error}, to=sid)
        return

    await send_private_card(room, user_id)
    await emit_game_state(room)
    await sio.emit(
        "card_confirmed",
        {"user_id": user_id},
        room=room.code,
    )

    if room.game_state.all_cards_ready():
        await sio.emit("all_cards_ready", {}, room=room.code)


async def finalize_bingo_game(room):
    db = SessionLocal()
    try:
        game = room.game_state
        if room.db_session_id:
            session = db.query(GameSession).filter(GameSession.id == room.db_session_id).first()
            if session:
                session.ended_at = datetime.now(timezone.utc)
                session.winner_id = game.winner_id
                db.commit()

        for uid in game.players:
            user = db.query(User).filter(User.id == uid).first()
            if user:
                user.games_played += 1
                if uid == game.winner_id:
                    user.wins += 1
                else:
                    user.losses += 1
        db.commit()

        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        if db_room:
            db_room.status = RoomStatus.FINISHED
            db.commit()
    finally:
        db.close()
    room.status = "finished"


@sio.on("pick_number")
async def pick_number(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "bingo":
        return

    try:
        number = int(data.get("number"))
    except (TypeError, ValueError):
        await sio.emit("error", {"message": "Invalid number"}, to=sid)
        return

    success, error = room.game_state.pick_number(user_id, number)
    if not success:
        await sio.emit("error", {"message": error}, to=sid)
        return

    await emit_game_state(room)
    await sio.emit(
        "number_picked",
        {"number": number, "by": user_id},
        room=room.code,
    )

    if room.game_state.winner_id:
        await finalize_bingo_game(room)
        await sio.emit(
            "game_won",
            {
                "winner_id": room.game_state.winner_id,
                "rankings": room.game_state.rankings,
            },
            room=room.code,
        )


@sio.on("replay")
async def replay(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or user_id != room.host_id:
        await sio.emit("error", {"message": "Only the host can restart the game"}, to=sid)
        return

    room.status = "lobby"
    room.game_state = None
    room.db_session_id = None

    db = SessionLocal()
    try:
        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        if db_room:
            db_room.status = RoomStatus.LOBBY
            db.commit()
    finally:
        db.close()

    await emit_room_state(room)
    await sio.emit("returned_to_lobby", {}, room=room.code)


@sio.on("chat_message")
async def chat_message(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id:
        return

    player = room.players.get(user_id)
    text = str(data.get("message", "")).strip()[:500]
    if not text or not player:
        return

    await sio.emit(
        "chat_message",
        {
            "username": player.username,
            "message": text,
            "system": False,
            "timestamp": now_iso(),
        },
        room=room.code,
    )


# ---------------------------------------------------------------------------
# Drawing game
# ---------------------------------------------------------------------------


async def start_drawing_game(room, data):
    room.status = "in_progress"
    connected_players = [
        (uid, p.username) for uid, p in room.players.items() if p.connected
    ]
    game = DrawingGame()
    game.setup_players(connected_players)
    room.game_state = game

    db = SessionLocal()
    try:
        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        session = GameSession(room_id=db_room.id, grid_size=None)
        db.add(session)
        db.commit()
        db.refresh(session)
        room.db_session_id = session.id
        if db_room:
            db_room.status = RoomStatus.IN_PROGRESS
            db.commit()
    finally:
        db.close()

    await emit_room_state(room)
    await start_next_drawing_round(room)


async def broadcast_drawing_state(room):
    game = room.game_state
    if not game:
        return
    for uid, p in room.players.items():
        if p.sid:
            await sio.emit("drawing_state", game.public_state(viewer_id=uid), to=p.sid)


async def start_next_drawing_round(room):
    game = room.game_state
    if not game:
        return

    has_next = game.start_next_round()
    if not has_next:
        await finalize_drawing_game(room)
        return

    artist = room.players.get(game.current_artist_id)
    await sio.emit(
        "round_started",
        {
            "artist_id": game.current_artist_id,
            "artist_name": artist.username if artist else "",
            "round_number": game.current_round_index + 1,
            "total_rounds": game.total_rounds,
            "word_length": len(game.current_word),
            "round_duration": game.round_duration,
        },
        room=room.code,
    )
    if artist and artist.sid:
        await sio.emit("your_word", {"word": game.current_word}, to=artist.sid)

    await broadcast_drawing_state(room)

    token = game.round_token
    asyncio.create_task(schedule_round_timeout(room, token))


async def schedule_round_timeout(room, token):
    game = room.game_state
    if not game:
        return
    await asyncio.sleep(game.round_duration + 1)
    current_game = room.game_state
    if current_game and current_game is game and current_game.round_token == token and current_game.round_active:
        await finish_drawing_round(room)


async def finish_drawing_round(room):
    game = room.game_state
    if not game or not game.round_active:
        return
    game.end_round()
    await broadcast_drawing_state(room)
    await sio.emit(
        "round_ended",
        {
            "word": game.current_word,
            "score_deltas": game.round_score_deltas,
            "players": {uid: {"username": p.username, "score": p.score} for uid, p in game.players.items()},
        },
        room=room.code,
    )
    asyncio.create_task(advance_round_after_delay(room, game.round_token))


async def advance_round_after_delay(room, token):
    await asyncio.sleep(4)
    game = room.game_state
    if game and game.round_token == token:
        await start_next_drawing_round(room)


async def finalize_drawing_game(room):
    game = room.game_state
    room.status = "finished"
    top_score = max((p.score for p in game.players.values()), default=0)
    winners = [uid for uid, p in game.players.items() if p.score == top_score]

    db = SessionLocal()
    try:
        for uid in game.players:
            user = db.query(User).filter(User.id == uid).first()
            if user:
                user.games_played += 1
                if uid in winners:
                    user.wins += 1
                else:
                    user.losses += 1
        db.commit()

        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        if db_room:
            db_room.status = RoomStatus.FINISHED
            db.commit()

        if room.db_session_id:
            session = db.query(GameSession).filter(GameSession.id == room.db_session_id).first()
            if session:
                session.ended_at = datetime.now(timezone.utc)
                session.winner_id = winners[0] if winners else None
                db.commit()
    finally:
        db.close()

    await sio.emit(
        "drawing_game_over",
        {
            "winners": winners,
            "players": {uid: {"username": p.username, "score": p.score} for uid, p in game.players.items()},
        },
        room=room.code,
    )


@sio.on("draw_stroke")
async def draw_stroke(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "drawing":
        return
    stroke = data.get("stroke")
    if not isinstance(stroke, dict):
        return
    if room.game_state.add_stroke(user_id, stroke):
        await sio.emit("draw_stroke", {"stroke": stroke}, room=room.code, skip_sid=sid)


@sio.on("draw_clear")
async def draw_clear(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "drawing":
        return
    if room.game_state.clear_canvas(user_id):
        await sio.emit("draw_clear", {}, room=room.code, skip_sid=sid)


@sio.on("draw_undo")
async def draw_undo(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "drawing":
        return
    if room.game_state.undo_stroke(user_id):
        await sio.emit("draw_undo", {}, room=room.code, skip_sid=sid)


@sio.on("typing")
async def typing(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id:
        return
    player = room.players.get(user_id)
    if not player:
        return
    await sio.emit(
        "typing",
        {"user_id": user_id, "username": player.username},
        room=room.code,
        skip_sid=sid,
    )


@sio.on("submit_guess")
async def submit_guess(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "drawing":
        return

    text = str(data.get("text", ""))[:200]
    if not text.strip():
        return

    game = room.game_state
    result = game.submit_guess(user_id, text)
    if not result.get("accepted"):
        return

    player = room.players.get(user_id)
    username = player.username if player else ""

    if result.get("correct"):
        await sio.emit(
            "guess_result",
            {
                "user_id": user_id,
                "username": username,
                "correct": True,
                "points": result["points"],
                "rank": result["rank"],
            },
            room=room.code,
        )
        await broadcast_drawing_state(room)
        if result.get("round_over"):
            await finish_drawing_round(room)
    else:
        await sio.emit(
            "guess_result",
            {
                "user_id": user_id,
                "username": username,
                "correct": False,
                "text": text.strip()[:80],
            },
            room=room.code,
        )


# ---------------------------------------------------------------------------
# Sequence 13
# ---------------------------------------------------------------------------


async def broadcast_sequence13_state(room):
    game = room.game_state
    if not game:
        return
    for uid, p in room.players.items():
        if p.sid:
            await sio.emit("seq13_state", game.state_for(uid), to=p.sid)


async def start_sequence13_game(room, data):
    room.status = "in_progress"
    connected_players = [
        (uid, p.username) for uid, p in room.players.items() if p.connected
    ]
    if len(connected_players) != 2:
        await sio.emit(
            "error",
            {"message": "Sequence 13 requires exactly 2 players"},
            room=room.code,
        )
        room.status = "lobby"
        return

    game = Sequence13Game()
    game.setup_players(connected_players)
    room.game_state = game

    db = SessionLocal()
    try:
        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        session = GameSession(room_id=db_room.id, grid_size=None)
        db.add(session)
        db.commit()
        db.refresh(session)
        room.db_session_id = session.id
        if db_room:
            db_room.status = RoomStatus.IN_PROGRESS
            db.commit()
    finally:
        db.close()

    await emit_room_state(room)
    await sio.emit(
        "seq13_match_started",
        {"turn_order": game.turn_order, "current_turn": game.current_player_id()},
        room=room.code,
    )
    await broadcast_sequence13_state(room)


async def finalize_sequence13_game(room):
    game = room.game_state
    room.status = "finished"

    db = SessionLocal()
    try:
        for uid in game.players:
            user = db.query(User).filter(User.id == uid).first()
            if user:
                user.games_played += 1
                if uid == game.winner_id:
                    user.wins += 1
                else:
                    user.losses += 1
        db.commit()

        db_room = db.query(DBRoom).filter(DBRoom.code == room.code).first()
        if db_room:
            db_room.status = RoomStatus.FINISHED
            db.commit()

        if room.db_session_id:
            session = db.query(GameSession).filter(GameSession.id == room.db_session_id).first()
            if session:
                session.ended_at = datetime.now(timezone.utc)
                session.winner_id = game.winner_id
                db.commit()
    finally:
        db.close()

    winner = game.players.get(game.winner_id)
    duration = round((game.match_end_ts or time.time()) - game.match_start_ts)

    await sio.emit(
        "seq13_match_over",
        {
            "winner_id": game.winner_id,
            "winner_username": winner.username if winner else "",
            "turn_count": game.turn_count,
            "duration_seconds": duration,
            "draw_pile_remaining": len(game.draw_pile),
            "jokers_used": seq13_count_jokers(winner.hand) if winner else 0,
            "hands": {uid: p.hand for uid, p in game.players.items()},
            "usernames": {uid: p.username for uid, p in game.players.items()},
        },
        room=room.code,
    )


@sio.on("seq13_draw")
async def seq13_draw(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "sequence13":
        return

    source = data.get("source")
    success, error = room.game_state.draw_card(user_id, source)
    if not success:
        await sio.emit("error", {"message": error}, to=sid)
        return

    await broadcast_sequence13_state(room)
    await sio.emit(
        "seq13_event",
        {"type": "draw", "user_id": user_id, "source": source},
        room=room.code,
    )


@sio.on("seq13_discard")
async def seq13_discard(sid, data):
    room = room_manager.get_room_by_sid(sid)
    user_id = room_manager.get_user_by_sid(sid)
    if not room or not user_id or room.game_state is None or room.game_type != "sequence13":
        return

    card_id = data.get("card_id")
    success, error = room.game_state.discard_card(user_id, card_id)
    if not success:
        await sio.emit("error", {"message": error}, to=sid)
        return

    await broadcast_sequence13_state(room)
    await sio.emit(
        "seq13_event",
        {"type": "discard", "user_id": user_id, "card_id": card_id},
        room=room.code,
    )

    if room.game_state.winner_id:
        await finalize_sequence13_game(room)
