import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import PlayingCard from "./PlayingCard.jsx";

export default function Sequence13MatchEnd({
  visible,
  data,
  currentUserId,
  isHost,
  onPlayAgain,
  onLeaveLobby,
}) {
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

  if (!visible || !data) return null;

  const won = data.winner_id === currentUserId;
  const minutes = Math.floor(data.duration_seconds / 60);
  const seconds = data.duration_seconds % 60;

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
          className="glass-strong my-8 w-full max-w-2xl rounded-3xl p-8"
        >
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-glow-amber to-glow-pink text-4xl shadow-glow">
              🏆
            </div>
            <h2 className="text-2xl font-bold text-white">
              {won ? "You Win!" : `${data.winner_username} Wins!`}
            </h2>
            <p className="mt-1 text-sm text-slate-400">Sequence 13 complete</p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total Turns" value={data.turn_count} />
            <StatCard label="Duration" value={`${minutes}:${String(seconds).padStart(2, "0")}`} />
            <StatCard label="Jokers Used" value={data.jokers_used} />
            <StatCard label="Draw Pile Left" value={data.draw_pile_remaining} />
          </div>

          <div className="mt-7 space-y-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Final Hands
            </p>
            {Object.entries(data.hands).map(([uid, hand]) => (
              <div key={uid}>
                <p className="mb-1.5 text-sm font-medium text-slate-300">
                  {data.usernames[uid]}
                  {uid === currentUserId ? " (you)" : ""}
                  {uid === data.winner_id ? " 👑" : ""}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {hand.map((card) => (
                    <PlayingCard key={card.id} card={card} size="sm" />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex gap-3">
            {isHost ? (
              <>
                <button onClick={onLeaveLobby} className="btn-secondary flex-1">
                  Return to Lobby
                </button>
                <button onClick={onPlayAgain} className="btn-primary flex-1">
                  Play Again
                </button>
              </>
            ) : (
              <div className="btn-secondary flex-1 opacity-60">
                Waiting for host to choose what's next...
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="glass rounded-xl p-3 text-center">
      <p className="text-lg font-bold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{label}</p>
    </div>
  );
}
