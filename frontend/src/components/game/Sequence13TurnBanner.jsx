import { motion, AnimatePresence } from "framer-motion";

export default function Sequence13TurnBanner({ isMyTurn, phase, turnCount }) {
  const message = !isMyTurn
    ? "Waiting for opponent..."
    : phase === "draw"
    ? "Your turn — draw a card"
    : "Your turn — discard a card";

  return (
    <div className="glass flex items-center justify-between rounded-2xl px-4 py-3">
      <AnimatePresence mode="wait">
        <motion.p
          key={message}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          className={`text-sm font-semibold ${isMyTurn ? "text-accent-300" : "text-slate-400"}`}
        >
          {message}
        </motion.p>
      </AnimatePresence>
      <span className="text-xs text-slate-500">Turn {turnCount}</span>
    </div>
  );
}
