import random
import time
from dataclasses import dataclass, field

from app.games.sequence13.engine import (
    build_shuffled_deck,
    sort_hand,
    is_winning_hand,
    joker_assignments,
    count_jokers,
)


@dataclass
class Sequence13PlayerState:
    user_id: str
    username: str
    hand: list[dict] = field(default_factory=list)


@dataclass
class Sequence13Game:
    players: dict[str, Sequence13PlayerState] = field(default_factory=dict)
    turn_order: list[str] = field(default_factory=list)
    current_turn_index: int = 0
    phase: str = "draw"  # "draw" then "discard"

    draw_pile: list[dict] = field(default_factory=list)
    discard_pile: list[dict] = field(default_factory=list)

    turn_count: int = 0
    match_start_ts: float = 0.0
    match_end_ts: float | None = None
    winner_id: str | None = None

    def setup_players(self, user_order: list[tuple[str, str]]):
        self.turn_order = [uid for uid, _ in user_order]
        random.shuffle(self.turn_order)
        deck = build_shuffled_deck()

        for uid, username in user_order:
            hand = deck[:13]
            deck = deck[13:]
            self.players[uid] = Sequence13PlayerState(
                user_id=uid, username=username, hand=sort_hand(hand)
            )

        self.draw_pile = deck
        self.discard_pile = []
        self.match_start_ts = time.time()
        self.phase = "draw"
        self.current_turn_index = 0

    def current_player_id(self) -> str | None:
        if not self.turn_order:
            return None
        return self.turn_order[self.current_turn_index % len(self.turn_order)]

    def opponent_id(self, user_id: str) -> str | None:
        others = [uid for uid in self.turn_order if uid != user_id]
        return others[0] if others else None

    def _reshuffle_if_needed(self):
        if len(self.draw_pile) == 0 and len(self.discard_pile) > 1:
            top = self.discard_pile[-1]
            rest = self.discard_pile[:-1]
            random.shuffle(rest)
            self.draw_pile = rest
            self.discard_pile = [top]

    def draw_card(self, user_id: str, source: str) -> tuple[bool, str]:
        if self.winner_id is not None:
            return False, "Match already finished"
        if user_id != self.current_player_id():
            return False, "Not your turn"
        if self.phase != "draw":
            return False, "You must discard before drawing again"
        if source not in ("draw_pile", "discard_pile"):
            return False, "Invalid draw source"

        if source == "draw_pile":
            self._reshuffle_if_needed()
            if not self.draw_pile:
                return False, "Draw pile is empty"
            card = self.draw_pile.pop()
        else:
            if not self.discard_pile:
                return False, "Discard pile is empty"
            card = self.discard_pile.pop()

        player = self.players[user_id]
        player.hand.append(card)
        player.hand = sort_hand(player.hand)
        self.phase = "discard"
        return True, ""

    def discard_card(self, user_id: str, card_id: str) -> tuple[bool, str]:
        if self.winner_id is not None:
            return False, "Match already finished"
        if user_id != self.current_player_id():
            return False, "Not your turn"
        if self.phase != "discard":
            return False, "You must draw before discarding"

        player = self.players[user_id]
        match = next((c for c in player.hand if c["id"] == card_id), None)
        if match is None:
            return False, "Card not in hand"

        player.hand = [c for c in player.hand if c["id"] != card_id]
        self.discard_pile.append(match)
        player.hand = sort_hand(player.hand)
        self.turn_count += 1

        if is_winning_hand(player.hand):
            self.winner_id = user_id
            self.match_end_ts = time.time()
        else:
            self.current_turn_index = (self.current_turn_index + 1) % len(self.turn_order)
            self.phase = "draw"

        return True, ""

    def state_for(self, viewer_id: str) -> dict:
        finished = self.winner_id is not None
        opponent_id = self.opponent_id(viewer_id)
        viewer = self.players.get(viewer_id)
        opponent = self.players.get(opponent_id) if opponent_id else None

        assignments = joker_assignments(viewer.hand) if viewer else {}

        state = {
            "phase": self.phase,
            "current_turn": self.current_player_id(),
            "turn_count": self.turn_count,
            "draw_pile_count": len(self.draw_pile),
            "discard_top": self.discard_pile[-1] if self.discard_pile else None,
            "your_hand": [
                {**c, "substituting": assignments.get(c["id"])} if c["rank"] == "JOKER" else c
                for c in (viewer.hand if viewer else [])
            ],
            "opponent_card_count": len(opponent.hand) if opponent else 0,
            "opponent_username": opponent.username if opponent else "",
            "winner_id": self.winner_id,
            "match_start_ts": self.match_start_ts,
            "match_end_ts": self.match_end_ts,
        }

        if finished:
            state["your_final_hand"] = viewer.hand if viewer else []
            state["opponent_final_hand"] = opponent.hand if opponent else []
            state["jokers_used"] = (
                count_jokers(self.players[self.winner_id].hand) if self.winner_id in self.players else 0
            )

        return state
