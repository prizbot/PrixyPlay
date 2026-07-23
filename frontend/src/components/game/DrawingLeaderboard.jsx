import { motion, AnimatePresence } from "framer-motion";

export default function DrawingLeaderboard({ players, currentUserId, artistId }) {
  const sorted = Object.entries(players).sort((a, b) => b[1].score - a[1].score);

  return (
    <div className="glass rounded-2xl p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">Leaderboard</h3>
      <div className="space-y-2">
        <AnimatePresence>
          {sorted.map(([uid, p], index) => (
            <motion.div
              key={uid}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                uid === artistId
                  ? "border-glow-teal/40 bg-glow-teal/10"
                  : "border-white/5 bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-4 text-xs font-semibold text-slate-500">{index + 1}</span>
                <span className="text-sm font-medium text-slate-200">
                  {p.username}
                  {uid === currentUserId ? " (you)" : ""}
                  {uid === artistId ? " ✏️" : ""}
                </span>
              </div>
              <span className="text-sm font-bold text-accent-300">{p.score}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
