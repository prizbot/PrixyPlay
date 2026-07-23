import { motion } from "framer-motion";

export default function DrawingSettings({ onStart, canStart, playerCount, minPlayers, maxPlayers }) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="text-sm font-semibold text-slate-200">Drawing Game</h3>
      <p className="mt-2 text-sm text-slate-400">
        10 rounds. Everyone takes turns drawing while the rest guess. Fastest correct
        guesses score the most — and the artist earns points too if someone gets it.
      </p>
      <p className="mt-3 text-xs text-slate-500">
        {minPlayers}–{maxPlayers} players
      </p>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={onStart}
        disabled={!canStart}
        className="btn-primary mt-6 w-full"
      >
        {playerCount < minPlayers
          ? `Need ${minPlayers - playerCount} more player${minPlayers - playerCount > 1 ? "s" : ""}`
          : "Start Game"}
      </motion.button>
    </div>
  );
}
