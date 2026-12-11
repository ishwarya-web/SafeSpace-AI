import { useEffect, useState } from "react";
import { Trash2, Search } from "lucide-react";
import api from "../services/api";

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // "all" | "abusive" | "safe"

  useEffect(() => {
    api
      .get("/history")
      .then((res) => setItems(res.data.history))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    const previous = items;
    // Remove immediately in UI (0ms delay)
    setItems((prev) => prev.filter((item) => item.id !== id));

    try {
      await api.delete(`/history/${id}`);
    } catch (err) {
      console.error("Failed to delete item:", err);
      setItems(previous); // Roll back only if API fails
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesQuery = item.text.toLowerCase().includes(search.toLowerCase());
    if (filter === "abusive") return matchesQuery && item.is_abusive;
    if (filter === "safe") return matchesQuery && !item.is_abusive;
    return matchesQuery;
  });

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-slate-400">
        Loading scan history...
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Moderation Audit Log
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Showing {filteredItems.length} of {items.length} saved records
          </p>
        </div>

        {/* Filter Pills */}
        <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800 self-start">
          {[
            { id: "all", label: "All" },
            { id: "abusive", label: "Flagged" },
            { id: "safe", label: "Safe" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filter === tab.id
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search analyzed comments..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-10 text-center text-slate-400">
          No matching records found.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900/80 backdrop-blur border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex items-start justify-between gap-3 sm:gap-4 transition"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-slate-100 text-sm leading-relaxed break-words">
                  {item.text}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      item.is_abusive
                        ? "bg-red-500/15 text-red-300 border border-red-500/25"
                        : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                    }`}
                  >
                    {item.severity}
                  </span>
                  <span className="text-slate-300 font-medium">
                    {item.predicted_categories.join(", ")}
                  </span>
                  <span className="text-slate-500">
                    • {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDelete(item.id)}
                title="Delete record"
                className="shrink-0 p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}