import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Shield,
  ShieldCheck,
  Home,
  Sparkles,
  BarChart3,
  History,
  LogOut,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navClass = (path) =>
    `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 ${
      location.pathname === path
        ? "bg-emerald-400 text-zinc-950 shadow-md shadow-emerald-400/25"
        : "text-zinc-400 hover:text-white hover:bg-white/5"
    }`;

  return (
    <header className="sticky top-4 z-50 px-4">
      <nav className="max-w-5xl mx-auto h-14 px-3 sm:px-4 rounded-full bg-zinc-950/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/60 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2.5 pl-1 group">
          <div className="w-8 h-8 rounded-full bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center group-hover:bg-emerald-400/25 transition">
            <Shield className="w-4 h-4 text-emerald-300" />
          </div>
          <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-white">
            SAFESPACE<span className="text-emerald-400">.AI</span>
          </span>
        </Link>

        <div className="flex items-center gap-1 bg-white/[0.03] p-1 rounded-full border border-white/5">
          <Link to="/" className={navClass("/")}>
            <Home className="w-3.5 h-3.5" />
            <span>Overview</span>
          </Link>

          {user && (
            <Link to="/shield" className={navClass("/shield")}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Creator Shield</span>
            </Link>
          )}

          <Link to="/analyzer" className={navClass("/analyzer")}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Analyzer</span>
          </Link>

          {user && (
            <>
              <Link to="/dashboard" className={navClass("/dashboard")}>
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Dashboard</span>
              </Link>
              <Link to="/history" className={navClass("/history")}>
                <History className="w-3.5 h-3.5" />
                <span className="hidden md:inline">History</span>
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {user.name}
              </span>
              <button
                onClick={handleLogout}
                title="Logout"
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/5 hover:bg-rose-500/20 text-zinc-300 hover:text-rose-300 border border-white/10 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="flex items-center gap-1 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-white text-zinc-950 hover:bg-emerald-300 transition shadow-lg"
            >
              <span>Sign In</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}