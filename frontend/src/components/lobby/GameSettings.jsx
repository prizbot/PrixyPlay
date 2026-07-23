import { motion } from "framer-motion";
import { WORD_FOR_GRID } from "../../utils/bingoWords";

const GRID_OPTIONS = [5, 7, 9];

export default function GameSettings({ settings, onChange, onStart, canStart, playerCount, minPlayers }) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="text-sm font-semibold text-slate-200">Bingo Settings</h3>

      <div className="mt-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          Grid Size
        </p>
        <div className="grid grid-cols-3 gap-2">
          {GRID_OPTIONS.map((size) => (
            <button
              key={size}
              onClick={() => onChange({ ...settings, grid_size: size })}
              className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${
                settings.grid_size === size
                  ? "border-accent-500/60 bg-accent-500/20 text-accent-200"
                  : "border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/[0.06]"
              }`}
            >
              <span>{size}×{size}</span>
              <span className="text-[10px] font-medium tracking-wide opacity-70">
                {WORD_FOR_GRID[size]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          Card Mode
        </p>
        <div className="grid grid-cols-2 gap-2">
          {["random", "custom"].map((mode) => (
            <button
              key={mode}
              onClick={() => onChange({ ...settings, card_mode: mode })}
              className={`rounded-xl border px-3 py-2.5 text-sm font-semibold capitalize transition-all ${
                settings.card_mode === mode
                  ? "border-accent-500/60 bg-accent-500/20 text-accent-200"
                  : "border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/[0.06]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={onStart}
        disabled={!canStart}
        className="btn-primary mt-6 w-full"
      >
        {playerCount < minPlayers
          ? `Need ${minPlayers - playerCount} more player${minPlayers - playerCount > 1 ? "s" : ""}`
          : "Start Game"}
      </motion.button>
    </div>
  );
}
