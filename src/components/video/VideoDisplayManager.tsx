"use client";

import { useState, useCallback } from "react";
import {
  VideoDisplayMode,
  PrimaryVideoConfig,
  StreamWallConfig,
  GridLayout,
  LayoutTemplate,
} from "@/types";
import PrimaryVideoPlayer from "./PrimaryVideoPlayer";
import StreamGrid from "../stream/StreamGrid";
import { useVideoMode } from "@/hooks/useVideoMode";
import { cn } from "@/lib/utils";
import { AlertTriangle, Settings, Monitor, Grid3X3 } from "lucide-react";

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
  const {
    currentMode,
    isLoading,
    error,
    switchMode,
    updatePrimaryVideo,
    updateStreamWall,
  } = useVideoMode();

  const [localError, setLocalError] = useState<string | null>(null);

  const handlePrimaryVideoConfigChange = useCallback(
    async (config: Partial<PrimaryVideoConfig>) => {
      try {
        await updatePrimaryVideo(config);
        setLocalError(null);
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to update primary video config";
        setLocalError(errorMessage);
      }
    },
    [updatePrimaryVideo]
  );

  const handleStreamWallConfigChange = useCallback(
    async (config: Partial<StreamWallConfig>) => {
      try {
        await updateStreamWall(config);
        setLocalError(null);
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to update stream wall config";
        setLocalError(errorMessage);
      }
    },
    [updateStreamWall]
  );

  const handleModeSwitch = useCallback(
    async (mode: VideoDisplayMode) => {
      try {
        await switchMode(mode);
        setLocalError(null);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to switch video mode";
        setLocalError(errorMessage);
      }
    },
    [switchMode]
  );

  const handleError = useCallback((errorMessage: string) => {
    setLocalError(errorMessage);
  }, []);

  if (isLoading) {
    return (
      <div
        className={cn(
          "relative w-full h-full min-h-[400px] bg-dark-900 rounded-lg overflow-hidden",
          className
        )}
      >
        {/* Enhanced skeleton with shimmer effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-700/20 to-transparent animate-pulse" />

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-gray-400">
              <div className="w-10 h-10 border-2 border-primary-600/30 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm font-medium">Loading Video</p>
            </div>
          </div>

          {/* Mock video interface elements */}
          <div className="absolute top-4 left-4 bg-black/30 rounded px-3 py-1">
            <div className="w-20 h-4 bg-gray-600/40 rounded" />
          </div>
          <div className="absolute top-4 right-4 bg-red-600/30 rounded px-2 py-1">
            <div className="w-8 h-4 bg-red-500/40 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error ?? localError) {
    return (
      <div
        className={cn(
          "relative w-full h-full min-h-[400px] bg-dark-900 rounded-lg",
          className
        )}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-400">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <h3 className="text-xl font-semibold mb-2 text-red-400">
              Configuration Error
            </h3>
            <p className="mb-4">{error ?? localError}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentMode) {
    return (
      <div
        className={cn(
          "relative w-full h-full min-h-[400px] bg-dark-900 rounded-lg",
          className
        )}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-400">
            <Settings className="w-16 h-16 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">
              No Video Mode Configured
            </h3>
            <p className="mb-4">
              Please configure a video display mode in the admin dashboard
            </p>
            {allowModeSwitch && (
              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => handleModeSwitch("primary")}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center space-x-2"
                >
                  <Monitor className="w-4 h-4" />
                  <span>Primary Video</span>
                </button>
                <button
                  onClick={() => handleModeSwitch("stream-wall")}
                  className="px-4 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors flex items-center space-x-2"
                >
                  <Grid3X3 className="w-4 h-4" />
                  <span>Stream Wall</span>
                </button>
              </div>
            )}
          </div>
        </div>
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

      {/* Configuration info */}
      {currentMode.lastUpdated && (
        <div className="absolute bottom-4 right-4 z-30">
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
  muted: false,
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
