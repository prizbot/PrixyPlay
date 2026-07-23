import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const COOLDOWN_MS = 1000;

export default function GuessPanel({ isArtist, guesses, onGuess, onTyping, typingUsers, alreadyGuessed }) {
  const [text, setText] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const lastSentRef = useRef("");
  const scrollRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 150);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [guesses]);

  const onCooldown = now < cooldownUntil;

  const handleChange = (e) => {
    setText(e.target.value);
    onTyping();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || onCooldown) return;
    if (trimmed.toLowerCase() === lastSentRef.current) {
      setText("");
      return;
    }
    lastSentRef.current = trimmed.toLowerCase();
    onGuess(trimmed);
    setText("");
    setCooldownUntil(Date.now() + COOLDOWN_MS);
  };

  const disabled = isArtist || alreadyGuessed;

  return (
    <div className="glass flex h-full flex-col rounded-2xl">
      <div className="border-b border-white/5 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-200">Guesses</h3>
      </div>
      <div ref={scrollRef} className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
        {guesses.map((g, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-lg px-2.5 py-1.5 text-sm ${
              g.correct ? "bg-glow-teal/15 text-glow-teal" : "text-slate-300"
            }`}
          >
            <span className="font-semibold">{g.username}</span>{" "}
            {g.correct ? (
              <span>guessed the word! ✔ {g.points ? `+${g.points}` : ""}</span>
            ) : (
              <span className="text-slate-400">{g.text}</span>
            )}
          </motion.div>
        ))}
      </div>
      {typingUsers.length > 0 && (
        <p className="px-4 pb-1 text-xs italic text-slate-500">
          {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
        </p>
      )}
      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-white/5 p-3">
        <input
          value={text}
          onChange={handleChange}
          disabled={disabled}
          placeholder={
            isArtist
              ? "You're drawing — no guessing"
              : alreadyGuessed
              ? "You got it!"
              : onCooldown
              ? "Wait a moment..."
              : "Type your guess..."
          }
          className="input-field text-sm disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || onCooldown}
          className="btn-secondary px-3.5 text-sm"
        >
          Guess
        </button>
      </form>
    </div>
  );
}
