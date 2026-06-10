"use client";

import { VideoDisplayMode } from "@/types";
import { cn } from "@/lib/utils";
import {
  Grid3X3,
  RefreshCw,
  Check,
  X,
  Pencil,
  Lock,
  WifiOff,
  CalendarClock,
  Music,
  MonitorPlay,
  Library,
} from "lucide-react";

// ─── Mode definitions ──────────────────────────────────────────────────────────

interface ModeOption {
  mode: VideoDisplayMode;
  label: string;
  description: string;
  icon: React.ElementType;
  // Active (live) colours
  activeBg: string;
  activeBorder: string;
  // Pending (selected-but-unsaved) colours
  pendingBorder: string;
  pendingBg: string;
  iconColor: string; // inactive icon colour
}

export const MODE_OPTIONS: ModeOption[] = [
  {
    mode: "offline",
    label: "Offline",
    description: "Station off the air. Viewers see the offline screen.",
    icon: WifiOff,
    activeBg: "bg-red-700",
    activeBorder: "border-red-500",
    pendingBorder: "border-red-500/70",
    pendingBg: "bg-red-950/60",
    iconColor: "text-red-400",
  },
  {
    mode: "scheduler",
    label: "Scheduler",
    description: "Schedule-driven. Content switches automatically.",
    icon: CalendarClock,
    activeBg: "bg-blue-700",
    activeBorder: "border-blue-500",
    pendingBorder: "border-blue-500/70",
    pendingBg: "bg-blue-950/60",
    iconColor: "text-blue-400",
  },
  {
    mode: "stream-intake",
    label: "Stream Intake",
    description: "HLS, DASH, social stream, or file URL player.",
    icon: MonitorPlay,
    activeBg: "bg-untele",
    activeBorder: "border-untele",
    pendingBorder: "border-untele/70",
    pendingBg: "bg-untele/10",
    iconColor: "text-untele",
  },
  {
    mode: "stream-wall",
    label: "Stream Wall",
    description: "Multi-stream grid — multiple feeds at once.",
    icon: Grid3X3,
    activeBg: "bg-purple-700",
    activeBorder: "border-purple-500",
    pendingBorder: "border-purple-500/70",
    pendingBg: "bg-purple-950/60",
    iconColor: "text-purple-400",
  },
  {
    mode: "music-video",
    label: "Music Video Feed",
    description: "Continuous RM.tv music video rotation.",
    icon: Music,
    activeBg: "bg-orange-600",
    activeBorder: "border-orange-500",
    pendingBorder: "border-orange-500/70",
    pendingBg: "bg-orange-950/60",
    iconColor: "text-orange-400",
  },
  {
    mode: "media-library",
    label: "Media Library",
    description: "Play any R2 file on demand — music, docs, or other media.",
    icon: Library,
    activeBg: "bg-green-700",
    activeBorder: "border-green-500",
    pendingBorder: "border-green-500/70",
    pendingBg: "bg-green-950/60",
    iconColor: "text-green-400",
  },
];

// ─── Props ─────────────────────────────────────────────────────────────────────

export interface VideoModeControlsProps {
  /** Mode currently live on the server */
  activeMode: VideoDisplayMode;
  /** Mode the user has clicked but not yet saved (equals activeMode when not editing) */
  pendingMode: VideoDisplayMode;
  isEditing: boolean;
  isSaving: boolean;
  lastUpdated?: Date | string;
  updatedBy?: string;
  onTileClick: (mode: VideoDisplayMode) => void;
  onEditStart: () => void;
  onSave: () => void;
  onCancel: () => void;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

const VideoModeControls = ({
  activeMode,
  pendingMode,
  isEditing,
  isSaving,
  lastUpdated,
  updatedBy,
  onTileClick,
  onEditStart,
  onSave,
  onCancel,
  className,
}: VideoModeControlsProps) => {
  return (
    <div className={cn("bg-slate-950 border border-slate-800 p-5", className)}>
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {isEditing ? (
            <Pencil className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-slate-600" />
          )}
          <h3 className="text-sm font-black uppercase tracking-widest text-white">
            Broadcast Mode
          </h3>
          {!isEditing && (
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 ml-1">
              — locked
            </span>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {!isEditing ? (
            <button
              onClick={onEditStart}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition-all"
            >
              <Pencil className="w-3 h-3" />
              Edit
            </button>
          ) : (
            <>
              <button
                onClick={onCancel}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold disabled:opacity-50 transition-all"
              >
                <X className="w-3 h-3" />
                Cancel
              </button>
              <button
                onClick={onSave}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-semibold disabled:opacity-50 transition-all"
              >
                {isSaving ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : (
                  <Check className="w-3 h-3" />
                )}
                {isSaving ? "Saving…" : "Save Changes"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Tiles ────────────────────────────────────────────────────────── */}
      {/* Faded + pointer-events-none when locked */}
      <div
        className={cn(
          "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-2.5 transition-opacity duration-200",
          !isEditing && "opacity-40 pointer-events-none select-none"
        )}
      >
        {MODE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isLive = activeMode === opt.mode;
          const isPending = pendingMode === opt.mode;
          const isDirty = pendingMode !== activeMode; // user picked something different

          return (
            <button
              key={opt.mode}
              onClick={() => onTileClick(opt.mode)}
              disabled={isSaving}
              title={opt.description}
              className={cn(
                "relative flex flex-col items-start gap-2 p-3.5 border-2 rounded-lg text-left transition-all disabled:opacity-50",
                // Live & selected
                isLive && isPending &&
                  `${opt.activeBg} ${opt.activeBorder} text-white shadow-lg`,
                // Live but user picked something else
                isLive && !isPending &&
                  "bg-slate-900 border-slate-600 text-slate-400 opacity-60",
                // Pending (user selected, not yet live)
                !isLive && isPending &&
                  `${opt.pendingBg} ${opt.pendingBorder} text-white`,
                // Neither live nor pending
                !isLive && !isPending &&
                  "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:bg-slate-800"
              )}
            >
              {/* Live dot */}
              {isLive && (
                <span className="absolute top-2.5 right-2.5 flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                </span>
              )}

              {/* Pending-but-not-live ring */}
              {!isLive && isPending && isDirty && (
                <span className="absolute top-2.5 right-2.5 flex h-1.5 w-1.5">
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white/70 ring-1 ring-white/40" />
                </span>
              )}

              <Icon
                className={cn(
                  "w-4 h-4",
                  (isLive && isPending) || (!isLive && isPending)
                    ? "text-white"
                    : opt.iconColor
                )}
              />

              <div>
                <p className={cn(
                  "text-xs font-black uppercase tracking-wide",
                  (isLive && isPending) || (!isLive && isPending) ? "text-white" : "text-slate-300"
                )}>
                  {opt.label}
                </p>
                <p className={cn(
                  "text-[10px] mt-0.5 leading-snug",
                  (isLive && isPending) || (!isLive && isPending) ? "text-white/60" : "text-slate-500"
                )}>
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      {isEditing && pendingMode !== activeMode && (
        <p className="mt-3 text-[11px] text-amber-400/80">
          Pending change: switching to <span className="font-bold capitalize">{pendingMode.replace("-", " ")}</span>.
          Click Save to go live.
        </p>
      )}
      {lastUpdated && (
        <p className="mt-2 text-[10px] text-slate-700">
          Last updated {new Date(lastUpdated).toLocaleString()}
          {updatedBy && ` by ${updatedBy}`}
        </p>
      )}
    </div>
  );
};

export default VideoModeControls;
