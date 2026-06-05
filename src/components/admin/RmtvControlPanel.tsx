"use client";

import { Tv2, CalendarClock, Radio, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScheduleAutoplay } from "@/hooks/useScheduleAutoplay";

export function RmtvControlPanel() {
  const {
    autoPlayBySchedule,
    setAutoPlayBySchedule,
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
          <h3 className="text-base font-black uppercase tracking-widest text-white">RM.tv</h3>
          <p className="text-xs text-slate-500">Music video autoplay controls</p>
        </div>

        {/* Live status badge */}
        <div className="ml-auto">
          {isMusicVideoActive ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/15 border border-orange-500/40 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
              <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">Playing</span>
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
          <Radio className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">RM.tv Slot Active</p>
            <div className="flex items-center gap-1 mt-0.5">
              {isRmtvActive ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-400">Yes</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3 h-3 text-slate-500" />
                  <span className="text-xs font-semibold text-slate-500">No</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 flex items-center gap-2">
          <Tv2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Music Videos</p>
            <div className="flex items-center gap-1 mt-0.5">
              {isMusicVideoActive ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-orange-400" />
                  <span className="text-xs font-semibold text-orange-400">
                    {manualMvMode ? "Manual" : "Scheduled"}
                  </span>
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
      </div>

      {/* Controls */}
      <div className="space-y-3">
        {/* Auto Play by Schedule toggle */}
        <div className="flex items-center justify-between py-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-sm font-semibold text-slate-200">Auto Play by Schedule</p>
              <p className="text-xs text-slate-500">
                Start music videos automatically when an RM.tv slot is live
              </p>
            </div>
          </div>
          <button
            onClick={() => setAutoPlayBySchedule(!autoPlayBySchedule)}
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
              autoPlayBySchedule ? "bg-orange-500" : "bg-slate-700"
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                autoPlayBySchedule ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>

        {/* Manual play button */}
        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-2.5">
            <Tv2 className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-sm font-semibold text-slate-200">Play Music Videos Now</p>
              <p className="text-xs text-slate-500">
                Override schedule and start immediately
              </p>
            </div>
          </div>
          <button
            onClick={() => setManualMvMode(!manualMvMode)}
            className={cn(
              "px-4 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors",
              manualMvMode
                ? "bg-orange-500 hover:bg-orange-600 text-white"
                : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            )}
          >
            {manualMvMode ? "Stop" : "Start"}
          </button>
        </div>
      </div>

      {/* Info note */}
      {autoPlayBySchedule && !isRmtvActive && !manualMvMode && (
        <p className="text-xs text-slate-600 bg-slate-900 rounded px-3 py-2 border border-slate-800">
          Schedule autoplay is on. Music videos will start automatically when the next RM.tv slot begins.
        </p>
      )}
    </div>
  );
}
