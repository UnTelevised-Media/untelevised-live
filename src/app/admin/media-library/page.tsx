"use client";

import { getTokenHeader } from "@/lib/auth-api";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useUser } from "@/stores/user-store";
import {
  Music,
  Film,
  Siren,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Shield,
  Loader2,
  HardDrive,
  Clock,
  FileVideo,
  CalendarDays,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface LibraryStat {
  count: number;
  totalSize: number;
  totalDuration: number;
  lastUploaded: string | null;
}

interface MediaStats {
  libraries: {
    "music-videos": LibraryStat;
    documentaries: LibraryStat;
    trouble: LibraryStat;
  };
}

// ─── Formatters ───────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function formatDuration(totalSeconds: number): string {
  if (totalSeconds === 0) return "—";
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatLastUploaded(iso: string | null): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  const now = Date.now();
  const diff = now - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Library card config ──────────────────────────────────────────────────────

const LIBRARIES = [
  {
    id: "music-videos" as const,
    label: "Music Videos",
    href: "/admin/music-library",
    Icon: Music,
    accent: "text-orange-400",
    border: "border-orange-500/20 hover:border-orange-500/40",
    iconBg: "bg-orange-600/20 border-orange-500/30",
    bar: "bg-orange-500",
  },
  {
    id: "documentaries" as const,
    label: "Documentaries",
    href: "/admin/documentary-library",
    Icon: Film,
    accent: "text-indigo-400",
    border: "border-indigo-500/20 hover:border-indigo-500/40",
    iconBg: "bg-indigo-600/20 border-indigo-500/30",
    bar: "bg-indigo-500",
  },
  {
    id: "trouble" as const,
    label: "Trouble",
    href: "/admin/trouble-library",
    Icon: Siren,
    accent: "text-red-400",
    border: "border-red-500/20 hover:border-red-500/40",
    iconBg: "bg-red-600/20 border-red-500/30",
    bar: "bg-red-500",
  },
] as const;

// ─── Stat cell ────────────────────────────────────────────────────────────────

function StatCell({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <Icon className={`w-3.5 h-3.5 ${accent}`} />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      </div>
      <span className="text-sm font-bold text-white tabular-nums">{value}</span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const MediaLibraryPage = () => {
  const { state, hasPermission } = useUser();
  const user = state.currentUser;
  const isUserLoading = state.isLoading;

  const [stats, setStats] = useState<MediaStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasAdminAccess = hasPermission("admin.access");
  const canManageVideo = hasPermission("video.mode.switch");

  useEffect(() => {
    if (isUserLoading) return;
    const hasToken = typeof window !== "undefined" && localStorage.getItem("authToken");
    if (!user && !hasToken) return;

    fetch("/api/admin/media-stats", { headers: getTokenHeader() })
      .then((r) => {
        if (!r.ok) { throw new Error("Failed to load stats"); }
        return r.json() as Promise<MediaStats>;
      })
      .then((data) => setStats(data))
      .catch(() => setError("Failed to load stats"))
      .finally(() => setLoading(false));
  }, [user, isUserLoading]);

  // ── Auth guards ──────────────────────────────────────────────────────────────

  if (isUserLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
      </div>
    );
  }

  const hasToken = typeof window !== "undefined" && localStorage.getItem("authToken");

  if (!user && !hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px] text-center">
          <div>
            <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-yellow-500" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Authentication Required</h2>
            <p className="text-slate-400">Please log in to access the media library.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user && hasToken) {
    return (
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
      </div>
    );
  }

  if (!hasAdminAccess && !canManageVideo) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px] text-center">
          <div>
            <div className="w-16 h-16 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-untele" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Access Denied</h2>
            <p className="text-slate-400">Required: admin.access or video.mode.switch</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Derived totals ───────────────────────────────────────────────────────────

  const allStats = stats
    ? Object.values(stats.libraries)
    : null;

  const totalFiles = allStats?.reduce((s, l) => s + l.count, 0) ?? 0;
  const totalSize = allStats?.reduce((s, l) => s + l.totalSize, 0) ?? 0;
  const totalDuration = allStats?.reduce((s, l) => s + l.totalDuration, 0) ?? 0;

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/admin/video"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Video Management
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest text-white">
              Media Libraries
            </h1>
            <p className="text-slate-400 text-sm mt-0.5">
              Overview of all stored video content
            </p>
          </div>
        </div>
      </div>

      {/* Combined totals bar */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="bg-slate-950 border border-slate-800 p-4">
          <div className="flex items-center gap-2 mb-1">
            <FileVideo className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Files</span>
          </div>
          <p className="text-2xl font-black text-white tabular-nums">
            {loading ? <Loader2 className="w-5 h-5 animate-spin text-slate-600 inline" /> : totalFiles}
          </p>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-4">
          <div className="flex items-center gap-2 mb-1">
            <HardDrive className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Storage</span>
          </div>
          <p className="text-2xl font-black text-white tabular-nums">
            {loading ? <Loader2 className="w-5 h-5 animate-spin text-slate-600 inline" /> : formatBytes(totalSize)}
          </p>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Playtime</span>
          </div>
          <p className="text-2xl font-black text-white tabular-nums">
            {loading ? <Loader2 className="w-5 h-5 animate-spin text-slate-600 inline" /> : formatDuration(totalDuration)}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 flex items-center gap-3 bg-red-950/40 border border-red-800/50 rounded-lg px-4 py-3 text-sm text-red-400">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Library cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {LIBRARIES.map(({ id, label, href, Icon, accent, border, iconBg, bar }) => {
          const lib = stats?.libraries[id];

          return (
            <div
              key={id}
              className={`bg-slate-950 border ${border} p-5 transition-colors flex flex-col gap-5`}
            >
              {/* Card header */}
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 border flex items-center justify-center shrink-0 ${iconBg}`}>
                  <Icon className={`w-4 h-4 ${accent}`} />
                </div>
                <h2 className="text-base font-black uppercase tracking-widest text-white">{label}</h2>
              </div>

              {/* Stats */}
              {loading ? (
                <div className="flex items-center gap-2 text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Loading…</span>
                </div>
              ) : lib ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                  <StatCell icon={FileVideo} label="Files" value={String(lib.count)} accent={accent} />
                  <StatCell icon={HardDrive} label="Size" value={formatBytes(lib.totalSize)} accent={accent} />
                  <StatCell icon={Clock} label="Playtime" value={formatDuration(lib.totalDuration)} accent={accent} />
                  <StatCell icon={CalendarDays} label="Last Added" value={formatLastUploaded(lib.lastUploaded)} accent={accent} />
                </div>
              ) : null}

              {/* Size bar */}
              {!loading && lib && totalSize > 0 && (
                <div className="space-y-1">
                  <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${bar} rounded-full transition-all`}
                      style={{ width: `${Math.max(2, (lib.totalSize / totalSize) * 100).toFixed(1)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-600">
                    {totalSize > 0 ? `${((lib.totalSize / totalSize) * 100).toFixed(1)}% of total storage` : ""}
                  </p>
                </div>
              )}

              {/* Manage link */}
              <Link
                href={href}
                className={`mt-auto flex items-center justify-between text-sm font-semibold ${accent} hover:opacity-80 transition-opacity`}
              >
                Manage Library
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MediaLibraryPage;
