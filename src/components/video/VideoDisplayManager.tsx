"use client";

import { useCallback } from "react";
import {
  VideoDisplayMode,
  PrimaryVideoConfig,
  StreamWallConfig,
  GridLayout,
  LayoutTemplate,
} from "@/types";
import PrimaryVideoPlayer from "./PrimaryVideoPlayer";
import StreamGrid from "../stream/StreamGrid";
import { OfflineFallback } from "./OfflineFallback";
import { MusicVideoPlayer } from "./MusicVideoPlayer";
import { useVideoMode } from "@/hooks/useVideoMode";
import { useScheduleAutoplay } from "@/hooks/useScheduleAutoplay";
import { cn } from "@/lib/utils";
import { AlertTriangle, Monitor, Grid3X3, Tv2, CalendarClock } from "lucide-react";

interface VideoDisplayManagerProps {
  className?: string;
  showModeIndicator?: boolean;
  allowModeSwitch?: boolean;
}

export const VideoDisplayManager = ({
  className,
  showModeIndicator = true,
  allowModeSwitch = false,
}: VideoDisplayManagerProps) => {
  const { currentMode, switchMode, updatePrimaryVideo, updateStreamWall } =
    useVideoMode();
  const {
    autoPlayBySchedule,
    setAutoPlayBySchedule,
    isRmtvActive,
    manualMvMode,
    setManualMvMode,
  } = useScheduleAutoplay();

  // Music video mode is active when manually triggered or schedule-driven
  const isMusicVideoActive = manualMvMode || (autoPlayBySchedule && isRmtvActive);

  const handlePrimaryVideoConfigChange = useCallback(
    async (config: Partial<PrimaryVideoConfig>) => {
      try {
        await updatePrimaryVideo(config);
      } catch (err) {
        console.error("Failed to update primary video config:", err);
      }
    },
    [updatePrimaryVideo]
  );

  const handleStreamWallConfigChange = useCallback(
    async (config: Partial<StreamWallConfig>) => {
      try {
        await updateStreamWall(config);
      } catch (err) {
        console.error("Failed to update stream wall config:", err);
      }
    },
    [updateStreamWall]
  );

  const handleModeSwitch = useCallback(
    async (mode: VideoDisplayMode) => {
      try {
        await switchMode(mode);
      } catch (err) {
        console.error("Failed to switch video mode:", err);
      }
    },
    [switchMode]
  );

  const handleError = useCallback((errorMessage: string) => {
    console.error("Video display error:", errorMessage);
  }, []);

  // Exit music video mode: clear manual flag OR disable schedule toggle
  const handleExitMusicVideo = useCallback(() => {
    if (manualMvMode) {
      setManualMvMode(false);
    } else {
      setAutoPlayBySchedule(false);
    }
  }, [manualMvMode, setAutoPlayBySchedule]);

  // Music video mode takes priority — check BEFORE the !currentMode guard so
  // manual mode works immediately even while the primary stream config is loading.
  if (isMusicVideoActive) {
    return (
      <div className={cn("relative flex flex-col", className)}>
        {showModeIndicator && (
          <div className="absolute top-3 left-3 z-30">
            <div className="glass-dark flex items-center gap-2 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-slate-300 border border-slate-700/50">
              <Tv2 className="w-3.5 h-3.5 text-orange-400" />
              RM.tv
            </div>
          </div>
        )}
        <div className="w-full h-full min-h-[400px]">
          <MusicVideoPlayer
            className="w-full h-full"
            onExit={handleExitMusicVideo}
          />
        </div>
      </div>
    );
  }

  if (!currentMode) {
    return (
      <div className={cn("relative w-full h-full", className)}>
        <OfflineFallback
          className="w-full h-full"
          showControls={true}
          autoplay={true}
          muted={true}
        />
      </div>
    );
  }

  const renderVideoDisplay = () => {
    switch (currentMode.mode) {
      case "primary":
        if (!currentMode.primaryVideo) {
          return (
            <div className="flex items-center justify-center h-full bg-black text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto mb-4">
                  <Monitor className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">
                  No Stream Configured
                </h3>
                <p className="text-sm text-slate-600">
                  Configure the primary video in the admin dashboard
                </p>
              </div>
            </div>
          );
        }
        return (
          <PrimaryVideoPlayer
            config={currentMode.primaryVideo}
            onConfigChange={handlePrimaryVideoConfigChange}
            onError={handleError}
            className="w-full h-full"
            autoPlayBySchedule={autoPlayBySchedule}
            onAutoPlayToggle={setAutoPlayBySchedule}
            manualMvActive={manualMvMode}
            onMvModeToggle={() => setManualMvMode(!manualMvMode)}
          />
        );

      case "stream-wall":
        if (!currentMode.streamWall) {
          return (
            <div className="flex items-center justify-center h-full bg-black text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto mb-4">
                  <Grid3X3 className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">
                  Stream Wall Not Configured
                </h3>
                <p className="text-sm text-slate-600">
                  Configure the stream wall in the admin dashboard
                </p>
              </div>
            </div>
          );
        }
        return (
          <StreamGrid
            layout={currentMode.streamWall.layoutTemplate}
            maxStreams={currentMode.streamWall.selectedStreams.length}
            allowResize={false}
            allowDragDrop={false}
            className="w-full h-full"
            onLayoutChange={(layout: GridLayout | LayoutTemplate) => {
              handleStreamWallConfigChange({ layoutTemplate: layout });
            }}
          />
        );

      default:
        return (
          <div className="flex items-center justify-center h-full bg-black text-slate-500">
            <div className="text-center">
              <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-untele/40" />
              <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">
                Unknown Mode
              </h3>
              <p className="text-sm text-slate-600">{currentMode.mode}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={cn("relative flex flex-col", className)}>
      {/* Mode indicator — RM.tv handled by its own early-return above */}
      {showModeIndicator && (
        <div className="absolute top-3 left-3 z-30">
          <div className="glass-dark flex items-center gap-2 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-slate-300 border border-slate-700/50">
            {currentMode.mode === "primary" ? (
              <Monitor className="w-3.5 h-3.5 text-untele" />
            ) : (
              <Grid3X3 className="w-3.5 h-3.5 text-untele" />
            )}
            {currentMode.mode === "primary" ? "Primary" : "Stream Wall"}
          </div>
        </div>
      )}

      {/* Mode switch (admin) */}
      {allowModeSwitch && (
        <div className="absolute top-3 right-3 z-30 flex gap-1">
          <button
            onClick={() => handleModeSwitch("primary")}
            className={cn(
              "p-2 rounded-lg transition-all text-sm",
              currentMode.mode === "primary"
                ? "bg-untele text-white shadow-[0_0_12px_theme(colors.untele/50%)]"
                : "glass-dark text-slate-400 hover:text-white border border-slate-700/50"
            )}
            title="Primary Video"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleModeSwitch("stream-wall")}
            className={cn(
              "p-2 rounded-lg transition-all",
              currentMode.mode === "stream-wall"
                ? "bg-untele text-white shadow-[0_0_12px_theme(colors.untele/50%)]"
                : "glass-dark text-slate-400 hover:text-white border border-slate-700/50"
            )}
            title="Stream Wall"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* RM.tv floating controls — shown in stream-wall mode when not in music video mode.
          In primary mode these controls live inside PrimaryVideoPlayer's settings panel. */}
      {!isMusicVideoActive && currentMode.mode === "stream-wall" && (
        <div className="absolute bottom-3 right-3 z-30 flex flex-col items-end gap-1.5">
          <div className="glass-dark flex items-center gap-2 px-3 py-1.5 border border-slate-700/50">
            <div className="flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-300">Auto Play by Schedule</span>
            </div>
            <button
              onClick={() => setAutoPlayBySchedule(!autoPlayBySchedule)}
              className={cn(
                "relative inline-flex h-4 w-8 items-center rounded-full transition-colors",
                autoPlayBySchedule ? "bg-orange-500" : "bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform",
                  autoPlayBySchedule ? "translate-x-4" : "translate-x-1"
                )}
              />
            </button>
          </div>
          <button
            onClick={() => setManualMvMode(true)}
            className="glass-dark flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-orange-400 border border-orange-500/40 hover:border-orange-500/80 transition-colors"
          >
            <Tv2 className="w-3.5 h-3.5" />
            Play Music Videos
          </button>
        </div>
      )}

      {/* Display */}
      <div className="w-full h-full min-h-[400px]">{renderVideoDisplay()}</div>

      {/* Updated timestamp */}
      {currentMode.lastUpdated && (
        <div className="px-3 pt-1.5">
          <span className="text-[10px] text-slate-700">
            Updated {new Date(currentMode.lastUpdated).toLocaleTimeString()}
            {currentMode.updatedBy && (
              <span className="ml-1">by {currentMode.updatedBy}</span>
            )}
          </span>
        </div>
      )}
    </div>
  );
};

export const DEFAULT_PRIMARY_CONFIG: PrimaryVideoConfig = {
  streamUrl: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
  title: "UnTelevised Live",
  autoplay: true,
  controls: true,
  muted: true,
};

export const DEFAULT_STREAM_WALL_CONFIG: Partial<StreamWallConfig> = {
  selectedStreams: [],
  showOverlays: true,
  overlayConfig: {
    showTitle: true,
    showStreamerName: true,
    showViewerCount: true,
    showStatus: true,
    position: "bottom-left",
    style: {
      backgroundColor: "rgba(0, 0, 0, 0.8)",
      textColor: "#ffffff",
      fontSize: 12,
      padding: 8,
      borderRadius: 4,
      opacity: 0.9,
    },
  },
  compositeSettings: {
    outputResolution: "1920x1080",
    outputBitrate: 6000,
    outputFps: 30,
    audioMixing: "single",
    transitionEffects: false,
  },
};
