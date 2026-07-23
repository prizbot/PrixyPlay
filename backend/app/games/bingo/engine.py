import random
from dataclasses import dataclass, field


WORD_FOR_GRID = {
    5: "BINGO",
    7: "PLAYER",
    9: "PRIXYPLAY",
}
SUPPORTED_GRID_SIZES = tuple(sorted(WORD_FOR_GRID.keys()))


def winning_word(grid_size: int) -> str:
    return WORD_FOR_GRID.get(grid_size, "BINGO")


def lines_to_win(grid_size: int) -> int:
    return len(winning_word(grid_size))


@dataclass
class BingoPlayerState:
    user_id: str
    username: str
    card: list[list[int]]
    crossed: set = field(default_factory=set)
    completed_lines: set = field(default_factory=set)
    has_submitted_card: bool = False


def generate_random_card(grid_size: int) -> list[list[int]]:
    max_number = grid_size * grid_size
    numbers = list(range(1, max_number + 1))
    random.shuffle(numbers)
    return [
        numbers[row * grid_size : (row + 1) * grid_size] for row in range(grid_size)
    ]


def validate_custom_card(card: list[list[int]], grid_size: int) -> tuple[bool, str]:
    if len(card) != grid_size:
        return False, "Card does not match grid size"
    flat = []
    for row in card:
        if len(row) != grid_size:
            return False, "Card does not match grid size"
        flat.extend(row)

    max_number = grid_size * grid_size
    if len(flat) != len(set(flat)):
        return False, "Card contains duplicate numbers"
    for value in flat:
        if not isinstance(value, int) or value < 1 or value > max_number:
            return False, f"Card must only contain numbers between 1 and {max_number}"
    if len(flat) != max_number:
        return False, "Card must be completely filled"
    return True, ""


def get_line_coordinates(grid_size: int) -> dict[str, list[tuple[int, int]]]:
    lines: dict[str, list[tuple[int, int]]] = {}
    for r in range(grid_size):
        lines[f"row-{r}"] = [(r, c) for c in range(grid_size)]
    for c in range(grid_size):
        lines[f"col-{c}"] = [(r, c) for r in range(grid_size)]
    lines["diag-main"] = [(i, i) for i in range(grid_size)]
    lines["diag-anti"] = [(i, grid_size - 1 - i) for i in range(grid_size)]
    return lines


def compute_completed_lines(
    card: list[list[int]], crossed: set, grid_size: int
) -> set:
    completed = set()
    for line_id, coords in get_line_coordinates(grid_size).items():
        if all(card[r][c] in crossed for r, c in coords):
            completed.add(line_id)
    return completed


def cross_number(player: BingoPlayerState, number: int, grid_size: int) -> bool:
    flat = [value for row in player.card for value in row]
    if number not in flat:
        return False
    player.crossed.add(number)
    player.completed_lines = compute_completed_lines(
        player.card, player.crossed, grid_size
    )
    return True


def has_won(player: BingoPlayerState, grid_size: int) -> bool:
    return len(player.completed_lines) >= lines_to_win(grid_size)


def letters_struck(player: BingoPlayerState, grid_size: int) -> list[str]:
    word = winning_word(grid_size)
    count = min(len(player.completed_lines), len(word))
    return list(word[:count])
