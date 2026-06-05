"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  VideoDisplayMode,
  VideoModeConfig,
  PrimaryVideoConfig,
  StreamWallConfig,
  LayoutTemplate,
} from "@/types";

// Default configs used when stored D1 data has no sub-config yet
const FALLBACK_PRIMARY_VIDEO: PrimaryVideoConfig = {
  streamUrl: "",
  title: "UnTelevised Live",
  autoplay: true,
  controls: true,
  muted: true,
};
import { useVideoMode, createDefaultVideoModeConfig } from "@/hooks/useVideoMode";
import { useStream } from "@/stores/stream-store";
import PrimaryVideoControls from "./PrimaryVideoControls";
import StreamWallControls from "./StreamWallControls";
import { BroadcastSchedulerPanel } from "./BroadcastSchedulerPanel";
import { RmtvControlPanel } from "./RmtvControlPanel";
import { cn } from "@/lib/utils";
import {
  Grid3X3,
  RefreshCw,
  Check,
  X,
  AlertTriangle,
  WifiOff,
  CalendarClock,
  Music,
  MonitorPlay,
  ChevronRight,
} from "lucide-react";

interface VideoModeControlsProps {
  className?: string;
  onModeChange?: (mode: VideoDisplayMode) => void;
  onConfigUpdate?: (config: VideoModeConfig) => void;
}

// ─── Mode definitions ──────────────────────────────────────────────────────────

interface ModeOption {
  mode: VideoDisplayMode;
  label: string;
  description: string;
  icon: React.ElementType;
  accent: string;       // tailwind bg class for active state
  accentBorder: string; // tailwind border class for active state
  accentText: string;   // icon/text color when active
  iconColor: string;    // icon color when inactive
}

const MODE_OPTIONS: ModeOption[] = [
  {
    mode: "offline",
    label: "Offline",
    description: "Station is off the air. Viewers see the offline screen.",
    icon: WifiOff,
    accent: "bg-red-700",
    accentBorder: "border-red-600/60",
    accentText: "text-white",
    iconColor: "text-red-400",
  },
  {
    mode: "scheduler",
    label: "Scheduler",
    description: "Schedule-driven broadcast. Content switches automatically.",
    icon: CalendarClock,
    accent: "bg-blue-700",
    accentBorder: "border-blue-600/60",
    accentText: "text-white",
    iconColor: "text-blue-400",
  },
  {
    mode: "stream-intake",
    label: "Stream Intake",
    description: "Live HLS, DASH, social media intake, or file URL player.",
    icon: MonitorPlay,
    accent: "bg-untele",
    accentBorder: "border-untele/60",
    accentText: "text-white",
    iconColor: "text-untele",
  },
  {
    mode: "stream-wall",
    label: "Stream Wall",
    description: "Multi-stream grid — broadcast multiple feeds at once.",
    icon: Grid3X3,
    accent: "bg-purple-700",
    accentBorder: "border-purple-600/60",
    accentText: "text-white",
    iconColor: "text-purple-400",
  },
  {
    mode: "music-video",
    label: "Music Video Feed",
    description: "Continuous RM.tv music video rotation for all viewers.",
    icon: Music,
    accent: "bg-orange-600",
    accentBorder: "border-orange-500/60",
    accentText: "text-white",
    iconColor: "text-orange-400",
  },
];

// Map backward-compat "primary" to "stream-intake" for the UI
function normalizeMode(mode: VideoDisplayMode): VideoDisplayMode {
  return mode === "primary" ? "stream-intake" : mode;
}

// ─── Component ────────────────────────────────────────────────────────────────

