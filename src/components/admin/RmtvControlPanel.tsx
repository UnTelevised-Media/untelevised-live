"use client";

import { Tv2, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScheduleAutoplay } from "@/hooks/useScheduleAutoplay";

export function RmtvControlPanel() {
  const {
    autoPlayBySchedule,
    isRmtvActive,
    manualMvMode,
    setManualMvMode,
  } = useScheduleAutoplay();

  const isMusicVideoActive = manualMvMode || (autoPlayBySchedule && isRmtvActive);

  return (
    <div className="bg-slate-950 border border-slate-800 p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-orange-500/10 border border-orange-500/30 flex items-center justify-center">
          <Tv2 className="w-4 h-4 text-orange-400" />
        </div>
        <div>
          <h3 className="text-base font-black uppercase tracking-widest text-white">
            RM.tv
          </h3>
          <p className="text-xs text-slate-500">Music video playback controls</p>
        </div>

        {/* Live status badge */}
        <div className="ml-auto">
          {isMusicVideoActive ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/15 border border-orange-500/40 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
              <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                {manualMvMode ? "Manual" : "Scheduled"}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Idle</span>
            </div>
          )}
        </div>
      </div>

      {/* Status row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 flex items-center gap-2">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Mode</p>
            <div className="flex items-center gap-1 mt-0.5">
              {isMusicVideoActive ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-orange-400" />
                  <span className="text-xs font-semibold text-orange-400">Active</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3 h-3 text-slate-500" />
                  <span className="text-xs font-semibold text-slate-500">Off</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 flex items-center gap-2">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Trigger</p>
            <p className="text-xs font-semibold text-slate-300 mt-0.5">
              {manualMvMode ? "Manual override" : autoPlayBySchedule && isRmtvActive ? "Schedule" : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Manual play control */}
      <div className="flex items-center justify-between py-1">
        <div>
          <p className="text-sm font-semibold text-slate-200">Play Music Videos Now</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Override schedule — starts immediately on the live view
          </p>
        </div>
        <button
          onClick={() => setManualMvMode(!manualMvMode)}
          className={cn(
            "px-5 py-2 rounded text-xs font-bold uppercase tracking-wider transition-colors min-w-[72px]",
            manualMvMode
              ? "bg-orange-500 hover:bg-orange-600 text-white"
              : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
          )}
        >
          {manualMvMode ? "Stop" : "Start"}
        </button>
      </div>
    </div>
  );
}
