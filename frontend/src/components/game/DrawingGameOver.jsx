import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

export default function DrawingGameOver({ visible, winners, players, currentUserId, isHost, onContinue, onLeaveRoom }) {
  useEffect(() => {
    if (!visible) return;
    const duration = 2500;
    const end = Date.now() + duration;
    (function frame() {
      confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0 } });
      confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1 } });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }, [visible]);

  if (!visible) return null;

  const rankings = Object.entries(players).sort((a, b) => b[1].score - a[1].score);
  const winnerNames = (winners || []).map((uid) => players[uid]?.username).filter(Boolean);
  const won = winners?.includes(currentUserId);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", damping: 18 }}
          className="glass-strong my-8 w-full max-w-lg rounded-3xl p-8 text-center"
        >
          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-glow-amber to-glow-pink text-4xl shadow-glow">
            🏆
          </div>
          <h2 className="text-2xl font-bold text-white">
            {won ? "You Win!" : `${winnerNames.join(" & ") || "Nobody"} Wins!`}
          </h2>
          <p className="mt-1 text-sm text-slate-400">All 10 rounds complete</p>

          <div className="mt-6 space-y-2 text-left">
            {rankings.map(([uid, p], index) => (
              <div
                key={uid}
                className={`flex items-center justify-between rounded-xl px-4 py-2.5 ${
                  index === 0
                    ? "bg-glow-amber/15 text-glow-amber"
                    : "bg-white/[0.03] text-slate-300"
                }`}
              >
                <span className="font-medium">
                  {index + 1}. {p.username}
                  {uid === currentUserId ? " (you)" : ""}
                </span>
                <span className="text-xs text-slate-500">{p.score} pts</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex gap-3">
            <button onClick={onLeaveRoom} className="btn-secondary flex-1">
              Leave Room
            </button>
            {isHost ? (
              <button onClick={onContinue} className="btn-primary flex-1">
                Continue to Lobby
              </button>
            ) : (
              <div className="btn-secondary flex-1 opacity-60">Waiting for host</div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
