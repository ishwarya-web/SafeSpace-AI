import { useEffect, useState } from "react";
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
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile menu automatically when navigating
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate("/");
  };

  const navClass = (path) =>
    `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 ${
      location.pathname === path
        ? "bg-emerald-400 text-zinc-950 shadow-md shadow-emerald-400/25"
        : "text-zinc-400 hover:text-white hover:bg-white/5"
    }`;

  const mobileNavClass = (path) =>
    `flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
      location.pathname === path
        ? "bg-emerald-400 text-zinc-950 shadow-md shadow-emerald-400/20"
        : "text-zinc-300 hover:text-white hover:bg-white/5"
    }`;

  return (
    <header className="sticky top-3 sm:top-4 z-50 px-3 sm:px-4">
      <nav className="max-w-5xl mx-auto h-14 px-3 sm:px-4 rounded-full bg-zinc-950/85 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/60 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 pl-1 group shrink-0">
          <div className="w-8 h-8 rounded-full bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center group-hover:bg-emerald-400/25 transition">
            <Shield className="w-4 h-4 text-emerald-300" />
          </div>
          <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-white">
            SAFESPACE<span className="text-emerald-400">.AI</span>
          </span>
        </Link>

        {/* Desktop Pill Links */}
        <div className="hidden md:flex items-center gap-1 bg-white/[0.03] p-1 rounded-full border border-white/5">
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
                <span>Dashboard</span>
              </Link>
              <Link to="/history" className={navClass("/history")}>
                <History className="w-3.5 h-3.5" />
                <span>History</span>
              </Link>
            </>
          )}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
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
                <span>Exit</span>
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

        {/* Mobile Right Controls */}
        <div className="flex md:hidden items-center gap-2">
          {!user && (
            <Link
              to="/auth"
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-white text-zinc-950 hover:bg-emerald-300 transition"
            >
              <span>Sign In</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="p-2 rounded-full bg-white/5 border border-white/10 text-zinc-200 hover:bg-white/10 transition cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="md:hidden max-w-5xl mx-auto mt-2 p-3 rounded-3xl bg-zinc-950/95 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/80 space-y-1.5 animate-fade-up">
          <Link to="/" className={mobileNavClass("/")}>
            <Home className="w-4 h-4" />
            <span>Overview</span>
          </Link>

          {user && (
            <Link to="/shield" className={mobileNavClass("/shield")}>
              <ShieldCheck className="w-4 h-4" />
              <span>Creator Shield</span>
            </Link>
          )}

          <Link to="/analyzer" className={mobileNavClass("/analyzer")}>
            <Sparkles className="w-4 h-4" />
            <span>Analyzer</span>
          </Link>

          {user && (
            <>
              <Link to="/dashboard" className={mobileNavClass("/dashboard")}>
                <BarChart3 className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <Link to="/history" className={mobileNavClass("/history")}>
                <History className="w-4 h-4" />
                <span>History</span>
              </Link>

              <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between px-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {user.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/25 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Exit</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}