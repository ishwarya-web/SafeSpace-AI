import { useEffect, useState } from "react";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Plus,
  Trash2,
  Flag,
  CheckCircle2,
  AlertTriangle,
  Video,
  Power,
  Zap,
  Send,
  Radio,
  UserX,
} from "lucide-react";
import api from "../services/api";

const PLATFORM_STYLES = {
  YouTube: {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    dot: "bg-rose-400",
    sampleTitle: "How I Built an AI App from Scratch (Full Tutorial)",
    sampleComments: [
      { author: "@dev_arjun", text: "Super clean explanation, subscribed immediately!" },
      { author: "@hater_902", text: "You are a complete idiot, stop uploading trash videos." },
      { author: "@troll_x1", text: "Shut up moron nobody cares about your stupid channel." },
      { author: "@priya_codes", text: "The architecture breakdown at 4:20 saved my project." },
    ],
  },
  Instagram: {
    badge: "bg-pink-500/15 text-pink-300 border-pink-500/30",
    dot: "bg-pink-400",
    sampleTitle: "Behind the Scenes Reel — Late Night Coding Setup",
    sampleComments: [
      { author: "@sneha.art", text: "Love the aesthetic and lighting in this reel!" },
      { author: "@toxic_burner", text: "Ugly loser, delete your account right now." },
      { author: "@rohan_vlogs", text: "Drop the keyboard link in bio!" },
    ],
  },
  X: {
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    dot: "bg-sky-400",
    sampleTitle: "Thread: Why Explainable AI Matters for Online Safety",
    sampleComments: [
      { author: "@ai_researcher", text: "Spot on. Word-level attribution builds real trust." },
      { author: "@anon_rage", text: "I will find where you live and hurt you if you keep posting." },
      { author: "@tech_weekly", text: "Reposting this thread for our community." },
    ],
  },
};

