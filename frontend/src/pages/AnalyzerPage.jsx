import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Layers,
  Send,
  RotateCcw,
  ShieldCheck,
  Info,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const SEVERITY_CONFIG = {
  Safe: {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    bar: "from-emerald-500 to-teal-400",
    glow: "shadow-emerald-500/10",
  },
  Low: {
    badge: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
    bar: "from-yellow-500 to-amber-400",
    glow: "shadow-yellow-500/10",
  },
  Moderate: {
    badge: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    bar: "from-orange-500 to-amber-500",
    glow: "shadow-orange-500/10",
  },
  High: {
    badge: "bg-red-500/15 text-red-300 border-red-500/30",
    bar: "from-red-600 to-rose-400",
    glow: "shadow-red-500/15",
  },
};

function HighlightedText({ text, words = [] }) {
  if (!words.length) return <span>{text}</span>;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");
  const parts = text.split(regex);

  return (
    <span>
      {parts.map((part, i) =>
        words.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
          <mark
            key={i}
            className="bg-red-500/25 text-red-200 border border-red-400/40 px-1.5 py-0.5 mx-0.5 rounded-md font-semibold"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}

export default function AnalyzerPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState("single");
  const [text, setText] = useState("");
  const [batchText, setBatchText] = useState("");
  const [result, setResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sampleComments = [
    { label: "Constructive", text: "Thank you for sharing this clear and helpful guide!" },
    { label: "Harassment", text: "You are a complete idiot and nobody likes you." },
    { label: "Severe Threat", text: "I will find where you live and hurt you badly." },
  ];

  const handleAnalyzeSingle = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await api.post("/analyze", { text });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to analyze comment.");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeBatch = async (e) => {
    e.preventDefault();
    const lines = batchText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    setLoading(true);
    setError("");
    setBatchResult(null);
    try {
      const res = await api.post("/analyze/batch", { comments: lines });
      setBatchResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Batch analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const sevStyle = result ? SEVERITY_CONFIG[result.severity] || SEVERITY_CONFIG.Safe : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-10">
      {/* Hero Banner */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Multi-Label NLP • 6 Toxicity Dimensions • Real-Time XAI</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Cyberbullying & Toxicity Detector
          </h1>
          <p className="text-slate-400 text-sm mt-2 max-w-xl">
            {user
              ? "Signed in — every inspection is automatically logged to your cloud dashboard."
              : "Inspect comments instantly with word-level AI explanations. Sign in to save scan history."}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex bg-slate-900/90 backdrop-blur p-1.5 rounded-2xl border border-slate-800 self-start">
          <button
            onClick={() => setMode("single")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              mode === "single"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Single Scan
          </button>
          <button
            onClick={() => setMode("batch")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
              mode === "batch"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Layers className="w-4 h-4" />
            Batch Scan
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm animate-fade-up">
          {error}
        </div>
      )}

      {mode === "single" ? (
        <>
          <form
            onSubmit={handleAnalyzeSingle}
            className="bg-slate-900/75 backdrop-blur-xl border border-slate-800/90 rounded-3xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-sm font-semibold text-slate-200">
                Comment or Message Text
              </label>
              <span className="text-xs font-mono text-slate-500">{text.length} / 5000</span>
            </div>

            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.ctrlKey && e.key === "Enter") handleAnalyzeSingle(e);
              }}
              placeholder="Paste a social media comment, chat message, or review here... (Ctrl + Enter to scan)"
              className="w-full p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">Quick test:</span>
                {sampleComments.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setText(sample.text)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-indigo-500/20 hover:text-indigo-200 border border-slate-700/70 text-slate-300 transition cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {text && (
                  <button
                    type="button"
                    onClick={() => {
                      setText("");
                      setResult(null);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-sm font-medium transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Clear</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={loading || !text.trim()}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-40 text-white font-semibold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? "Scanning..." : "Analyze Comment"}</span>
                </button>
              </div>
            </div>
          </form>

          {result && (
            <div
              className={`mt-6 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-7 space-y-6 shadow-2xl ${sevStyle.glow} animate-fade-up`}
            >
              {/* Result Top Header + Risk Meter */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`p-3 rounded-2xl ${
                      result.is_abusive ? "bg-red-500/15" : "bg-emerald-500/15"
                    }`}
                  >
                    {result.is_abusive ? (
                      <AlertTriangle className="w-7 h-7 text-red-400" />
                    ) : (
                      <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      {result.is_abusive ? "Abusive / Toxic Content Flagged" : "Safe & Respectful Content"}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">{result.explanation?.summary}</p>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <span
                    className={`px-4 py-1.5 rounded-full text-xs font-bold border ${sevStyle.badge}`}
                  >
                    Severity: {result.severity} ({Math.round(result.severity_score * 100)}%)
                  </span>
                  <div className="w-40 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${sevStyle.bar} transition-all duration-500`}
                      style={{ width: `${Math.max(8, Math.round(result.severity_score * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Explainable AI Highlighted Text */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Explainable AI — Highlighted Trigger Terms
                  </h3>
                  {result.explanation?.influential_terms?.length > 0 && (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5" /> Top model drivers shown below
                    </span>
                  )}
                </div>
                <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-slate-100 leading-relaxed text-base">
                  <HighlightedText
                    text={result.text}
                    words={result.explanation?.highlighted_words || []}
                  />
                </div>

                {result.explanation?.influential_terms?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {result.explanation.influential_terms.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-200"
                      >
                        <span className="font-semibold">"{item.term}"</span>
                        <span className="text-red-400/80 font-mono text-[11px]">
                          +{item.impact.toFixed(2)} ({item.category})
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Detected Labels */}
              <div>
                <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-2.5">
                  Detected Classifications
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.predicted_categories.map((cat) => (
                    <span
                      key={cat}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                        cat === "Normal"
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-red-500/15 text-red-300 border border-red-500/30"
                      }`}
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Category Confidence Bars */}
              <div>
                <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-3">
                  Category Probability Breakdown
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.entries(result.scores).map(([label, score]) => {
                    const pct = Math.round(score * 100);
                    return (
                      <div
                        key={label}
                        className="bg-slate-950/90 p-3.5 rounded-2xl border border-slate-800/90 hover:border-slate-700 transition"
                      >
                        <div className="flex justify-between text-xs mb-2">
                          <span className="text-slate-200 font-semibold">{label}</span>
                          <span
                            className={`font-mono font-bold ${
                              pct >= 50 ? "text-red-400" : "text-indigo-300"
                            }`}
                          >
                            {pct}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              pct >= 50
                                ? "bg-gradient-to-r from-red-500 to-rose-400"
                                : "bg-gradient-to-r from-indigo-500 to-cyan-400"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <form
            onSubmit={handleAnalyzeBatch}
            className="bg-slate-900/75 backdrop-blur-xl border border-slate-800/90 rounded-3xl p-6 shadow-2xl"
          >
            <label className="block text-sm font-semibold text-slate-200 mb-2">
              Paste multiple comments (one per line, up to 50)
            </label>
            <textarea
              rows={6}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={"Great video, learned a lot!\nShut up you stupid moron\nHave a wonderful day everyone"}
              className="w-full p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={loading || !batchText.trim()}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 disabled:opacity-40 text-white font-semibold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>{loading ? "Scanning Batch..." : "Run Batch Moderation"}</span>
              </button>
            </div>
          </form>

          {batchResult && (
            <div className="mt-6 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl animate-fade-up">
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-slate-200 font-medium">
                  Total Scanned: <strong>{batchResult.total}</strong>
                </span>
                <span className="px-3.5 py-1.5 rounded-xl bg-red-500/15 border border-red-500/25 text-red-300 font-medium">
                  Flagged Abusive: <strong>{batchResult.abusive_count}</strong>
                </span>
                <span className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 font-medium">
                  Safe: <strong>{batchResult.safe_count}</strong>
                </span>
              </div>

              <div className="space-y-2.5">
                {batchResult.results.map((item, idx) => {
                  const style = SEVERITY_CONFIG[item.severity] || SEVERITY_CONFIG.Safe;
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <p className="text-sm text-slate-200">{item.text}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-slate-400">
                          {item.predicted_categories.join(", ")}
                        </span>
                        <span
                          className={`px-3 py-0.5 rounded-full text-xs font-bold border ${style.badge}`}
                        >
                          {item.severity}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}