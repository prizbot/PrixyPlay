export const SUIT_SYMBOLS = {
  S: "♠",
  H: "♥",
  D: "♦",
  C: "♣",
};

export function isRedSuit(suit) {
  return suit === "H" || suit === "D";
}

export function displayRank(rank) {
  return rank === "JOKER" ? "★" : rank;
}
