import { useState } from "react";
import { motion } from "framer-motion";

export default function CustomCardBuilder({ gridSize, onSubmit }) {
  const maxNumber = gridSize * gridSize;
  const [values, setValues] = useState(Array(maxNumber).fill(""));
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (index, raw) => {
    const next = [...values];
    next[index] = raw.replace(/[^0-9]/g, "");
    setValues(next);
  };

  const handleSubmit = () => {
    const numbers = values.map((v) => parseInt(v, 10));
    if (numbers.some((n) => Number.isNaN(n))) {
      setError("Fill in every cell");
      return;
    }
    if (numbers.some((n) => n < 1 || n > maxNumber)) {
      setError(`Numbers must be between 1 and ${maxNumber}`);
      return;
    }
    if (new Set(numbers).size !== numbers.length) {
      setError("No duplicate numbers allowed");
      return;
    }
    setError("");
    const card = [];
    for (let r = 0; r < gridSize; r++) {
      card.push(numbers.slice(r * gridSize, (r + 1) * gridSize));
    }
    setSubmitted(true);
    onSubmit(card);
  };

  return (
    <div className="glass mx-auto max-w-md rounded-2xl p-6">
      <h3 className="text-lg font-semibold text-white">Build Your Card</h3>
      <p className="mt-1 text-sm text-slate-400">
        Fill every cell with a unique number from 1 to {maxNumber}.
      </p>

      <div
        className="mt-5 grid gap-2"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      >
        {values.map((v, i) => (
          <input
            key={i}
            value={v}
            disabled={submitted}
            onChange={(e) => handleChange(i, e.target.value)}
            className="input-field aspect-square p-0 text-center text-lg font-semibold"
            maxLength={2}
          />
        ))}
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={handleSubmit}
        disabled={submitted}
        className="btn-primary mt-5 w-full"
      >
        {submitted ? "Waiting for other players..." : "Submit Card"}
      </motion.button>
    </div>
  );
}
