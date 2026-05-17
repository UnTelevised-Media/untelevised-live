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
import { useVideoMode } from "@/hooks/useVideoMode";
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

  const handlePrimaryVideoConfigChange = useCallback(
    async (config: Partial<PrimaryVideoConfig>) => {
      try {
        await updatePrimaryVideo(config);
      } catch (err) {
        console.error("Failed to update primary video config:", err);
        // Don't show error UI, just log it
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
        // Don't show error UI, just log it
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
        // Don't show error UI, just log it
      }
    },
    [switchMode]
  );

  const handleError = useCallback((errorMessage: string) => {
    console.error("Video display error:", errorMessage);
    // Don't show error UI, just log it
  }, []);

  // Remove loading skeleton - always show content immediately
  // The useVideoMode hook now provides immediate fallback content

  // Only show error state for critical errors, not configuration issues
  // Most errors should fall through to show fallback content instead

  // The useVideoMode hook now always provides a fallback mode
  // so currentMode should never be null. If it is, show fallback content.
  if (!currentMode) {
    // This should rarely happen now, but provide a fallback just in case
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
            <div className="flex items-center justify-center h-full bg-dark-800 text-gray-400">
              <div className="text-center">
                <Monitor className="w-16 h-16 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  Primary Video Not Configured
                </h3>
                <p>
                  Please configure the primary video stream in the admin
                  dashboard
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
          />
        );

      case "stream-wall":
        if (!currentMode.streamWall) {
          return (
            <div className="flex items-center justify-center h-full bg-dark-800 text-gray-400">
              <div className="text-center">
                <Grid3X3 className="w-16 h-16 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  Stream Wall Not Configured
                </h3>
                <p>
                  Please configure the stream wall layout in the admin dashboard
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
              handleStreamWallConfigChange({
                layoutTemplate: layout,
              });
            }}
          />
        );

      default:
        return (
          <div className="flex items-center justify-center h-full bg-dark-800 text-gray-400">
            <div className="text-center">
              <AlertTriangle className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Unknown Video Mode</h3>
              <p>Mode: {currentMode.mode}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={cn("relative", className)}>
      {/* Mode indicator */}
      {showModeIndicator && (
        <div className="absolute top-4 left-4 z-30">
          <div className="flex items-center space-x-2 bg-black/60 text-white px-3 py-2 rounded-lg backdrop-blur-sm">
            {currentMode.mode === "primary" ? (
              <Monitor className="w-4 h-4" />
            ) : (
              <Grid3X3 className="w-4 h-4" />
            )}
            <span className="text-sm font-medium">
              {currentMode.mode === "primary" ? "Primary Video" : "Stream Wall"}
            </span>
          </div>
        </div>
      )}

      {/* Mode switch controls (for admin users) */}
      {allowModeSwitch && (
        <div className="absolute top-4 right-4 z-30">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleModeSwitch("primary")}
              className={cn(
                "p-2 rounded-lg transition-colors",
                currentMode.mode === "primary"
                  ? "bg-primary-600 text-white"
                  : "bg-black/60 text-gray-300 hover:bg-black/80"
              )}
              title="Switch to Primary Video"
            >
              <Monitor className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleModeSwitch("stream-wall")}
              className={cn(
                "p-2 rounded-lg transition-colors",
                currentMode.mode === "stream-wall"
                  ? "bg-primary-600 text-white"
                  : "bg-black/60 text-gray-300 hover:bg-black/80"
              )}
              title="Switch to Stream Wall"
            >
              <Grid3X3 className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Video display */}
      <div className="w-full h-full min-h-[400px]">{renderVideoDisplay()}</div>

      {/* Configuration info — sits above the controls bar */}
      {currentMode.lastUpdated && (
        <div className="absolute bottom-16 right-4 z-30">
          <div className="bg-black/60 text-white px-3 py-1 rounded-lg backdrop-blur-sm text-xs">
            Updated: {new Date(currentMode.lastUpdated).toLocaleTimeString()}
            {currentMode.updatedBy && (
              <span className="ml-2 text-gray-300">
                by {currentMode.updatedBy}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Default configurations for new modes
export const DEFAULT_PRIMARY_CONFIG: PrimaryVideoConfig = {
  streamUrl: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
  title: "UnTelevised Live",
  autoplay: true,
  controls: true,
  muted: true, // Start muted to comply with browser autoplay policies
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
