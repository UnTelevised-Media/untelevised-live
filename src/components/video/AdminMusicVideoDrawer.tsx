"use client";

import { useState, useCallback } from "react";
import {
  ChevronRight, ChevronLeft, SkipForward, Square, Trash2,
  Tv2, Music, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSyncedMusicVideo } from "@/hooks/useSyncedMusicVideo";

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("authToken");
    if (token) { headers["Authorization"] = `Bearer ${token}`; }
  }
  return headers;
}

export function AdminMusicVideoDrawer() {
  const { state, refresh } = useSyncedMusicVideo();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const call = useCallback(async (label: string, fn: () => Promise<Response>) => {
    setBusy(label);
    try {
      const res = await fn();
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string };
        alert(body.error ?? `Request failed (${res.status})`);
      }
      await refresh();
    } finally {
      setBusy(null);
    }
  }, [refresh]);

  const skip = () => call("skip", () =>
    fetch("/api/admin/rmtv?action=skip", { method: "POST", headers: getAuthHeaders() })
  );

  const stop = () => call("stop", () =>
    fetch("/api/admin/rmtv?action=stop", { method: "POST", headers: getAuthHeaders() })
  );

  const removeVideo = () => {
    if (!state?.currentKey) { return; }
    const name = state.currentKey.replace("Music Videos/", "");
    if (!confirm(`Permanently delete "${name}" from the library?`)) { return; }
    call("remove", () =>
      fetch(`/api/admin/rmtv?key=${encodeURIComponent(state.currentKey)}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      })
    );
  };

  return (
    <>
      {/* Tab handle — always visible on left edge */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed left-0 top-1/2 -translate-y-1/2 z-50",
          "bg-slate-900 border border-slate-700 border-l-0 rounded-r-lg",
          "px-1 py-4 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors",
          "shadow-lg"
        )}
        title="Admin controls"
      >
        {open ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>

      {/* Drawer */}
      <div
        className={cn(
          "fixed left-0 top-0 bottom-0 z-40 w-72",
          "bg-slate-950 border-r border-slate-800 shadow-2xl",
          "transform transition-transform duration-300 ease-in-out",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-4 border-b border-slate-800">
          <Tv2 className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-black uppercase tracking-widest text-white">
            RM.tv Admin
          </span>
          <button
            onClick={() => setOpen(false)}
            className="ml-auto text-slate-500 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5">
          {/* Current video info */}
          {state?.isActive ? (
            <div className="bg-slate-900 rounded-lg p-3 border border-slate-800">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">
                Now Playing ({state.currentIndex + 1} / {state.total})
              </p>
              <div className="flex items-start gap-2">
                <Music className="w-3.5 h-3.5 text-orange-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {state.metadata.title}
                  </p>
                  <p className="text-xs text-slate-400 truncate">{state.metadata.artist}</p>
                  {state.metadata.featuring && (
                    <p className="text-[10px] text-slate-500 truncate">
                      ft. {state.metadata.featuring}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-lg p-3 border border-slate-800 text-center">
              <p className="text-xs text-slate-500">Music video mode is off</p>
            </div>
          )}

          {/* Controls — only actionable when active */}
          <div className="space-y-2">
            <button
              onClick={skip}
              disabled={!state?.isActive || busy !== null}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-sm transition-colors"
            >
              {busy === "skip"
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <SkipForward className="w-4 h-4 text-slate-400" />}
              Skip to next video
            </button>

            <button
              onClick={stop}
              disabled={!state?.isActive || busy !== null}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-red-900/50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 hover:text-red-300 text-sm transition-colors"
            >
              {busy === "stop"
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Square className="w-4 h-4 text-slate-400" />}
              Stop music video mode
            </button>

            <button
              onClick={removeVideo}
              disabled={!state?.isActive || busy !== null}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-red-900/50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 hover:text-red-300 text-sm transition-colors"
            >
              {busy === "remove"
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Trash2 className="w-4 h-4 text-slate-400" />}
              Remove this video from library
            </button>
          </div>
        </div>
      </div>

      {/* Backdrop when open */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40"
          onClick={() => setOpen(false)}
        />
      )}
    </>
  );
}
