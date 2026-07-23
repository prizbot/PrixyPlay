import { motion } from "framer-motion";
import PlayingCard from "./PlayingCard.jsx";

export default function Sequence13Piles({ drawPileCount, discardTop, canDraw, onDraw }) {
  return (
    <div className="glass rounded-2xl p-4">
      <h3 className="mb-3 text-center text-sm font-semibold text-slate-200">
        {canDraw ? "Choose where to draw from" : "Piles"}
      </h3>
      <div className="flex items-center justify-center gap-8">
        <div className="flex flex-col items-center gap-2">
          <motion.div
            animate={canDraw ? { y: [0, -4, 0] } : {}}
            transition={{ repeat: canDraw ? Infinity : 0, duration: 1.6 }}
            className={canDraw ? "rounded-lg ring-2 ring-accent-400/60" : ""}
          >
            <button
              type="button"
              disabled={!canDraw || drawPileCount === 0}
              onClick={() => onDraw("draw_pile")}
              className={canDraw && drawPileCount > 0 ? "cursor-pointer" : "cursor-default"}
            >
              <PlayingCard faceDown size="lg" />
            </button>
          </motion.div>
          <span className="text-xs text-slate-500">Draw Pile ({drawPileCount})</span>
        </div>

        <div className="flex flex-col items-center gap-2">
          <motion.div
            animate={canDraw && discardTop ? { y: [0, -4, 0] } : {}}
            transition={{ repeat: canDraw && discardTop ? Infinity : 0, duration: 1.6, delay: 0.3 }}
            className={canDraw && discardTop ? "rounded-lg ring-2 ring-accent-400/60" : ""}
          >
            {discardTop ? (
              <PlayingCard
                card={discardTop}
                size="lg"
                interactive={canDraw}
                onClick={() => onDraw("discard_pile")}
              />
            ) : (
              <div className="flex h-32 w-20 items-center justify-center rounded-lg border border-dashed border-white/15 text-[10px] text-slate-600">
                empty
              </div>
            )}
          </motion.div>
          <span className="text-xs text-slate-500">Discard Pile</span>
        </div>
      </div>
    </div>
  );
}
