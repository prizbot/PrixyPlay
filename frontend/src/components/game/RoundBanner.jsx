import { motion } from "framer-motion";

export default function RoundBanner({ roundNumber, totalRounds, artistName, isArtist, word, wordLength, timeRemaining, roundDuration }) {
  const pct = Math.max(0, Math.min(100, (timeRemaining / roundDuration) * 100));
  const urgent = timeRemaining <= 15;

  const blanks = word
    ? word.split("").map((ch) => (ch === " " ? " " : ch))
    : Array.from({ length: wordLength }, () => "_");

  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Round {roundNumber} / {totalRounds}
          </p>
          <p className="mt-0.5 text-sm text-slate-300">
            {isArtist ? "You're drawing!" : (
              <>
                <span className="font-semibold text-accent-300">{artistName}</span> is drawing
              </>
            )}
          </p>
        </div>
        <motion.div
          animate={urgent ? { scale: [1, 1.08, 1] } : {}}
          transition={{ repeat: urgent ? Infinity : 0, duration: 0.8 }}
          className={`rounded-full px-3 py-1.5 text-sm font-bold ${
            urgent ? "bg-red-500/20 text-red-300" : "bg-white/5 text-slate-300"
          }`}
        >
          {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, "0")}
        </motion.div>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div
          animate={{ width: `${pct}%` }}
          transition={{ ease: "linear" }}
          className={`h-full rounded-full ${urgent ? "bg-red-400" : "bg-gradient-to-r from-accent-500 to-glow-teal"}`}
        />
      </div>

      <div className="mt-4 flex justify-center gap-1.5">
        {blanks.map((ch, i) => (
          <div
            key={i}
            className="flex h-9 w-7 items-center justify-center rounded-md border-b-2 border-accent-400/50 bg-white/[0.02] text-lg font-bold uppercase text-white"
          >
            {ch !== "_" ? ch : ""}
          </div>
        ))}
      </div>
    </div>
  );
}
