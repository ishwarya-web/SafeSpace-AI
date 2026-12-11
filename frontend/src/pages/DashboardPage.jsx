import { useEffect, useState } from "react";
import { ShieldCheck, ShieldAlert, Activity, Percent, AlertOctagon } from "lucide-react";
import api from "../services/api";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/dashboard")
      .then((res) => setStats(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="max-w-6xl mx-auto px-4 py-12 text-slate-400">Loading analytics...</div>;
  }

  if (!stats) {
    return <div className="max-w-6xl mx-auto px-4 py-12 text-red-400">Unable to load dashboard.</div>;
  }

  const maxCat = Math.max(1, ...Object.values(stats.category_breakdown));
  const safePct = stats.total_scanned
    ? Math.round((stats.safe_count / stats.total_scanned) * 100)
    : 100;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const safeDash = (safePct / 100) * circumference;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Moderation Analytics Dashboard
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time toxicity trends aggregated from your MongoDB Atlas history
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-5 hover:border-indigo-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Total Scanned</span>
            <div className="p-2 rounded-lg bg-indigo-500/15">
              <Activity className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-white">{stats.total_scanned}</p>
        </div>

        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-5 hover:border-red-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Abusive Flagged</span>
            <div className="p-2 rounded-lg bg-red-500/15">
              <ShieldAlert className="w-4 h-4 text-red-400" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-red-400">{stats.abusive_count}</p>
        </div>

        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-5 hover:border-emerald-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Safe Comments</span>
            <div className="p-2 rounded-lg bg-emerald-500/15">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-emerald-400">{stats.safe_count}</p>
        </div>

        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl p-5 hover:border-amber-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-3">
            <span>Toxicity Rate</span>
            <div className="p-2 rounded-lg bg-amber-500/15">
              <Percent className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-amber-400">{stats.toxicity_rate}%</p>
        </div>
      </div>

      {/* Category Distribution + Donut Safety Ratio */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900/80 backdrop-blur border border-slate-800 rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Abuse Category Distribution</h2>
          {Object.entries(stats.category_breakdown).map(([cat, count]) => (
            <div key={cat}>
              <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                <span className="font-medium">{cat}</span>
                <span className="font-mono text-slate-400">{count}</span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                  style={{ width: `${(count / maxCat) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* SVG Donut Chart */}
        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-between">
          <h2 className="text-lg font-bold text-white self-start">Community Health Ratio</h2>

          <div className="relative w-40 h-40 my-4 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#ef4444"
                strokeOpacity="0.35"
                strokeWidth="14"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#10b981"
                strokeWidth="14"
                strokeDasharray={`${safeDash} ${circumference}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-2xl font-extrabold text-white">{safePct}%</span>
              <p className="text-[11px] text-slate-400">Safe Ratio</p>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 text-xs">
            {Object.entries(stats.severity_breakdown).map(([level, count]) => (
              <div
                key={level}
                className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between"
              >
                <span className="text-slate-400">{level}</span>
                <span className="font-bold text-white">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Flagged Comments Feed */}
      {stats.recent_flagged?.length > 0 && (
        <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-red-400" />
            <h2 className="text-lg font-bold text-white">Recently Flagged Content</h2>
          </div>
          <div className="space-y-2.5">
            {stats.recent_flagged.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <p className="text-sm text-slate-200 break-words">{item.text}</p>
                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <span className="text-slate-400">{item.predicted_categories.join(", ")}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-500/25 font-semibold">
                    {item.severity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}