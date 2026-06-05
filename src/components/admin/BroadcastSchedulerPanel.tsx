"use client";

import { CalendarClock, CheckCircle2, XCircle, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScheduleAutoplay } from "@/hooks/useScheduleAutoplay";

export function BroadcastSchedulerPanel() {
  const { autoPlayBySchedule, setAutoPlayBySchedule, isRmtvActive } =
    useScheduleAutoplay();

  return (
    <div className="bg-slate-950 border border-slate-800 p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-slate-800 border border-slate-700 flex items-center justify-center">
          <CalendarClock className="w-4 h-4 text-slate-300" />
        </div>
        <div>
          <h3 className="text-base font-black uppercase tracking-widest text-white">
            Broadcast Scheduler
          </h3>
          <p className="text-xs text-slate-500">
            Automatically switch content based on the weekly schedule
          </p>
        </div>
      </div>

      {/* Current slot status */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg px-4 py-3 flex items-center gap-3">
        <Radio className="w-4 h-4 text-slate-500 shrink-0" />
        <div className="flex-1">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-0.5">
            Scheduled content active now
          </p>
          <div className="flex items-center gap-1.5">
            {isRmtvActive ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-400">
                  RM.tv slot is live
                </span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-sm font-semibold text-slate-500">
                  No schedulable slot active
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-200">
            Auto Play by Schedule
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            When on, the active slot type starts playing automatically
          </p>
        </div>
        <button
          onClick={() => setAutoPlayBySchedule(!autoPlayBySchedule)}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
            autoPlayBySchedule ? "bg-emerald-500" : "bg-slate-700"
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

      {autoPlayBySchedule && isRmtvActive && (
        <p className="text-xs text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded px-3 py-2">
          Scheduler is active — RM.tv music videos will play automatically.
        </p>
      )}
      {autoPlayBySchedule && !isRmtvActive && (
        <p className="text-xs text-slate-500 bg-slate-900 border border-slate-800 rounded px-3 py-2">
          Scheduler is on. Music videos will start when the next RM.tv slot begins.
        </p>
      )}
    </div>
  );
}
