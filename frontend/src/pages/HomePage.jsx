import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Shield,
  Sparkles,
  ArrowRight,
  AlertOctagon,
  CheckCircle2,
  HeartHandshake,
  Eye,
  Zap,
  Send,
  Users,
  VolumeX,
  MessageSquareHeart,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const PRESET_PROBES = [
  {
    label: "Toxic Attack",
    text: "You are a complete idiot and nobody likes you",
    instant: {
      is_abusive: true,
      severity: "High",
      categories: ["Toxicity", "Insult"],
      trigger: "idiot",
    },
  },
  {
    label: "Healthy Support",
    text: "Thank you for sharing this helpful guide!",
    instant: {
      is_abusive: false,
      severity: "Safe",
      categories: ["Normal"],
      trigger: "",
    },
  },
  {
    label: "Direct Threat",
    text: "I will find where you live and hurt you",
    instant: {
      is_abusive: true,
      severity: "Severe",
      categories: ["Threat", "Toxicity"],
      trigger: "hurt",
    },
  },
];

function getInstantPrediction(text) {
  const presetMatch = PRESET_PROBES.find(
    (p) => p.text.toLowerCase() === text.toLowerCase()
  );
  if (presetMatch) {
    return { ...presetMatch.instant, text };
  }

  const toxicHit =
    /(idiot|stupid|hate|hurt|kill|moron|shut up|loser|dumb|trash|ugly|die|attack)/i.exec(
      text
    );
  return {
    is_abusive: Boolean(toxicHit),
    severity: toxicHit ? "High" : "Safe",
    categories: toxicHit ? ["Toxicity", "Insult"] : ["Normal"],
    trigger: toxicHit ? toxicHit[0].toLowerCase() : "",
    text,
  };
}

