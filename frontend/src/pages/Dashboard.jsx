import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/layout/Navbar.jsx";
import { roomsApi } from "../services/api.js";

const PLAYABLE_GAMES = [
  { id: "bingo", name: "Bingo", emoji: "🎯", tagline: "Classic call-and-cross, reimagined." },
  { id: "drawing", name: "Drawing Game", emoji: "🎨", tagline: "Draw, guess, and race the clock." },
  { id: "sequence13", name: "Sequence 13", emoji: "🃏", tagline: "Race to arrange A through K." },
];

const FUTURE_GAMES = [
  { name: "UNO", emoji: "🎴" },
  { name: "Ludo", emoji: "🎲" },
  { name: "Chess", emoji: "♟️" },
  { name: "Hangman", emoji: "🪢" },
  { name: "Tic Tac Toe", emoji: "❌" },
  { name: "Connect Four", emoji: "🔴" },
  { name: "Quiz Battle", emoji: "🧠" },
  { name: "Memory Game", emoji: "🧩" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [selectedGame, setSelectedGame] = useState("bingo");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  const handleCreateRoom = async () => {
    setError("");
    setCreating(true);
    try {
      const res = await roomsApi.create(selectedGame);
      navigate(`/room/${res.data.code}`);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not create room");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setError("");
    setJoining(true);
    try {
      const res = await roomsApi.join(joinCode.trim().toUpperCase());
      navigate(`/room/${res.data.code}`);
    } catch (err) {
      setError(err.response?.data?.detail || "Room not found");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-3xl font-bold text-white">Let's play something</h1>
          <p className="mt-2 text-slate-400">
            Pick a game, create a room and share the code, or join a friend's game.
          </p>
        </motion.div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="glass rounded-3xl p-7"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-500/20 text-2xl">
              🎉
            </div>
            <h2 className="text-xl font-semibold text-white">Create a Room</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Choose a game and invite friends with a room code.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {PLAYABLE_GAMES.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setSelectedGame(g.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-3 text-sm transition-all ${
                    selectedGame === g.id
                      ? "border-accent-500/60 bg-accent-500/20 text-accent-200"
                      : "border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/[0.06]"
                  }`}
                >
                  <span className="text-xl">{g.emoji}</span>
                  <span className="font-semibold">{g.name}</span>
                </button>
              ))}
            </div>

            <button
              onClick={handleCreateRoom}
              disabled={creating}
              className="btn-primary mt-6 w-full"
            >
              {creating ? "Creating..." : `Create ${PLAYABLE_GAMES.find((g) => g.id === selectedGame)?.name} Room`}
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="glass rounded-3xl p-7"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-glow-teal/20 text-2xl">
              🔑
            </div>
            <h2 className="text-xl font-semibold text-white">Join a Room</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Enter the room code your friend shared with you.
            </p>
            <form onSubmit={handleJoinRoom} className="mt-6 flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABCD12"
                maxLength={6}
                className="input-field tracking-[0.3em] text-center font-semibold uppercase"
              />
              <button type="submit" disabled={joining} className="btn-secondary shrink-0">
                {joining ? "..." : "Join"}
              </button>
            </form>
          </motion.div>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="mt-14">
          <h3 className="mb-4 text-lg font-semibold text-white">Games</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {PLAYABLE_GAMES.map((g) => (
              <motion.button
                key={g.id}
                whileHover={{ y: -4 }}
                onClick={() => {
                  setSelectedGame(g.id);
                  handleCreateRoom();
                }}
                className="glass-strong flex flex-col items-center justify-center gap-2 rounded-2xl border-accent-500/30 py-8 shadow-glow"
              >
                <span className="text-3xl">{g.emoji}</span>
                <span className="font-semibold text-white">{g.name}</span>
                <span className="rounded-full bg-accent-500/20 px-2.5 py-0.5 text-[11px] font-medium text-accent-300">
                  Play now
                </span>
              </motion.button>
            ))}

            {FUTURE_GAMES.map((game) => (
              <div
                key={game.name}
                className="glass flex flex-col items-center justify-center gap-2 rounded-2xl py-8 opacity-50"
              >
                <span className="text-3xl grayscale">{game.emoji}</span>
                <span className="font-medium text-slate-300">{game.name}</span>
                <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
                  Coming Soon
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
