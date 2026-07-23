import random
import time
from dataclasses import dataclass, field

from app.games.drawing.engine import (
    ROUND_DURATION_SECONDS,
    TOTAL_ROUNDS,
    GUESS_COOLDOWN_SECONDS,
    compute_guess_points,
    compute_artist_bonus,
    words_match,
)
from app.games.drawing.words import draw_words


@dataclass
class DrawingPlayerState:
    user_id: str
    username: str
    score: int = 0


@dataclass
class CorrectGuess:
    user_id: str
    points: int
    rank: int


@dataclass
class DrawingGame:
    players: dict[str, DrawingPlayerState] = field(default_factory=dict)
    turn_order: list[str] = field(default_factory=list)
    round_words: list[str] = field(default_factory=list)
    current_round_index: int = -1
    round_duration: int = ROUND_DURATION_SECONDS
    total_rounds: int = TOTAL_ROUNDS

    current_artist_id: str | None = None
    current_word: str | None = None
    round_start_ts: float = 0.0
    round_active: bool = False
    round_finished_early: bool = False

    strokes: list[dict] = field(default_factory=list)
    correct_guessers: dict[str, CorrectGuess] = field(default_factory=dict)
    round_score_deltas: dict[str, int] = field(default_factory=dict)
    guess_history: list[dict] = field(default_factory=list)

    last_guess_time: dict[str, float] = field(default_factory=dict)
    last_guess_text: dict[str, str] = field(default_factory=dict)

    game_over: bool = False
    round_token: int = 0

    def setup_players(self, user_order: list[tuple[str, str]]):
        self.turn_order = [uid for uid, _ in user_order]
        random.shuffle(self.turn_order)
        for uid, username in user_order:
            self.players[uid] = DrawingPlayerState(user_id=uid, username=username)
        self.round_words = draw_words(self.total_rounds)

    def start_next_round(self) -> bool:
        self.current_round_index += 1
        if self.current_round_index >= self.total_rounds or not self.turn_order:
            self.game_over = True
            return False

        self.current_artist_id = self.turn_order[
            self.current_round_index % len(self.turn_order)
        ]
        self.current_word = self.round_words[self.current_round_index]
        self.round_start_ts = time.time()
        self.round_active = True
        self.round_finished_early = False
        self.strokes = []
        self.correct_guessers = {}
        self.round_score_deltas = {}
        self.guess_history = []
        self.last_guess_time = {}
        self.last_guess_text = {}
        self.round_token += 1
        return True

    def time_remaining(self) -> float:
        if not self.round_active:
            return 0.0
        elapsed = time.time() - self.round_start_ts
        return max(0.0, self.round_duration - elapsed)

    def add_stroke(self, user_id: str, stroke: dict) -> bool:
        if user_id != self.current_artist_id or not self.round_active:
            return False
        self.strokes.append(stroke)
        return True

    def clear_canvas(self, user_id: str) -> bool:
        if user_id != self.current_artist_id or not self.round_active:
            return False
        self.strokes = []
        return True

    def undo_stroke(self, user_id: str) -> bool:
        if user_id != self.current_artist_id or not self.round_active:
            return False
        if self.strokes:
            self.strokes.pop()
        return True

    def eligible_guesser_count(self) -> int:
        return sum(1 for uid in self.players if uid != self.current_artist_id)

    def submit_guess(self, user_id: str, text: str) -> dict:
        if not self.round_active:
            return {"accepted": False, "reason": "round_inactive"}
        if user_id == self.current_artist_id:
            return {"accepted": False, "reason": "artist_cannot_guess"}
        if user_id in self.correct_guessers:
            return {"accepted": False, "reason": "already_correct"}

        now = time.time()
        last_time = self.last_guess_time.get(user_id, 0)
        if now - last_time < GUESS_COOLDOWN_SECONDS:
            return {"accepted": False, "reason": "cooldown"}

        normalized = " ".join(text.strip().lower().split())
        if not normalized:
            return {"accepted": False, "reason": "empty"}
        if self.last_guess_text.get(user_id) == normalized:
            return {"accepted": False, "reason": "duplicate"}

        self.last_guess_time[user_id] = now
        self.last_guess_text[user_id] = normalized

        is_correct = words_match(normalized, self.current_word)
        remaining = self.time_remaining()

        entry = {
            "user_id": user_id,
            "username": self.players[user_id].username,
            "text": text.strip()[:80],
            "correct": is_correct,
            "timestamp": now,
        }
        self.guess_history.append(entry)

        if not is_correct:
            return {"accepted": True, "correct": False}

        rank = len(self.correct_guessers) + 1
        points = compute_guess_points(remaining, self.round_duration)
        self.correct_guessers[user_id] = CorrectGuess(user_id=user_id, points=points, rank=rank)
        self.players[user_id].score += points
        self.round_score_deltas[user_id] = self.round_score_deltas.get(user_id, 0) + points

        if rank == 1 and self.current_artist_id:
            bonus = 100 + compute_artist_bonus(remaining, self.round_duration)
            self.players[self.current_artist_id].score += bonus
            self.round_score_deltas[self.current_artist_id] = (
                self.round_score_deltas.get(self.current_artist_id, 0) + bonus
            )

        round_over = len(self.correct_guessers) >= self.eligible_guesser_count()
        if round_over:
            self.round_finished_early = True

        return {
            "accepted": True,
            "correct": True,
            "rank": rank,
            "points": points,
            "round_over": round_over,
        }

    def end_round(self):
        self.round_active = False

    def public_state(self, viewer_id: str | None = None) -> dict:
        reveal_word = (
            not self.round_active
            or viewer_id == self.current_artist_id
            or viewer_id in self.correct_guessers
        )
        return {
            "round_number": self.current_round_index + 1,
            "total_rounds": self.total_rounds,
            "current_artist_id": self.current_artist_id,
            "word_length": len(self.current_word) if self.current_word else 0,
            "word": self.current_word if reveal_word else None,
            "round_active": self.round_active,
            "time_remaining": round(self.time_remaining()),
            "round_duration": self.round_duration,
            "strokes": self.strokes,
            "correct_guessers": list(self.correct_guessers.keys()),
            "round_score_deltas": self.round_score_deltas,
            "guess_history": [
                {
                    "user_id": g["user_id"],
                    "username": g["username"],
                    "text": g["text"] if (g["correct"] and reveal_word) or not g["correct"] else "",
                    "correct": g["correct"],
                }
                for g in self.guess_history
            ],
            "game_over": self.game_over,
            "players": {
                uid: {"username": p.username, "score": p.score}
                for uid, p in self.players.items()
            },
        }
