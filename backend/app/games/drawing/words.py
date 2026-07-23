import random

WORD_BANK = [
    "elephant", "guitar", "rainbow", "castle", "bicycle", "dragon", "volcano",
    "sandwich", "penguin", "rocket", "umbrella", "octopus", "lighthouse", "pyramid",
    "butterfly", "campfire", "skateboard", "waterfall", "telescope", "dinosaur",
    "snowman", "pirate", "robot", "mushroom", "cactus", "kangaroo", "helicopter",
    "sunflower", "backpack", "spider", "jellyfish", "windmill", "trumpet", "igloo",
    "tornado", "peacock", "submarine", "scarecrow", "avocado", "unicorn", "compass",
    "lantern", "hammock", "anchor", "beehive", "cupcake", "flamingo", "glacier",
    "hedgehog", "jigsaw",
]


def draw_words(count: int, exclude: set[str] | None = None) -> list[str]:
    pool = [w for w in WORD_BANK if not exclude or w not in exclude]
    if len(pool) < count:
        pool = list(WORD_BANK)
    return random.sample(pool, min(count, len(pool)))


def normalize_guess(text: str) -> str:
    return " ".join(text.strip().lower().split())
