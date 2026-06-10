"use client";

import { useState } from "react";
import { Play, Square, Loader2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSyncedFilePlayer } from "@/hooks/useSyncedFilePlayer";

function getAuthHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const t = localStorage.getItem("authToken");
    if (t) h["Authorization"] = `Bearer ${t}`;
  }
  return h;
}

export function StreamIntakeSyncPanel() {
  const { state, refresh } = useSyncedFilePlayer();
  const [busy, setBusy] = useState(false);
  const isActive = state?.isActive === true;

  const play = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/stream-intake-sync?action=play", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string };
        alert(body.error ?? `Failed to start sync session (${res.status})`);
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setBusy(true);
    try {
      await fetch("/api/admin/stream-intake-sync?action=stop", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-untele/10 border border-untele/30 flex items-center justify-center">
          <Users className="w-4 h-4 text-untele" />
        </div>
        <div>
          <h3 className="text-base font-black uppercase tracking-widest text-white">Sync Playback</h3>
          <p className="text-xs text-slate-500">All viewers watch together from the same position</p>
        </div>
        <div className="ml-auto">
          {isActive ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-untele/15 border border-untele/40 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-untele animate-pulse" />
              <span className="text-xs font-bold text-untele uppercase tracking-wider">Live</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Idle</span>
            </div>
          )}
        </div>
      </div>

      {isActive && state && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Session Started</p>
          <p className="text-sm font-semibold text-white">
            {new Date(state.videoStartedAt).toLocaleTimeString()}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Status</p>
          <p className={cn("text-xs font-semibold mt-0.5", isActive ? "text-untele" : "text-slate-500")}>
            {isActive ? "Playing" : "Stopped"}
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Viewers</p>
          <p className="text-xs font-semibold text-slate-300 mt-0.5">All synced</p>
        </div>
      </div>

      <button
        onClick={isActive ? stop : play}
        disabled={busy}
        className={cn(
          "w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider transition-colors",
          isActive
            ? "bg-red-900/60 hover:bg-red-800 text-red-300 border border-red-800"
            : "bg-untele hover:bg-red-700 text-white",
          busy && "opacity-60 cursor-not-allowed"
        )}
      >
        {busy ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isActive ? (
          <Square className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4" />
        )}
        {isActive ? "Stop Sync Session" : "Start Sync Playback"}
      </button>

      {!isActive && (
        <p className="text-xs text-slate-600 text-center">
          Press Play to start — all viewers will join at the same position in the video
        </p>
      )}
    </div>
  );
}
