"use client";

import { useState } from "react";
import { Tv2, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSyncedMusicVideo } from "@/hooks/useSyncedMusicVideo";

function getAuthHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const t = localStorage.getItem("authToken");
    if (t) { h["Authorization"] = `Bearer ${t}`; }
  }
  return h;
}

export function RmtvControlPanel() {
  const { state, refresh } = useSyncedMusicVideo();
  const [busy, setBusy] = useState(false);
  const isActive = state?.isActive === true;

  const start = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/rmtv?action=start", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string };
        alert(body.error ?? `Failed to start (${res.status})`);
      }
      await refresh();
    } finally { setBusy(false); }
  };

  const stop = async () => {
    setBusy(true);
    try {
      await fetch("/api/admin/rmtv?action=stop", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      await refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-orange-500/10 border border-orange-500/30 flex items-center justify-center">
          <Tv2 className="w-4 h-4 text-orange-400" />
        </div>
        <div>
          <h3 className="text-base font-black uppercase tracking-widest text-white">RM.tv</h3>
          <p className="text-xs text-slate-500">Music video playback — all viewers synced</p>
        </div>

        <div className="ml-auto">
          {isActive ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/15 border border-orange-500/40 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
              <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">Live</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Idle</span>
            </div>
          )}
        </div>
      </div>

      {/* Current video info */}
      {isActive && state && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">
            Now Playing ({state.currentIndex + 1} / {state.total})
          </p>
          <p className="text-sm font-semibold text-white truncate">{state.metadata.title}</p>
          <p className="text-xs text-slate-400 truncate">{state.metadata.artist}</p>
        </div>
      )}

      {/* Status */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Status</p>
          <div className="flex items-center gap-1 mt-0.5">
            {isActive
              ? <><CheckCircle2 className="w-3 h-3 text-orange-400" /><span className="text-xs font-semibold text-orange-400">Active</span></>
              : <><XCircle className="w-3 h-3 text-slate-500" /><span className="text-xs font-semibold text-slate-500">Off</span></>}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Viewers</p>
          <p className="text-xs font-semibold text-slate-300 mt-0.5">All synced</p>
        </div>
      </div>

      {/* Start / Stop */}
      <button
        onClick={isActive ? stop : start}
        disabled={busy}
        className={cn(
          "w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider transition-colors",
          isActive
            ? "bg-red-900/60 hover:bg-red-800 text-red-300 border border-red-800"
            : "bg-orange-500 hover:bg-orange-600 text-white",
          busy && "opacity-60 cursor-not-allowed"
        )}
      >
        {busy
          ? <Loader2 className="w-4 h-4 animate-spin" />
          : <Tv2 className="w-4 h-4" />}
        {isActive ? "Stop Music Videos" : "Start Music Videos"}
      </button>

      {!isActive && (
        <p className="text-xs text-slate-600 text-center">
          Shuffles all 60 videos and syncs every viewer to the same position
        </p>
      )}
    </div>
  );
}