const VideoModeControls = ({
  className,
  onModeChange,
  onConfigUpdate,
}: VideoModeControlsProps) => {
  const {
    currentMode,
    isLoading,
    error,
    switchMode,
    updatePrimaryVideo,
    updateStreamWall,
    getAvailableLayouts,
    refreshConfig,
  } = useVideoMode();

  const { getAllStreams } = useStream();

  const [availableLayouts, setAvailableLayouts] = useState<LayoutTemplate[]>([]);
  const [selectedStreams, setSelectedStreams] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [localConfig, setLocalConfig] = useState<VideoModeConfig | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const localConfigRef = useRef<VideoModeConfig | null>(null);

  useEffect(() => {
    localConfigRef.current = localConfig;
  }, [localConfig]);

  useEffect(() => {
    getAvailableLayouts()
      .then(setAvailableLayouts)
      .catch((err) => console.error("Failed to load layouts:", err));
  }, [getAvailableLayouts]);

  useEffect(() => {
    if (currentMode) {
      setLocalConfig(currentMode);
      if (currentMode.streamWall?.selectedStreams) {
        setSelectedStreams(currentMode.streamWall.selectedStreams);
      }
    }
  }, [currentMode]);

  const activeMode: VideoDisplayMode = normalizeMode(
    currentMode?.mode ?? "stream-intake"
  );

  // ── Mode switching ──────────────────────────────────────────────────────────

  const handleModeSwitch = useCallback(
    async (mode: VideoDisplayMode) => {
      try {
        setIsSaving(true);
        await switchMode(mode);
        setIsEditing(false);
        onModeChange?.(mode);
      } catch (err) {
        console.error("Failed to switch mode:", err);
      } finally {
        setIsSaving(false);
      }
    },
    [switchMode, onModeChange]
  );

  // ── Config editing ──────────────────────────────────────────────────────────

  const handleSaveConfig = useCallback(async () => {
    if (!localConfig) return;
    try {
      setIsSaving(true);
      if (
        (localConfig.mode === "primary" ||
          localConfig.mode === "stream-intake" ||
          localConfig.mode === "scheduler") &&
        localConfig.primaryVideo
      ) {
        await updatePrimaryVideo(localConfig.primaryVideo);
      } else if (
        localConfig.mode === "stream-wall" &&
        localConfig.streamWall
      ) {
        await updateStreamWall(localConfig.streamWall);
      }
      setIsEditing(false);
      onConfigUpdate?.(localConfig);
    } catch (err) {
      console.error("Failed to save configuration:", err);
    } finally {
      setIsSaving(false);
    }
  }, [localConfig, updatePrimaryVideo, updateStreamWall, onConfigUpdate]);

  const handleCancelEdit = useCallback(() => {
    setLocalConfig(currentMode);
    setIsEditing(false);
  }, [currentMode]);

  const handlePrimaryVideoChange = useCallback(
    (updates: Partial<PrimaryVideoConfig>) => {
      const current = localConfigRef.current;
      if (!current) return;
      setLocalConfig({
        ...current,
        primaryVideo: { ...(current.primaryVideo ?? FALLBACK_PRIMARY_VIDEO), ...updates },
      });
    },
    []
  );

  const handleStreamWallChange = useCallback(
    (updates: Partial<StreamWallConfig>) => {
      const current = localConfigRef.current;
      if (!current || current.mode !== "stream-wall") return;
      setLocalConfig({
        ...current,
        mode: "stream-wall",
        streamWall: { ...current.streamWall!, ...updates },
      });
    },
    []
  );

  const handleLayoutSelect = useCallback(
    (layout: LayoutTemplate) => handleStreamWallChange({ layoutTemplate: layout }),
    [handleStreamWallChange]
  );

  const handleStreamToggle = useCallback(
    (streamId: string) => {
      const next = selectedStreams.includes(streamId)
        ? selectedStreams.filter((id) => id !== streamId)
        : [...selectedStreams, streamId];
      setSelectedStreams(next);
      handleStreamWallChange({ selectedStreams: next });
    },
    [selectedStreams, handleStreamWallChange]
  );

  // Fallback sub-configs so sub-panels always render even on first-switch
  const effectivePrimaryVideo =
    localConfig?.primaryVideo ?? FALLBACK_PRIMARY_VIDEO;
  const effectiveStreamWall =
    localConfig?.streamWall ?? createDefaultVideoModeConfig("stream-wall").streamWall!;

  // ── Loading / error states ──────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className={cn("p-6 bg-slate-900 rounded-lg", className)}>
        <div className="flex items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-untele" />
          <span className="text-slate-300">Loading video configuration…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn("p-6 bg-slate-900 rounded-lg", className)}>
        <div className="flex items-center text-red-400 gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
        <button
          onClick={refreshConfig}
          className="px-4 py-2 bg-untele text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className={cn("space-y-6", className)}>

      {/* ── Main Mode Selector ──────────────────────────────────────────────── */}
      <div className="bg-slate-950 border border-slate-800 p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-black uppercase tracking-widest text-white">
              Broadcast Mode
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose what viewers see right now
            </p>
          </div>

          {/* Edit/Save/Cancel controls — only for modes with sub-config */}
          {(activeMode === "stream-intake" || activeMode === "stream-wall") && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">Edit</span>
              <button
                onClick={() => setIsEditing(!isEditing)}
                disabled={isSaving}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50",
                  isEditing ? "bg-untele" : "bg-slate-800"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    isEditing ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>

              {isEditing && (
                <div className="flex items-center gap-2 ml-2">
                  <button
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveConfig}
                    disabled={isSaving}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm disabled:opacity-50"
                  >
                    {isSaving
                      ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      : <Check className="w-3.5 h-3.5" />}
                    {isSaving ? "Saving…" : "Save"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 5-mode tile grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isActive = activeMode === opt.mode;
            return (
              <button
                key={opt.mode}
                onClick={() => !isSaving && handleModeSwitch(opt.mode)}
                disabled={isSaving}
                title={opt.description}
                className={cn(
                  "relative flex flex-col items-start gap-2 p-4 border rounded-lg text-left transition-all disabled:opacity-50",
                  isActive
                    ? `${opt.accent} ${opt.accentBorder} ${opt.accentText} shadow-lg`
                    : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 hover:bg-slate-800"
                )}
              >
                {/* Active indicator */}
                {isActive && (
                  <span className="absolute top-2 right-2 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                  </span>
                )}

                <Icon
                  className={cn(
                    "w-5 h-5",
                    isActive ? "text-white" : opt.iconColor
                  )}
                />
                <div>
                  <p className={cn("text-sm font-black uppercase tracking-wide", isActive ? "text-white" : "text-slate-200")}>
                    {opt.label}
                  </p>
                  <p className={cn("text-xs mt-0.5 leading-snug", isActive ? "text-white/70" : "text-slate-500")}>
                    {opt.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Last-updated footer */}
        {currentMode?.lastUpdated && (
          <p className="mt-4 text-[11px] text-slate-600">
            Last updated{" "}
            {new Date(currentMode.lastUpdated).toLocaleString()}
            {currentMode.updatedBy && ` by ${currentMode.updatedBy}`}
          </p>
        )}
      </div>

      {/* ── Mode-specific sub-panel ─────────────────────────────────────────── */}

      {/* Offline — informational only */}
      {activeMode === "offline" && (
        <div className="bg-slate-950 border border-red-900/40 p-6">
          <div className="flex items-center gap-3 mb-3">
            <WifiOff className="w-5 h-5 text-red-400 shrink-0" />
            <h4 className="text-base font-black uppercase tracking-widest text-white">
              Station Offline
            </h4>
          </div>
          <p className="text-sm text-slate-400">
            Viewers are seeing the offline screen. Select a different mode above
            to resume broadcasting.
          </p>
        </div>
      )}

      {/* Scheduler */}
      {activeMode === "scheduler" && <BroadcastSchedulerPanel />}

      {/* Stream Intake — always show; falls back to defaults if no config stored yet */}
      {activeMode === "stream-intake" && (
        <PrimaryVideoControls
          config={effectivePrimaryVideo}
          isEditing={isEditing}
          onChange={handlePrimaryVideoChange}
        />
      )}

      {/* Stream Wall — falls back to default layout if no config stored yet */}
      {activeMode === "stream-wall" && (
        <StreamWallControls
          config={effectiveStreamWall}
          availableLayouts={availableLayouts}
          availableStreams={getAllStreams()}
          selectedStreams={selectedStreams}
          isEditing={isEditing}
          onLayoutSelect={handleLayoutSelect}
          onStreamToggle={handleStreamToggle}
          onChange={handleStreamWallChange}
        />
      )}

      {/* Music Video Feed */}
      {activeMode === "music-video" && (
        <div className="space-y-4">
          <RmtvControlPanel />
          <div className="bg-slate-950 border border-slate-800 p-4 flex items-center justify-between">
            <span className="text-sm text-slate-400">
              Manage the music video library
            </span>
            <a
              href="/admin/music-library"
              className="flex items-center gap-1.5 text-sm text-orange-400 hover:text-orange-300 transition-colors"
            >
              Open Music Library
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoModeControls;
