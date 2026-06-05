"use client";

import { useCallback, useState } from "react";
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
import { AlertTriangle, Monitor, Grid3X3 } from "lucide-react";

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
  const { autoPlayBySchedule, setAutoPlayBySchedule, isRmtvActive } =
    useScheduleAutoplay();
  const [manualMvMode, setManualMvMode] = useState(false);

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
    // Music video mode takes priority over any normal stream mode
    if (isMusicVideoActive) {
      return (
        <MusicVideoPlayer
          className="w-full h-full"
          onExit={manualMvMode ? () => setManualMvMode(false) : undefined}
        />
      );
    }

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
            onMvModeToggle={() => setManualMvMode((v) => !v)}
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
      {/* Mode indicator */}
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
