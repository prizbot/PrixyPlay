import { AnimatePresence, motion } from "framer-motion";
import PlayingCard from "./PlayingCard.jsx";

export default function Sequence13Hand({ hand, canDiscard, onDiscard }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">Your Hand</h3>
        <span className="text-xs text-slate-500">{hand.length} cards</span>
      </div>
      <div className="flex flex-wrap justify-center gap-2 py-2">
        <AnimatePresence mode="popLayout">
          {hand.map((card) => (
            <PlayingCard
              key={card.id}
              layoutId={card.id}
              card={card}
              size="md"
              interactive={canDiscard}
              substituting={card.substituting}
              onClick={() => onDiscard(card.id)}
            />
          ))}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {canDiscard && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-center text-xs font-medium text-accent-300"
          >
            Tap a card to discard it
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
