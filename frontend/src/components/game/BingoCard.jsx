import { motion } from "framer-motion";

const TILE_SIZE = { 5: 52, 7: 42, 9: 34 };
const FONT_SIZE = { 5: "text-base", 7: "text-sm", 9: "text-xs" };

export default function BingoCard({ card, crossed, gridSize, title = "Your Card" }) {
  const crossedSet = new Set(crossed);
  const tile = TILE_SIZE[gridSize] || 40;
  const font = FONT_SIZE[gridSize] || "text-sm";

  return (
    <div className="glass rounded-2xl p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">{title}</h3>
      <div
        className="mx-auto grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, ${tile}px)`,
          width: "fit-content",
        }}
      >
        {card.map((row, r) =>
          row.map((value, c) => {
            const isCrossed = crossedSet.has(value);
            return (
              <motion.div
                key={`${r}-${c}`}
                animate={isCrossed ? { scale: [1, 1.15, 1] } : {}}
                transition={{ duration: 0.3 }}
                style={{ width: tile, height: tile }}
                className={`relative flex items-center justify-center rounded-lg border font-bold transition-colors ${font} ${
                  isCrossed
                    ? "border-accent-500/50 bg-gradient-to-br from-accent-500/40 to-glow-pink/30 text-white"
                    : "border-white/5 bg-white/[0.02] text-slate-200"
                }`}
              >
                {isCrossed && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="pointer-events-none absolute h-0.5 w-3/4 rotate-45 rounded bg-white/70"
                  />
                )}
                <span className="relative">{value}</span>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