function HighlightedComment({ text, words = [] }) {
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
            className="bg-rose-500/30 text-rose-200 border border-rose-400/50 px-1.5 py-0.5 mx-0.5 rounded font-semibold"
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

export default function CreatorShieldPage() {
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({
    total_accounts: 0,
    active_accounts: 0,
    pending_alerts: 0,
    actions_taken: 0,
  });
  const [comments, setComments] = useState([]);
  const [statusTab, setStatusTab] = useState("flagged"); // flagged | all | acted | safe
  const [loading, setLoading] = useState(true);

  // Connect Account Form
  const [platform, setPlatform] = useState("YouTube");
  const [handle, setHandle] = useState("");
  const [channelUrl, setChannelUrl] = useState("");
  const [connecting, setConnecting] = useState(false);

  // Video / Post Comment Filter Form
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [rawCommentsInput, setRawCommentsInput] = useState("");
  const [scanningVideo, setScanningVideo] = useState(false);

  const [banner, setBanner] = useState({ type: "", text: "" });
  const [actionBusyId, setActionBusyId] = useState(null);

  const showBanner = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 4500);
  };

  const fetchAllData = async (currentTab = statusTab) => {
    try {
      const [accRes, comRes] = await Promise.all([
        api.get("/accounts"),
        api.get(`/accounts/comments?status=${currentTab}`),
      ]);
      const fetchedAccounts = accRes.data.accounts || [];
      setAccounts(fetchedAccounts);
      setSummary(accRes.data.summary || summary);
      setComments(comRes.data.comments || []);

      if (!selectedAccountId && fetchedAccounts.length > 0) {
        const firstActive = fetchedAccounts.find((a) => a.is_active) || fetchedAccounts[0];
        setSelectedAccountId(firstActive.id);
      }
    } catch (err) {
      console.error("Failed to load Creator Shield data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData(statusTab);
  }, [statusTab]);

  const handleConnectAccount = async (e) => {
    e.preventDefault();
    if (!handle.trim()) return;
    setConnecting(true);
    try {
      const res = await api.post("/accounts/connect", {
        platform,
        handle,
        channel_url: channelUrl,
      });
      setHandle("");
      setChannelUrl("");
      setSelectedAccountId(res.data.account.id);
      showBanner("success", res.data.message);
      await fetchAllData(statusTab);
    } catch (err) {
      showBanner("error", err.response?.data?.error || "Could not link social account.");
    } finally {
      setConnecting(false);
    }
  };

  const handleToggleAccount = async (accountId) => {
    try {
      await api.patch(`/accounts/${accountId}/toggle`);
      await fetchAllData(statusTab);
    } catch (err) {
      showBanner("error", err.response?.data?.error || "Failed to toggle shield status.");
    }
  };

  const handleUnlinkAccount = async (accountId) => {
    try {
      await api.delete(`/accounts/${accountId}`);
      if (selectedAccountId === accountId) setSelectedAccountId("");
      showBanner("success", "Social account unlinked.");
      await fetchAllData(statusTab);
    } catch (err) {
      showBanner("error", "Failed to unlink account.");
    }
  };

  const handleSimulateLiveStream = async () => {
    const targetAccount =
      accounts.find((a) => a.id === selectedAccountId) || accounts.find((a) => a.is_active);
    if (!targetAccount) {
      showBanner("error", "Link and activate a YouTube, Instagram, or X account first.");
      return;
    }

    const preset = PLATFORM_STYLES[targetAccount.platform] || PLATFORM_STYLES.YouTube;
    setScanningVideo(true);
    try {
      const res = await api.post(`/accounts/${targetAccount.id}/scan-video`, {
        video_title: videoTitle.trim() || preset.sampleTitle,
        comments: preset.sampleComments,
      });
      setStatusTab("flagged");
      showBanner(
        "alert",
        `${res.data.message} (${res.data.flagged_count} toxic comments caught immediately!)`
      );
      await fetchAllData("flagged");
    } catch (err) {
      showBanner("error", err.response?.data?.error || "Stream filter failed.");
    } finally {
      setScanningVideo(false);
    }
  };

  const handleScanCustomVideo = async (e) => {
    e.preventDefault();
    if (!selectedAccountId) {
      showBanner("error", "Select an active linked account first.");
      return;
    }
    const lines = rawCommentsInput
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    if (!lines.length) return;

    const parsedComments = lines.map((line, i) => {
      const colonIdx = line.indexOf(":");
      if (line.startsWith("@") && colonIdx > 1) {
        return {
          author: line.slice(0, colonIdx).trim(),
          text: line.slice(colonIdx + 1).trim(),
        };
      }
      return { author: `@commenter_${i + 1}`, text: line };
    });

    setScanningVideo(true);
    try {
      const res = await api.post(`/accounts/${selectedAccountId}/scan-video`, {
        video_title: videoTitle.trim() || "Latest Uploaded Content",
        comments: parsedComments,
      });
      setRawCommentsInput("");
      setStatusTab("flagged");
      showBanner(
        res.data.flagged_count > 0 ? "alert" : "success",
        `${res.data.message} Flagged: ${res.data.flagged_count}, Safe: ${res.data.safe_count}.`
      );
      await fetchAllData("flagged");
    } catch (err) {
      showBanner("error", err.response?.data?.error || "Failed to filter video comments.");
    } finally {
      setScanningVideo(false);
    }
  };

  const handleFastAction = async (commentId, action) => {
    setActionBusyId(commentId);
    try {
      const res = await api.post(`/accounts/comments/${commentId}/action`, { action });
      showBanner("success", res.data.message);
      await fetchAllData(statusTab);
    } catch (err) {
      showBanner("error", err.response?.data?.error || "Action failed.");
    } finally {
      setActionBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-zinc-400 font-mono text-sm">
        Initializing Creator Shield telemetry...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 pt-10 pb-20 space-y-8 animate-fade-up">
      {/* Header + Live Alert KPI Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/25 text-emerald-300 text-xs font-mono mb-3">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>AUTOMATED CREATOR DEFENSE • CLOUD SYNCED</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
            Creator Shield Command Center
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
            Link your YouTube, Instagram, or X accounts to filter every uploaded video's comments automatically and delete or report abuse in one click.
          </p>
        </div>

        {/* Telemetry Summary Pills */}
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-zinc-950/90 border border-white/10">
            <p className="text-[11px] font-mono text-zinc-500 uppercase">Active Shields</p>
            <p className="font-display text-2xl font-extrabold text-emerald-300 mt-0.5">
              {summary.active_accounts}/{summary.total_accounts}
            </p>
          </div>

          <div
            className={`px-4 py-3 rounded-2xl border ${
              summary.pending_alerts > 0
                ? "bg-rose-950/35 border-rose-500/40"
                : "bg-zinc-950/90 border-white/10"
            }`}
          >
            <p className="text-[11px] font-mono text-zinc-400 uppercase">Immediate Alerts</p>
            <p
              className={`font-display text-2xl font-extrabold mt-0.5 ${
                summary.pending_alerts > 0 ? "text-rose-400" : "text-white"
              }`}
            >
              {summary.pending_alerts}
            </p>
          </div>

          <div className="px-4 py-3 rounded-2xl bg-zinc-950/90 border border-white/10">
            <p className="text-[11px] font-mono text-zinc-500 uppercase">Blocked / Reported</p>
            <p className="font-display text-2xl font-extrabold text-amber-300 mt-0.5">
              {summary.actions_taken}
            </p>
          </div>
        </div>
      </div>

      {/* Live Toast Banner */}
      {banner.text && (
        <div
          className={`p-4 rounded-2xl border text-sm font-medium flex items-center justify-between animate-fade-up ${
            banner.type === "error"
              ? "bg-rose-500/15 border-rose-500/40 text-rose-200"
              : banner.type === "alert"
              ? "bg-amber-500/15 border-amber-500/40 text-amber-200"
              : "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
          }`}
        >
          <span>{banner.text}</span>
        </div>
      )}

      {/* Main 12-Column Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (4 cols): Link & Activate Social Accounts */}
        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleConnectAccount}
            className="p-6 rounded-3xl bg-zinc-950/90 border border-white/10 space-y-4 shadow-xl"
          >
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-white">
                Request Account Shield
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Select a social platform and activate automated filtering for your uploads.
            </p>

            {/* Platform Selector */}
            <div className="grid grid-cols-3 gap-2">
              {["YouTube", "Instagram", "X"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    platform === p
                      ? "bg-emerald-400 text-zinc-950 border-emerald-300 shadow-md shadow-emerald-400/20"
                      : "bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.07]"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Channel / Account Handle
              </label>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@your_channel"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Profile or Channel URL (Optional)
              </label>
              <input
                type="text"
                value={channelUrl}
                onChange={(e) => setChannelUrl(e.target.value)}
                placeholder="https://youtube.com/@your_channel"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="submit"
              disabled={connecting || !handle.trim()}
              className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{connecting ? "Activating..." : "Activate Protection"}</span>
            </button>
          </form>

          {/* Linked Accounts List */}
          <div className="p-6 rounded-3xl bg-zinc-950/90 border border-white/10 space-y-4">
            <h3 className="font-display text-base font-bold text-white">
              Linked Channels ({accounts.length})
            </h3>

            {accounts.length === 0 ? (
              <p className="text-xs text-zinc-500 leading-relaxed">
                No accounts connected yet. Add your YouTube, Instagram, or X handle above to start monitoring comments.
              </p>
            ) : (
              <div className="space-y-3">
                {accounts.map((acc) => {
                  const pStyle = PLATFORM_STYLES[acc.platform] || PLATFORM_STYLES.YouTube;
                  return (
                    <div
                      key={acc.id}
                      className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pStyle.badge}`}
                        >
                          {acc.platform}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleAccount(acc.id)}
                            title={acc.is_active ? "Pause Shield" : "Activate Shield"}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                              acc.is_active
                                ? "bg-emerald-400/15 text-emerald-300 border border-emerald-400/30"
                                : "bg-zinc-800 text-zinc-400 border border-white/10"
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>{acc.is_active ? "Active" : "Paused"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUnlinkAccount(acc.id)}
                            title="Unlink Account"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <p className="font-mono text-sm font-bold text-white">{acc.handle}</p>
                        <p className="font-mono text-[10px] text-zinc-500 mt-0.5">
                          Webhook Key: {acc.shield_token}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-white/5 font-mono">
                        <span>{acc.scanned_videos} uploads</span>
                        <span>{acc.total_comments} scanned</span>
                        <span className="text-rose-400">{acc.flagged_count} flagged</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (8 cols): Video Stream Ingestion & Immediate Alert Action Queue */}
        <div className="lg:col-span-8 space-y-6">
          {/* Uploaded Video / Post Comment Filter Panel */}
          <div className="p-6 rounded-3xl bg-zinc-950/90 border border-white/10 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-400" />
                <h2 className="font-display text-lg font-bold text-white">
                  Auto-Filter Uploaded Video / Post Comments
                </h2>
              </div>

              <button
                type="button"
                onClick={handleSimulateLiveStream}
                disabled={scanningVideo || accounts.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-xs font-bold transition cursor-pointer disabled:opacity-40 self-start"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                <span>{scanningVideo ? "Filtering..." : "Simulate New Video Upload"}</span>
              </button>
            </div>

            <form onSubmit={handleScanCustomVideo} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Protected Account
                  </label>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="">-- Select Linked Account --</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.platform} • {acc.handle} {acc.is_active ? "(Active)" : "(Paused)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Uploaded Video / Reel / Post Title
                  </label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="e.g., My New Tech Review 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  Incoming Video Comments (one per line, optional @username: comment)
                </label>
                <textarea
                  rows={3}
                  value={rawCommentsInput}
                  onChange={(e) => setRawCommentsInput(e.target.value)}
                  placeholder={
                    "@alex_fan: Amazing video, learned so much!\n@troll_acc: You are a complete idiot, delete your channel!"
                  }
                  className="w-full p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={scanningVideo || !selectedAccountId || !rawCommentsInput.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-zinc-950 font-bold text-xs sm:text-sm transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{scanningVideo ? "Scanning Stream..." : "Filter Incoming Comments"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Immediate Alert & Fast Action Moderation Feed */}
          <div className="p-6 rounded-3xl bg-zinc-950/90 border border-white/10 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <h2 className="font-display text-lg font-bold text-white">
                  Comment Alerts & Fast Actions
                </h2>
              </div>

              {/* Filter Tabs */}
              <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/10 self-start">
                {[
                  { id: "flagged", label: `Alerts (${summary.pending_alerts})` },
                  { id: "acted", label: "Deleted / Reported" },
                  { id: "safe", label: "Safe" },
                  { id: "all", label: "All" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusTab(tab.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      statusTab === tab.id
                        ? "bg-emerald-400 text-zinc-950"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {comments.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/5 text-center space-y-2">
                <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="text-sm font-semibold text-white">
                  {statusTab === "flagged"
                    ? "Zero unreviewed toxic alerts right now!"
                    : "No comments in this filter view yet."}
                </p>
                <p className="text-xs text-zinc-500">
                  Link an account and click "Simulate New Video Upload" above to test instant filtering.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {comments.map((item) => {
                  const pStyle = PLATFORM_STYLES[item.platform] || PLATFORM_STYLES.YouTube;
                  const isFlagged = item.status === "flagged";

                  return (
                    <div
                      key={item.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition space-y-3 ${
                        isFlagged
                          ? "bg-rose-950/20 border-rose-500/40"
                          : "bg-white/[0.02] border-white/10"
                      }`}
                    >
                      {/* Top Metadata Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pStyle.badge}`}
                          >
                            {item.platform} • {item.account_handle}
                          </span>
                          <span className="font-mono font-bold text-zinc-200">{item.author}</span>
                          <span className="text-zinc-500">on "{item.video_title}"</span>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isFlagged
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/35"
                              : item.status === "deleted"
                              ? "bg-zinc-800 text-rose-300 border border-rose-500/30"
                              : item.status === "reported"
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/35"
                              : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          }`}
                        >
                          {isFlagged
                            ? `⚠ ${item.severity} Risk • ${item.predicted_categories.join(", ")}`
                            : item.action_taken || "✓ Safe Comment"}
                        </span>
                      </div>

                      {/* Comment Body with Highlighted Trigger Terms */}
                      <p className="text-sm sm:text-base text-zinc-100 leading-relaxed">
                        <HighlightedComment
                          text={item.text}
                          words={item.explanation?.highlighted_words || []}
                        />
                      </p>

                      {/* Fast Action Bar */}
                      <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] font-mono text-zinc-500">
                          {new Date(item.created_at).toLocaleString()}
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          {item.status !== "deleted" && (
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              onClick={() => handleFastAction(item.id, "delete")}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs shadow-md shadow-rose-500/20 transition cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Comment</span>
                            </button>
                          )}

                          {item.status !== "reported" && (
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              onClick={() => handleFastAction(item.id, "report")}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold text-xs transition cursor-pointer disabled:opacity-40"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>Report User</span>
                            </button>
                          )}

                          {isFlagged && (
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              onClick={() => handleFastAction(item.id, "approve")}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/30 text-zinc-300 hover:text-emerald-300 font-semibold text-xs transition cursor-pointer disabled:opacity-40"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve Safe</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}