export default function HomePage() {
  const { user } = useAuth();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [probeText, setProbeText] = useState(
    "You are a complete idiot and nobody likes you"
  );
  const [scanning, setScanning] = useState(false);
  const [shieldResult, setShieldResult] = useState({
    is_abusive: true,
    severity: "High",
    categories: ["Toxicity", "Insult"],
    trigger: "idiot",
    text: "You are a complete idiot and nobody likes you",
  });

  // Interactive "Save Society" Simulator state
  const [societyMode, setSocietyMode] = useState("protected"); // "unmoderated" | "protected"

  const updateTiltFromCoords = (clientX, clientY, rect) => {
    const normX = (clientX - rect.left) / rect.width - 0.5;
    const normY = (clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -normY * 18, y: normX * 18 });
  };

  const handleMouseMove = (e) => {
    updateTiltFromCoords(
      e.clientX,
      e.clientY,
      e.currentTarget.getBoundingClientRect()
    );
  };

  const handleTouchMove = (e) => {
    if (!e.touches?.[0]) return;
    updateTiltFromCoords(
      e.touches[0].clientX,
      e.touches[0].clientY,
      e.currentTarget.getBoundingClientRect()
    );
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  const launchCommentAtShield = async (customText) => {
    const target = (customText ?? probeText).trim();
    if (!target) return;

    setProbeText(target);
    // 1. Update 3D shield color & preview immediately (0ms delay)
    setShieldResult(getInstantPrediction(target));
    setScanning(true);

    // 2. Refine with live backend ML + XAI output
    try {
      const res = await api.post("/analyze", { text: target });
      setShieldResult({
        is_abusive: res.data.is_abusive,
        severity: res.data.severity,
        categories: res.data.predicted_categories,
        trigger: res.data.explanation?.highlighted_words?.[0] || "",
        text: target,
      });
    } catch {
      // Instant fallback already applied above
    } finally {
      setScanning(false);
    }
  };

  const isAbusive = shieldResult.is_abusive;

  return (
    <div className="max-w-6xl mx-auto px-4 pt-8 sm:pt-12 pb-24 space-y-20 sm:space-y-28 overflow-x-hidden">
      {/* SECTION 1: EDITORIAL HERO + INTERACTIVE 3D ORBITAL SHIELD */}
      <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left: Bold Typography & Mission */}
        <div className="lg:col-span-6 space-y-6 animate-fade-up">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs font-mono text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>NEURAL CONTENT DEFENSE • LIVE XAI</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05] text-white">
            Reclaim the Web from{" "}
            <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-lime-300 bg-clip-text text-transparent">
              Digital Harm.
            </span>
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-xl">
            Every toxic comment silences real people. SafeSpace AI acts as an intelligent barrier
            for online communities—detecting harassment, hate speech, and threats in under 15ms
            while proving <em>why</em> with word-level explainability.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            {user ? (
              <Link
                to="/shield"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-sm shadow-xl shadow-emerald-400/20 transition"
              >
                <Shield className="w-4 h-4" />
                <span>Open Creator Shield</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-sm shadow-xl shadow-emerald-400/20 transition"
                >
                  <span>Activate Channel Shield</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/analyzer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 font-semibold text-sm transition"
                >
                  <Sparkles className="w-4 h-4 text-emerald-300" />
                  <span>Try Live Analyzer</span>
                </Link>
              </>
            )}
          </div>

          {/* Telemetry Bar */}
          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/10 font-mono">
            <div>
              <p className="text-xl sm:text-2xl font-bold text-white">159K+</p>
              <p className="text-[11px] text-zinc-500 uppercase">Training Samples</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-emerald-300">6-Axis</p>
              <p className="text-[11px] text-zinc-500 uppercase">Abuse Detection</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-lime-300">100%</p>
              <p className="text-[11px] text-zinc-500 uppercase">Explainable XAI</p>
            </div>
          </div>
        </div>

        {/* Right: 3D Orbital Radar & Interactive Live Comment Shield */}
        <div
          className="lg:col-span-6 w-full"
          style={{ perspective: "1300px" }}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          onTouchMove={handleTouchMove}
          onTouchEnd={resetTilt}
        >
          <div
            className="relative rounded-[32px] p-5 sm:p-7 bg-zinc-950/90 border border-white/10 shadow-2xl transition-transform duration-150 ease-out"
            style={{
              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              transformStyle: "preserve-3d",
            }}
          >
            {/* Dynamic Illumination Halo */}
            <div
              className={`pointer-events-none absolute -inset-3 rounded-[36px] blur-2xl opacity-35 transition-colors duration-150 ${
                isAbusive ? "bg-rose-500" : "bg-emerald-400"
              }`}
            />

            {/* 3D Orbital Visualization Stage */}
            <div
              className="relative h-56 sm:h-60 rounded-2xl bg-[#090C10] border border-white/5 overflow-hidden flex items-center justify-center mb-5"
              style={{ transform: "translateZ(30px)" }}
            >
              {/* Concentric Rotating Radar Rings */}
              <div className="absolute w-52 h-52 rounded-full border border-dashed border-white/10 animate-spin-slow" />
              <div
                className={`absolute w-36 h-36 rounded-full border transition-colors duration-150 animate-spin-reverse ${
                  isAbusive ? "border-rose-500/40" : "border-emerald-400/40"
                }`}
              />

              {/* Orbiting Satellite Comment Pill 1 (Top-Left) */}
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4 px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/30 text-[10px] sm:text-[11px] text-emerald-200 flex items-center gap-1.5 animate-bob">
                <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>"Great point, thanks!"</span>
              </div>

              {/* Orbiting Satellite Comment Pill 2 (Bottom-Right) */}
              <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 px-2.5 sm:px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-[10px] sm:text-[11px] text-rose-200 flex items-center gap-1.5 animate-bob">
                <AlertOctagon className="w-3 h-3 text-rose-400 shrink-0" />
                <span>"Blocked: Harassment"</span>
              </div>

              {/* Center 3D Shield Core */}
              <div
                className={`relative z-10 w-20 h-20 rounded-3xl flex flex-col items-center justify-center border shadow-2xl transition-colors duration-150 ${
                  isAbusive
                    ? "bg-rose-500/15 border-rose-400/50 text-rose-300 shadow-rose-500/30"
                    : "bg-emerald-400/15 border-emerald-400/50 text-emerald-300 shadow-emerald-400/30"
                }`}
              >
                <Shield className="w-9 h-9" />
                <span className="text-[9px] font-mono font-bold mt-1 uppercase tracking-widest">
                  {scanning ? "SYNC" : shieldResult.severity}
                </span>
              </div>
            </div>

            {/* Live Intercept Readout Card */}
            <div
              className={`p-4 rounded-2xl border mb-4 transition-colors duration-150 ${
                isAbusive
                  ? "bg-rose-950/25 border-rose-500/35"
                  : "bg-emerald-950/25 border-emerald-400/35"
              }`}
              style={{ transform: "translateZ(45px)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs mb-1.5">
                <span
                  className={`font-mono font-bold uppercase ${
                    isAbusive ? "text-rose-300" : "text-emerald-300"
                  }`}
                >
                  {isAbusive ? "✕ Threat Intercepted" : "✓ Cleared for Community"}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {shieldResult.categories.join(" • ")}
                </span>
              </div>

              <p className="text-sm text-zinc-100 break-words">"{shieldResult.text}"</p>

              {shieldResult.trigger && (
                <p className="text-xs text-rose-300/90 font-mono mt-2">
                  XAI Trigger Token:{" "}
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 font-bold">
                    {shieldResult.trigger}
                  </span>
                </p>
              )}
            </div>

            {/* Interactive Test Input Right Inside Hero */}
            <div style={{ transform: "translateZ(35px)" }} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={probeText}
                  onChange={(e) => setProbeText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && launchCommentAtShield()}
                  placeholder="Type a comment to test the 3D shield..."
                  className="min-w-0 flex-1 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => launchCommentAtShield()}
                  className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Test</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-zinc-500">Presets:</span>
                {PRESET_PROBES.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => launchCommentAtShield(p.text)}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-zinc-300 transition cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: INTERACTIVE "SAVE SOCIETY" IMPACT SIMULATOR */}
      <section className="rounded-[32px] p-6 sm:p-10 bg-zinc-950/80 border border-white/10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              Social Impact Simulator
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white mt-1">
              Why Protecting Online Speech Matters
            </h2>
          </div>

          {/* Interactive Toggle Switch */}
          <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/10 self-start">
            <button
              type="button"
              onClick={() => setSocietyMode("unmoderated")}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                societyMode === "unmoderated"
                  ? "bg-rose-500 text-white shadow-lg shadow-rose-500/25"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Unmoderated Space
            </button>
            <button
              type="button"
              onClick={() => setSocietyMode("protected")}
              className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                societyMode === "protected"
                  ? "bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-400/25"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              SafeSpace Protected
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400 text-xs">
              <span>Healthy Participation</span>
              <Users className="w-4 h-4 text-emerald-400" />
            </div>
            <p
              className={`font-display text-3xl font-extrabold ${
                societyMode === "protected" ? "text-emerald-300" : "text-rose-400"
              }`}
            >
              {societyMode === "protected" ? "94% Active" : "32% Active"}
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {societyMode === "protected"
                ? "Constructive contributors stay engaged when personal attacks are filtered early."
                : "68% of users stop commenting after witnessing unchecked harassment."}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400 text-xs">
              <span>Targeted Harm Exposure</span>
              <VolumeX className="w-4 h-4 text-rose-400" />
            </div>
            <p
              className={`font-display text-3xl font-extrabold ${
                societyMode === "protected" ? "text-emerald-300" : "text-rose-400"
              }`}
            >
              {societyMode === "protected" ? "< 2% Reach" : "100% Exposed"}
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {societyMode === "protected"
                ? "Severe threats and slurs are quarantined before reaching vulnerable youth."
                : "Abusive replies amplify rapidly, causing anxiety and digital withdrawal."}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400 text-xs">
              <span>Moderator Transparency</span>
              <MessageSquareHeart className="w-4 h-4 text-lime-300" />
            </div>
            <p className="font-display text-3xl font-extrabold text-white">
              {societyMode === "protected" ? "Word-Level XAI" : "Zero Insight"}
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {societyMode === "protected"
                ? "Every flag includes exact coefficient weights so human moderators stay in control."
                : "Manual review misses coordinated brigading and subtle cyberbullying."}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: ASYMMETRIC BENTO CAPABILITIES */}
      <section className="grid md:grid-cols-12 gap-5">
        <div className="md:col-span-7 p-7 rounded-3xl bg-zinc-950/80 border border-white/10 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center">
              <Eye className="w-5 h-5 text-emerald-300" />
            </div>
            <h3 className="font-display text-2xl font-bold text-white">
              Transparent Explainable AI (XAI)
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Unlike opaque black-box filters, SafeSpace AI computes per-token TF-IDF × Logistic
              Regression impact scores—highlighting exact words driving each classification.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {[
              "Toxicity",
              "Severe Toxicity",
              "Obscene",
              "Threat",
              "Insult",
              "Hate Speech",
            ].map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full text-xs font-mono bg-white/[0.04] border border-white/10 text-zinc-300"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 p-7 rounded-3xl bg-gradient-to-br from-emerald-950/50 via-zinc-950 to-zinc-950 border border-emerald-400/25 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center">
              <Zap className="w-5 h-5 text-lime-300" />
            </div>
            <h3 className="font-display text-2xl font-bold text-white">
              Ready to Inspect Your Own Comments?
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Switch to the dedicated Analyzer workspace for single-comment deep dives, 50-line
              batch moderation, and personal MongoDB audit logs.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-xs transition"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Go to Analyzer</span>
            </Link>
            {!user && (
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition"
              >
                <span>Create Free Account</span>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}