import { motion } from "framer-motion";

export default function Sequence13Settings({ onStart, canStart, playerCount, minPlayers, maxPlayers }) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="text-sm font-semibold text-slate-200">Sequence 13</h3>
      <p className="mt-2 text-sm text-slate-400">
        Race to arrange your 13 cards into A through K. Draw, discard, and use Jokers
        to fill any missing rank. First to complete the sequence wins.
      </p>
      <p className="mt-3 text-xs text-slate-500">
        Exactly {minPlayers} players required
      </p>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={onStart}
        disabled={!canStart}
        className="btn-primary mt-6 w-full"
      >
        {playerCount < minPlayers
          ? `Need ${minPlayers - playerCount} more player${minPlayers - playerCount > 1 ? "s" : ""}`
          : playerCount > maxPlayers
          ? "Too many players"
          : "Start Match"}
      </motion.button>
    </div>
  );
}
