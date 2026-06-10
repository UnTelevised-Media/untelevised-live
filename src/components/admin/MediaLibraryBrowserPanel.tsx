"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Library, Search, Music, Film, Play, Loader2, AlertCircle, Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface R2BrowserItem {
  key: string;
  publicUrl: string;
  size: number;
  bucket: string;
  title: string;
  subtitle: string;
}

interface MediaLibraryBrowserPanelProps {
  currentStreamUrl?: string;
  isLive: boolean;
  isSaving: boolean;
  onGoLive: (url: string, title: string) => Promise<void>;
}

type BucketTab = "All Files" | "Music Videos" | "Documentaries" | "Trouble";

const TABS: BucketTab[] = ["All Files", "Music Videos", "Documentaries", "Trouble"];

const BUCKET_PREFIX: Record<BucketTab, string | null> = {
  "All Files":      null,
  "Music Videos":   "Music Videos/",
  "Documentaries":  "Documentaries/",
  "Trouble":        "Trouble/",
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function BucketIcon({ bucket, className }: { bucket: string; className?: string }) {
  if (bucket === "Music Videos") return <Music className={className} />;
  if (bucket === "Documentaries") return <Film className={className} />;
  return <Library className={className} />;
}

export function MediaLibraryBrowserPanel({
  currentStreamUrl,
  isLive,
  isSaving,
  onGoLive,
}: MediaLibraryBrowserPanelProps) {
  const [activeTab, setActiveTab] = useState<BucketTab>("All Files");
  const [cache, setCache] = useState<Partial<Record<BucketTab, R2BrowserItem[]>>>({});
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [goingLiveKey, setGoingLiveKey] = useState<string | null>(null);

  // Auth header for admin API calls
  function authHeaders(): Record<string, string> {
    const h: Record<string, string> = {};
    if (typeof window !== "undefined") {
      const t = localStorage.getItem("authToken");
      if (t) h["Authorization"] = `Bearer ${t}`;
    }
    return h;
  }

  const fetchTab = useCallback(async (tab: BucketTab) => {
    if (cache[tab]) return; // already loaded
    setLoading(true);
    setFetchError(null);
    try {
      const prefix = BUCKET_PREFIX[tab];
      const qs = prefix ? `?prefix=${encodeURIComponent(prefix)}` : "";
      const res = await fetch(`/api/admin/r2-browser${qs}`, { headers: authHeaders() });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      const data = (await res.json()) as { items: R2BrowserItem[] };
      setCache((prev) => ({ ...prev, [tab]: data.items }));
    } catch (e) {
      setFetchError(e instanceof Error ? e.message : "Failed to load files");
    } finally {
      setLoading(false);
    }
  }, [cache]);

  useEffect(() => {
    fetchTab(activeTab);
  }, [activeTab, fetchTab]);

  const items = cache[activeTab] ?? [];

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        i.key.toLowerCase().includes(q)
    );
  }, [items, search]);

  const handleGoLive = useCallback(async (item: R2BrowserItem) => {
    setGoingLiveKey(item.key);
    try {
      await onGoLive(item.publicUrl, item.title);
    } finally {
      setGoingLiveKey(null);
    }
  }, [onGoLive]);

  return (
    <div className="bg-slate-950 border border-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Library className="w-5 h-5 text-green-400" />
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-white">
              Media Library
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Browse R2 storage and play any file on demand
            </p>
          </div>
        </div>
        {isLive && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-full">
            <span className="flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            <span className="text-xs font-bold text-green-400">LIVE</span>
          </div>
        )}
      </div>

      {/* Currently playing */}
      {isLive && currentStreamUrl && (
        <div className="px-5 py-2.5 border-b border-slate-800 bg-green-950/20 flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-green-400 shrink-0" />
          <span className="text-xs text-green-400 font-medium truncate">
            Now broadcasting:{" "}
            <span className="text-white">
              {cache["All Files"]?.find((i) => i.publicUrl === currentStreamUrl)?.title ??
               decodeURIComponent(currentStreamUrl.split("/").pop() ?? currentStreamUrl)}
            </span>
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold transition-colors border-b-2 -mb-px",
              activeTab === tab
                ? "border-green-500 text-green-400 bg-green-950/20"
                : "border-transparent text-slate-500 hover:text-slate-300 hover:border-slate-600"
            )}
          >
            {tab === "Music Videos" && <Music className="w-3 h-3" />}
            {tab === "Documentaries" && <Film className="w-3 h-3" />}
            {tab === "Trouble" && <Radio className="w-3 h-3" />}
            {tab === "All Files" && <Library className="w-3 h-3" />}
            {tab}
            {cache[tab] && (
              <span className="ml-1 text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-full">
                {cache[tab]!.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded focus-within:border-green-500/50 transition-colors">
          <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, artist, or director…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-600 outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-slate-600 hover:text-slate-400 text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* File list */}
      <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-800/60">
        {loading && (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
          </div>
        )}

        {fetchError && (
          <div className="flex items-center gap-2 px-5 py-4 text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {fetchError}
          </div>
        )}

        {!loading && !fetchError && filtered.length === 0 && (
          <div className="py-12 text-center text-slate-600">
            <Library className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">
              {items.length === 0 ? "No files in this bucket" : "No results"}
            </p>
          </div>
        )}

        {!loading &&
          filtered.map((item) => {
            const isCurrentlyPlaying =
              isLive && item.publicUrl === currentStreamUrl;
            const isThisGoingLive = goingLiveKey === item.key;

            return (
              <div
                key={item.key}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 hover:bg-slate-900/60 transition-colors group",
                  isCurrentlyPlaying && "bg-green-950/30"
                )}
              >
                {/* Icon */}
                <BucketIcon
                  bucket={item.bucket}
                  className={cn(
                    "w-4 h-4 shrink-0",
                    isCurrentlyPlaying ? "text-green-400" : "text-slate-600 group-hover:text-slate-400"
                  )}
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-sm font-medium truncate",
                    isCurrentlyPlaying ? "text-green-300" : "text-white"
                  )}>
                    {item.title}
                    {isCurrentlyPlaying && (
                      <span className="ml-2 text-[10px] font-bold text-green-500 bg-green-500/10 px-1.5 py-0.5 rounded">
                        PLAYING
                      </span>
                    )}
                  </p>
                  {item.subtitle && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                  )}
                </div>

                {/* Size */}
                <span className="text-[11px] text-slate-600 shrink-0 hidden sm:block font-mono">
                  {formatBytes(item.size)}
                </span>

                {/* Bucket badge (only in All Files tab) */}
                {activeTab === "All Files" && (
                  <span className="text-[10px] text-slate-600 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded shrink-0 hidden md:block">
                    {item.bucket}
                  </span>
                )}

                {/* Go Live button */}
                <button
                  onClick={() => handleGoLive(item)}
                  disabled={isSaving || !!goingLiveKey || isCurrentlyPlaying}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded transition-all shrink-0",
                    isCurrentlyPlaying
                      ? "bg-green-900/40 text-green-500 cursor-default border border-green-700/30"
                      : "bg-slate-800 hover:bg-green-700 border border-slate-700 hover:border-green-600 text-slate-300 hover:text-white disabled:opacity-40"
                  )}
                >
                  {isThisGoingLive ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {isCurrentlyPlaying ? "Live" : isThisGoingLive ? "Going Live…" : "Go Live"}
                </button>
              </div>
            );
          })}
      </div>

      {/* Footer */}
      {!loading && filtered.length > 0 && (
        <div className="px-5 py-2 border-t border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-600">
            {filtered.length} {filtered.length === 1 ? "file" : "files"}
            {search && ` matching "${search}"`}
          </span>
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
