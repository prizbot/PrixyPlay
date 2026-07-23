import { motion, AnimatePresence } from "framer-motion";

export default function PlayerList({ players, currentUserId }) {
  return (
    <div className="space-y-2">
      <AnimatePresence>
        {players.map((player) => (
          <motion.div
            key={player.user_id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-accent-500/25 text-sm font-bold text-accent-200">
                {player.username[0]?.toUpperCase()}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-base-900 ${
                    player.connected ? "bg-glow-teal" : "bg-slate-500"
                  }`}
                />
              </div>
              <span className="font-medium text-slate-100">
                {player.username}
                {player.user_id === currentUserId && (
                  <span className="ml-1.5 text-xs text-slate-500">(you)</span>
                )}
              </span>
            </div>
            {player.is_host && (
              <span className="rounded-full bg-glow-amber/20 px-2.5 py-1 text-[11px] font-semibold text-glow-amber">
                Host
              </span>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
