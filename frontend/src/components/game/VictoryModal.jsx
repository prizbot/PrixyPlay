import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

const CONTINUE_COUNTDOWN = 15;

export default function VictoryModal({
  visible,
  winnerId,
  rankings,
  players,
  word,
  currentUserId,
  isHost,
  onContinue,
  onLeaveRoom,
}) {
  const [secondsLeft, setSecondsLeft] = useState(CONTINUE_COUNTDOWN);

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

  useEffect(() => {
    if (!visible) {
      setSecondsLeft(CONTINUE_COUNTDOWN);
      return;
    }
    const interval = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [visible]);

  useEffect(() => {
    if (visible && isHost && secondsLeft === 0) {
      onContinue();
    }
  }, [visible, isHost, secondsLeft, onContinue]);

  if (!visible) return null;

  const winnerName = players[winnerId]?.username || "Unknown";
  const won = winnerId === currentUserId;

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
              {won ? "You Win!" : `${winnerName} Wins!`}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {word} — {word.length} lines completed
            </p>
          </div>

          <div className="mt-6 space-y-2">
            {rankings.map((uid, index) => (
              <div
                key={uid}
                className={`flex items-center justify-between rounded-xl px-4 py-2.5 ${
                  index === 0
                    ? "bg-glow-amber/15 text-glow-amber"
                    : "bg-white/[0.03] text-slate-300"
                }`}
              >
                <span className="font-medium">
                  {index + 1}. {players[uid]?.username}
                  {uid === currentUserId ? " (you)" : ""}
                </span>
                <span className="text-xs text-slate-500">
                  {players[uid]?.completed_lines?.length ?? 0} lines
                </span>
              </div>
            ))}
          </div>

          <div className="mt-7">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
              Final Boards
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {rankings.map((uid) => {
                const p = players[uid];
                if (!p?.card) return null;
                const crossedSet = new Set(p.crossed);
                return (
                  <div key={uid} className="glass rounded-xl p-2.5">
                    <p className="mb-1.5 text-center text-[11px] font-medium text-slate-400">
                      {p.username}
                      {uid === currentUserId ? " (you)" : ""}
                    </p>
                    <div
                      className="grid gap-0.5"
                      style={{
                        gridTemplateColumns: `repeat(${p.card.length}, 14px)`,
                      }}
                    >
                      {p.card.map((row, r) =>
                        row.map((value, c) => (
                          <div
                            key={`${r}-${c}`}
                            style={{ width: 14, height: 14 }}
                            className={`rounded-[3px] ${
                              crossedSet.has(value)
                                ? "bg-gradient-to-br from-accent-500 to-glow-pink"
                                : "bg-white/[0.06]"
                            }`}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-7 flex flex-col items-center gap-3">
            <div className="flex w-full gap-3">
              <button onClick={onLeaveRoom} className="btn-secondary flex-1">
                Leave Room
              </button>
              {isHost ? (
                <button onClick={onContinue} className="btn-primary flex-1">
                  Continue to Lobby ({secondsLeft}s)
                </button>
              ) : (
                <div className="btn-secondary flex-1 opacity-60">
                  Waiting for host ({secondsLeft}s)
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
