import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      navigate("/shield");
    } catch (err) {
      if (!err.response) {
        setError("Cannot reach backend server. Make sure Flask is running on port 5000.");
      } else {
        setError(
          err.response?.data?.error ||
            `Server error (${err.response.status}). Check your Flask terminal.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-zinc-950/90 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-fade-up">
        {/* Left Feature Showcase */}
        <div className="hidden md:flex flex-col justify-between p-8 bg-gradient-to-br from-emerald-950/60 via-zinc-950 to-zinc-900 border-r border-white/10">
          <div>
            <div className="inline-flex p-3 rounded-2xl bg-emerald-400/15 border border-emerald-400/30 mb-5">
              <Shield className="w-7 h-7 text-emerald-300" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white leading-snug">
              Automated Comment Shield for Creators
            </h2>
            <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
              Link your YouTube, Instagram, or X account to filter incoming video comments automatically and delete or report abuse in one click.
            </p>
          </div>

          <div className="space-y-3 text-xs text-zinc-300">
            {[
              "Instant activation for YouTube, Instagram & X accounts",
              "Real-time toxicity alerts with word-level XAI proof",
              "Permanent MongoDB cloud storage across all sessions",
            ].map((feat, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8">
          <h1 className="font-display text-2xl font-extrabold text-white">
            {isRegister ? "Create Creator Account" : "Welcome Back"}
          </h1>
          <p className="text-sm text-zinc-400 mt-1 mb-6">
            {isRegister
              ? "Activate AI comment protection for your channels"
              : "Sign in to manage your linked channels and alerts"}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Creator / Channel Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ishwarya"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-zinc-950 font-bold shadow-lg shadow-emerald-400/20 transition cursor-pointer"
            >
              {loading ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-zinc-400 mt-6">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-emerald-400 hover:underline font-semibold cursor-pointer"
            >
              {isRegister ? "Sign In" : "Create one"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}