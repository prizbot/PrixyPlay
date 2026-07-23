import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-20 border-b border-white/5 bg-base-950/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-500 to-glow-pink font-display font-bold text-white">
            P
          </div>
          <span className="font-display text-lg font-bold text-white">PrixyPlay</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.08]"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-500/30 text-xs font-bold text-accent-200">
              {user?.username?.[0]?.toUpperCase()}
            </div>
            {user?.username}
          </Link>
          <button onClick={handleLogout} className="btn-secondary px-3.5 py-1.5 text-sm">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
