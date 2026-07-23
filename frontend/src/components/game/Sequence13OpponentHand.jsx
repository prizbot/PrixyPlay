import { motion } from "framer-motion";
import PlayingCard from "./PlayingCard.jsx";

export default function Sequence13OpponentHand({ username, cardCount, isTheirTurn }) {
  const displayCount = Math.min(cardCount, 14);

  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">
          {username || "Opponent"}
          {isTheirTurn && (
            <motion.span
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 1.4 }}
              className="ml-2 rounded-full bg-glow-teal/20 px-2 py-0.5 text-[10px] font-semibold text-glow-teal"
            >
              their turn
            </motion.span>
          )}
        </h3>
        <span className="text-xs text-slate-500">{cardCount} cards</span>
      </div>
      <div className="flex flex-wrap justify-center gap-1">
        {Array.from({ length: displayCount }).map((_, i) => (
          <PlayingCard key={i} faceDown size="sm" />
        ))}
      </div>
    </div>
  );
}
