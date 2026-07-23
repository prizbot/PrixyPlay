import { motion, AnimatePresence } from "framer-motion";

export default function ProgressBar({ word, lettersEarned, compact = false }) {
  const earnedCount = lettersEarned.length;

  return (
    <div className={compact ? "flex items-center gap-1.5" : "glass rounded-2xl p-4"}>
      {!compact && (
        <p className="mb-2.5 text-xs font-medium uppercase tracking-wide text-slate-500">
          Progress — {earnedCount}/{word.length} lines
        </p>
      )}
      <div className="flex gap-1.5">
        {word.split("").map((letter, i) => {
          const earned = i < earnedCount;
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <motion.div
                animate={earned ? { scale: [1, 1.25, 1] } : {}}
                transition={{ duration: 0.35 }}
                className={`flex items-center justify-center rounded-lg font-bold transition-all ${
                  compact ? "h-6 w-6 text-[11px]" : "h-9 w-9 text-sm"
                } ${
                  earned
                    ? "bg-gradient-to-br from-accent-500 to-glow-teal text-white shadow-glow"
                    : "bg-white/[0.04] text-slate-600"
                }`}
              >
                {letter}
              </motion.div>
              <AnimatePresence>
                {earned && (
                  <motion.span
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-[10px] leading-none text-glow-teal"
                  >
                    ✔
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
