import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/layout/Navbar.jsx";
import { usersApi } from "../services/api.js";

export default function Profile() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    usersApi.profile().then((res) => setProfile(res.data));
  }, []);

  const winRate = profile && profile.games_played > 0
    ? Math.round((profile.wins / profile.games_played) * 100)
    : 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-2xl px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="glass rounded-3xl p-8"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-glow-pink text-2xl font-bold text-white shadow-glow">
              {profile?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{profile?.username}</h1>
              <p className="text-sm text-slate-400">{profile?.email}</p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className="glass rounded-2xl p-5 text-center">
              <p className="text-2xl font-bold text-white">
                {profile?.games_played ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-400">Games Played</p>
            </div>
            <div className="glass rounded-2xl p-5 text-center">
              <p className="text-2xl font-bold text-glow-teal">{profile?.wins ?? 0}</p>
              <p className="mt-1 text-xs text-slate-400">Wins</p>
            </div>
            <div className="glass rounded-2xl p-5 text-center">
              <p className="text-2xl font-bold text-red-300">{profile?.losses ?? 0}</p>
              <p className="mt-1 text-xs text-slate-400">Losses</p>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-1.5 flex justify-between text-sm text-slate-400">
              <span>Win rate</span>
              <span>{winRate}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${winRate}%` }}
                transition={{ duration: 0.6 }}
                className="h-full rounded-full bg-gradient-to-r from-accent-500 to-glow-teal"
              />
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
