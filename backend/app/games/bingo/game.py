import random
from dataclasses import dataclass, field

from app.games.bingo.engine import (
    BingoPlayerState,
    generate_random_card,
    validate_custom_card,
    cross_number,
    has_won,
    letters_struck,
    winning_word,
    lines_to_win,
)


@dataclass
class BingoGame:
    grid_size: int
    card_mode: str
    players: dict[str, BingoPlayerState] = field(default_factory=dict)
    turn_order: list[str] = field(default_factory=list)
    current_turn_index: int = 0
    called_numbers: set = field(default_factory=set)
    winner_id: str | None = None
    rankings: list[str] = field(default_factory=list)
    started: bool = False

    @property
    def max_number(self) -> int:
        return self.grid_size * self.grid_size

    def setup_players(self, user_order: list[tuple[str, str]]):
        self.turn_order = [uid for uid, _ in user_order]
        random.shuffle(self.turn_order)
        for uid, username in user_order:
            card = generate_random_card(self.grid_size) if self.card_mode == "random" else None
            self.players[uid] = BingoPlayerState(
                user_id=uid,
                username=username,
                card=card if card else [],
                has_submitted_card=card is not None,
            )

    def submit_custom_card(self, user_id: str, card: list[list[int]]) -> tuple[bool, str]:
        valid, error = validate_custom_card(card, self.grid_size)
        if not valid:
            return False, error
        player = self.players.get(user_id)
        if not player:
            return False, "Player not found"
        player.card = card
        player.has_submitted_card = True
        return True, ""

    def all_cards_ready(self) -> bool:
        return all(p.has_submitted_card for p in self.players.values())

    def current_player_id(self) -> str | None:
        if not self.turn_order:
            return None
        return self.turn_order[self.current_turn_index % len(self.turn_order)]

    def advance_turn(self):
        self.current_turn_index = (self.current_turn_index + 1) % len(self.turn_order)

    def pick_number(self, user_id: str, number: int) -> tuple[bool, str]:
        if self.winner_id:
            return False, "Game already finished"
        if user_id != self.current_player_id():
            return False, "Not your turn"
        if number < 1 or number > self.max_number:
            return False, "Invalid number"
        if number in self.called_numbers:
            return False, "Number already called"

        self.called_numbers.add(number)
        for player in self.players.values():
            cross_number(player, number, self.grid_size)

        winners = [p for p in self.players.values() if has_won(p, self.grid_size)]
        if winners:
            winner = winners[0]
            self.winner_id = winner.user_id
            self.rankings = sorted(
                self.players.keys(),
                key=lambda uid: (
                    0 if uid == winner.user_id else 1,
                    -len(self.players[uid].completed_lines),
                ),
            )
        else:
            self.advance_turn()

        return True, ""

    def public_state(self) -> dict:
        finished = self.winner_id is not None
        return {
            "grid_size": self.grid_size,
            "card_mode": self.card_mode,
            "current_turn": self.current_player_id(),
            "called_numbers": sorted(self.called_numbers),
            "winner_id": self.winner_id,
            "rankings": self.rankings,
            "winning_word": winning_word(self.grid_size),
            "lines_needed": lines_to_win(self.grid_size),
            "players": {
                uid: {
                    "username": p.username,
                    "crossed": sorted(p.crossed),
                    "completed_lines": list(p.completed_lines),
                    "letters": letters_struck(p, self.grid_size),
                    "has_submitted_card": p.has_submitted_card,
                    "card": p.card if finished else None,
                }
                for uid, p in self.players.items()
            },
        }

    def private_card_for(self, user_id: str) -> list[list[int]] | None:
        player = self.players.get(user_id)
        return player.card if player else None
