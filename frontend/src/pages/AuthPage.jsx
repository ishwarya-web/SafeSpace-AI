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
      navigate("/analyzer");
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed. Check your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl overflow-hidden shadow-2xl animate-fade-up">
        {/* Left Feature Showcase */}
        <div className="hidden md:flex flex-col justify-between p-8 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-cyan-950/50 border-r border-slate-800">
          <div>
            <div className="inline-flex p-3 rounded-2xl bg-indigo-500/15 border border-indigo-400/25 mb-5">
              <Shield className="w-7 h-7 text-indigo-400" />
            </div>
            <h2 className="text-2xl font-extrabold text-white leading-snug">
              AI-Powered Protection for Online Communities
            </h2>
            <p className="text-sm text-slate-400 mt-3 leading-relaxed">
              Detect harassment, hate speech, and severe threats in milliseconds with transparent word-level explainability.
            </p>
          </div>

          <div className="space-y-3 text-xs text-slate-300">
            {[
              "Multi-label classification across 6 toxicity types",
              "Real-time XAI highlighting of trigger terms",
              "Persistent MongoDB Atlas moderation analytics",
            ].map((feat, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8">
          <h1 className="text-2xl font-extrabold text-white">
            {isRegister ? "Create Account" : "Welcome Back"}
          </h1>
          <p className="text-sm text-slate-400 mt-1 mb-6">
            {isRegister
              ? "Start tracking moderation insights in seconds"
              : "Sign in to access your dashboard and audit log"}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ishwarya"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-50 text-white font-semibold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
            >
              {loading ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-6">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-indigo-400 hover:underline font-semibold cursor-pointer"
            >
              {isRegister ? "Sign In" : "Create one"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}