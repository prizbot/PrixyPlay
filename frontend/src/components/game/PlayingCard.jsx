import { motion } from "framer-motion";
import { SUIT_SYMBOLS, isRedSuit, displayRank } from "../../utils/cards";

const SIZE_CLASSES = {
  sm: "h-16 w-11 text-xs",
  md: "h-24 w-16 text-base",
  lg: "h-32 w-20 text-lg",
};

export default function PlayingCard({
  card,
  faceDown = false,
  size = "md",
  selected = false,
  substituting,
  onClick,
  interactive = false,
  layoutId,
}) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const isJoker = card?.rank === "JOKER";
  const red = card ? isRedSuit(card.suit) : false;

  if (faceDown || !card) {
    return (
      <motion.div
        layout
        layoutId={layoutId}
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.85 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        className={`${sizeClass} flex shrink-0 items-center justify-center rounded-lg border border-white/10 bg-gradient-to-br from-accent-600 to-base-700 shadow-md`}
      >
        <div className="h-[70%] w-[70%] rounded-md border border-white/10 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.06)_0px,rgba(255,255,255,0.06)_4px,transparent_4px,transparent_8px)]" />
      </motion.div>
    );
  }

  return (
    <motion.button
      type="button"
      layout
      layoutId={layoutId}
      initial={{ opacity: 0, y: 16, scale: 0.85 }}
      animate={{
        opacity: 1,
        y: selected ? -14 : 0,
        scale: 1,
      }}
      exit={{ opacity: 0, y: 16, scale: 0.85 }}
      whileHover={interactive ? { y: -10 } : {}}
      whileTap={interactive ? { scale: 0.96 } : {}}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      onClick={interactive ? onClick : undefined}
      disabled={!interactive}
      className={`relative flex shrink-0 flex-col items-center justify-between rounded-lg border p-1.5 shadow-lg ${sizeClass} ${
        selected
          ? "border-accent-400 bg-white ring-2 ring-accent-400 shadow-glow"
          : "border-white/20 bg-white"
      } ${interactive ? "cursor-pointer" : "cursor-default"}`}
    >
      {isJoker ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-accent-600">
          <span className="text-xl leading-none">🃏</span>
          <span className="text-[9px] font-bold uppercase tracking-wide">Joker</span>
          {substituting && (
            <span className="rounded-full bg-accent-500/20 px-1.5 py-0.5 text-[9px] font-bold text-accent-600">
              as {substituting}
            </span>
          )}
        </div>
      ) : (
        <>
          <div className={`self-start font-bold leading-none ${red ? "text-red-600" : "text-slate-900"}`}>
            <div>{displayRank(card.rank)}</div>
            <div className="-mt-0.5">{SUIT_SYMBOLS[card.suit]}</div>
          </div>
          <div className={`text-2xl ${red ? "text-red-500" : "text-slate-800"}`}>
            {SUIT_SYMBOLS[card.suit]}
          </div>
          <div className={`self-end rotate-180 font-bold leading-none ${red ? "text-red-600" : "text-slate-900"}`}>
            <div>{displayRank(card.rank)}</div>
            <div className="-mt-0.5">{SUIT_SYMBOLS[card.suit]}</div>
          </div>
        </>
      )}
    </motion.button>
  );
}
