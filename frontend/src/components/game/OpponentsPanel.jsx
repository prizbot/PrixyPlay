export default function OpponentsPanel({ players, currentUserId, currentTurn, word }) {
  const entries = Object.entries(players).filter(([uid]) => uid !== currentUserId);

  return (
    <div className="glass rounded-2xl p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-200">Players</h3>
      <div className="space-y-2.5">
        {entries.map(([uid, p]) => (
          <div
            key={uid}
            className={`rounded-xl border px-3 py-2.5 transition-colors ${
              uid === currentTurn
                ? "border-glow-teal/40 bg-glow-teal/10"
                : "border-white/5 bg-white/[0.02]"
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-200">{p.username}</span>
              <span className="text-[11px] text-slate-500">
                {p.letters.length}/{word.length}
              </span>
            </div>
            <div className="flex gap-1">
              {word.split("").map((letter, i) => (
                <span
                  key={i}
                  className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                    i < p.letters.length
                      ? "bg-glow-teal/25 text-glow-teal"
                      : "bg-white/[0.04] text-slate-600"
                  }`}
                >
                  {letter}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
