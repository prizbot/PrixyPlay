import random

RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]
SUITS = ["S", "H", "D", "C"]
RANK_INDEX = {rank: i for i, rank in enumerate(RANKS)}
JOKER_RANK = "JOKER"


def build_shuffled_deck() -> list[dict]:
    deck = [{"id": f"{rank}-{suit}", "rank": rank, "suit": suit} for rank in RANKS for suit in SUITS]
    deck.append({"id": "JOKER-1", "rank": JOKER_RANK, "suit": None})
    deck.append({"id": "JOKER-2", "rank": JOKER_RANK, "suit": None})
    random.shuffle(deck)
    return deck


def missing_ranks(hand: list[dict]) -> list[str]:
    present = {c["rank"] for c in hand if c["rank"] != JOKER_RANK}
    return [r for r in RANKS if r not in present]


def joker_assignments(hand: list[dict]) -> dict[str, str | None]:
    """Maps each joker card id in the hand to the rank it is currently
    substituting, assigning jokers to the lowest missing ranks first.
    Excess jokers (beyond what's needed) map to None."""
    missing = missing_ranks(hand)
    jokers = [c["id"] for c in hand if c["rank"] == JOKER_RANK]
    assignments: dict[str, str | None] = {}
    for i, joker_id in enumerate(jokers):
        assignments[joker_id] = missing[i] if i < len(missing) else None
    return assignments


def is_winning_hand(hand: list[dict]) -> bool:
    if len(hand) != 13:
        return False
    joker_count = sum(1 for c in hand if c["rank"] == JOKER_RANK)
    missing = missing_ranks(hand)
    return joker_count >= len(missing)


def sort_hand(hand: list[dict]) -> list[dict]:
    assignments = joker_assignments(hand)

    def sort_key(card):
        if card["rank"] == JOKER_RANK:
            substituted = assignments.get(card["id"])
            if substituted is not None:
                return (RANK_INDEX[substituted], 1)
            return (len(RANKS), 0)
        return (RANK_INDEX[card["rank"]], 0)

    return sorted(hand, key=sort_key)


def count_jokers(hand: list[dict]) -> int:
    return sum(1 for c in hand if c["rank"] == JOKER_RANK)
