export const WORD_FOR_GRID = {
  5: "BINGO",
  7: "PLAYER",
  9: "PRIXYPLAY",
};

export function winningWord(gridSize) {
  return WORD_FOR_GRID[gridSize] || "BINGO";
}

export function linesToWin(gridSize) {
  return winningWord(gridSize).length;
}
