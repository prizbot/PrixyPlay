ROUND_DURATION_SECONDS = 120
TOTAL_ROUNDS = 10
GUESS_COOLDOWN_SECONDS = 1.0


def compute_guess_points(remaining_seconds: float, duration: int = ROUND_DURATION_SECONDS) -> int:
    fraction = max(0.0, min(1.0, remaining_seconds / duration))
    return max(10, round(100 * fraction))


def compute_artist_bonus(remaining_at_first_guess: float, duration: int = ROUND_DURATION_SECONDS) -> int:
    fraction = max(0.0, min(1.0, remaining_at_first_guess / duration))
    return round(50 * fraction)


def words_match(guess: str, word: str) -> bool:
    return " ".join(guess.strip().lower().split()) == " ".join(word.strip().lower().split())
