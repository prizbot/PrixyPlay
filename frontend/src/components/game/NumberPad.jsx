import { motion } from "framer-motion";

const TILE_SIZE = { 5: 44, 7: 38, 9: 30 };
const FONT_SIZE = { 5: "text-sm", 7: "text-xs", 9: "text-[10px]" };

export default function NumberPad({ gridSize, maxNumber, calledNumbers, isMyTurn, onPick }) {
  const numbers = Array.from({ length: maxNumber }, (_, i) => i + 1);
  const calledSet = new Set(calledNumbers);
  const tile = TILE_SIZE[gridSize] || 40;
  const font = FONT_SIZE[gridSize] || "text-sm";

  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">Number Caller</h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isMyTurn
              ? "animate-pulse-glow bg-glow-teal/20 text-glow-teal"
              : "bg-white/5 text-slate-500"
          }`}
        >
          {isMyTurn ? "Your turn" : "Waiting..."}
        </span>
      </div>
      <div
        className="mx-auto grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${gridSize}, ${tile}px)`, width: "fit-content" }}
      >
        {numbers.map((n) => {
          const called = calledSet.has(n);
          return (
            <motion.button
              key={n}
              whileTap={!called && isMyTurn ? { scale: 0.9 } : {}}
              disabled={called || !isMyTurn}
              onClick={() => onPick(n)}
              style={{ width: tile, height: tile }}
              className={`rounded-lg font-semibold transition-all ${font} ${
                called
                  ? "bg-white/[0.03] text-slate-600 line-through"
                  : isMyTurn
                  ? "bg-accent-500/20 text-accent-200 hover:bg-accent-500/40"
                  : "bg-white/[0.04] text-slate-400"
              }`}
            >
              {n}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
