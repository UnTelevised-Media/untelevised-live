"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  VideoDisplayMode,
  VideoModeConfig,
  PrimaryVideoConfig,
  StreamWallConfig,
  LayoutTemplate,
} from "@/types";
import { useVideoMode } from "@/hooks/useVideoMode";
import { useStream } from "@/stores/stream-store";
import PrimaryVideoControls from "./PrimaryVideoControls";
import StreamWallControls from "./StreamWallControls";
import { cn } from "@/lib/utils";
import {
  Monitor,
  Grid3X3,
  Settings,
  RefreshCw,
  Check,
  X,
  AlertTriangle,
  WifiOff,
} from "lucide-react";

interface VideoModeControlsProps {
  className?: string;
  onModeChange?: (mode: VideoDisplayMode) => void;
  onConfigUpdate?: (config: VideoModeConfig) => void;
}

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

  const [availableLayouts, setAvailableLayouts] = useState<LayoutTemplate[]>(
    []
  );
  const [selectedStreams, setSelectedStreams] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [localConfig, setLocalConfig] = useState<VideoModeConfig | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Use ref to avoid dependency issues
  const localConfigRef = useRef<VideoModeConfig | null>(null);

  // Update ref when localConfig changes
  useEffect(() => {
    localConfigRef.current = localConfig;
  }, [localConfig]);

  // Load available layouts
  useEffect(() => {
    const loadLayouts = async () => {
      try {
        const layouts = await getAvailableLayouts();
        setAvailableLayouts(layouts);
      } catch (error) {
        console.error("Failed to load layouts:", error);
      }
    };
    loadLayouts();
  }, [getAvailableLayouts]);

  // Sync local config with current mode
  useEffect(() => {
    if (currentMode) {
      setLocalConfig(currentMode);
      if (currentMode.streamWall?.selectedStreams) {
        setSelectedStreams(currentMode.streamWall.selectedStreams);
      }
    }
  }, [currentMode]);

  const handleModeSwitch = useCallback(
    async (mode: VideoDisplayMode) => {
      try {
        setIsSaving(true);
        await switchMode(mode);
        onModeChange?.(mode);
      } catch (error) {
        console.error("Failed to switch mode:", error);
      } finally {
        setIsSaving(false);
      }
    },
    [switchMode, onModeChange]
  );

  const handleSaveConfig = useCallback(async () => {
    if (!localConfig) {
      return;
    }

    try {
      setIsSaving(true);

      if (localConfig.mode === "primary" && localConfig.primaryVideo) {
        await updatePrimaryVideo(localConfig.primaryVideo);
      } else if (localConfig.mode === "stream-wall" && localConfig.streamWall) {
        await updateStreamWall(localConfig.streamWall);
      }

      setIsEditing(false);
      onConfigUpdate?.(localConfig);
    } catch (error) {
      console.error("Failed to save configuration:", error);
    } finally {
      setIsSaving(false);
    }
  }, [localConfig, updatePrimaryVideo, updateStreamWall, onConfigUpdate]);

  const handleCancelEdit = useCallback(() => {
    setLocalConfig(currentMode);
    setIsEditing(false);
  }, [currentMode]);

  const handleGoOffline = useCallback(async () => {
    if (!currentMode) {
      return;
    }

    try {
      setIsSaving(true);

      // Set stream URL to empty to trigger offline mode
      if (currentMode.mode === "primary" && currentMode.primaryVideo) {
        await updatePrimaryVideo({
          ...currentMode.primaryVideo,
          streamUrl: "",
        });
      }

      onModeChange?.(currentMode.mode);
    } catch (error) {
      console.error("Failed to go offline:", error);
    } finally {
      setIsSaving(false);
    }
  }, [currentMode, updatePrimaryVideo, onModeChange]);

  const handlePrimaryVideoChange = useCallback(
    (updates: Partial<PrimaryVideoConfig>) => {
      const current = localConfigRef.current;
      if (!current || current.mode !== "primary") {
        return;
      }

      setLocalConfig({
        ...current!,
        mode: "primary",
        primaryVideo: {
          ...current!.primaryVideo!,
          ...updates,
        },
      });
    },
    []
  );

  const handleStreamWallChange = useCallback(
    (updates: Partial<StreamWallConfig>) => {
      const current = localConfigRef.current;
      if (!current || current.mode !== "stream-wall") {
        return;
      }

      setLocalConfig({
        ...current!,
        mode: "stream-wall",
        streamWall: {
          ...current!.streamWall!,
          ...updates,
        },
      });
    },
    []
  );

  const handleLayoutSelect = useCallback(
    (layout: LayoutTemplate) => {
      handleStreamWallChange({ layoutTemplate: layout });
    },
    [handleStreamWallChange]
  );

  const handleStreamToggle = useCallback(
    (streamId: string) => {
      const newSelectedStreams = selectedStreams.includes(streamId)
        ? selectedStreams.filter((id) => id !== streamId)
        : [...selectedStreams, streamId];

      setSelectedStreams(newSelectedStreams);
      handleStreamWallChange({ selectedStreams: newSelectedStreams });
    },
    [selectedStreams, handleStreamWallChange]
  );

  if (isLoading) {
    return (
      <div className={cn("p-6 bg-dark-800 rounded-lg", className)}>
        <div className="flex items-center justify-center">
          <RefreshCw className="w-6 h-6 animate-spin text-primary-500" />
          <span className="ml-2 text-gray-300">
            Loading video configuration...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn("p-6 bg-dark-800 rounded-lg", className)}>
        <div className="flex items-center text-red-400">
          <AlertTriangle className="w-6 h-6 mr-2" />
          <span>Error: {error}</span>
        </div>
        <button
          onClick={refreshConfig}
          className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!currentMode) {
    return (
      <div className={cn("p-6 bg-dark-800 rounded-lg", className)}>
        <div className="text-center">
          <Settings className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-semibold text-white mb-2">
            No Video Mode Configured
          </h3>
          <p className="text-gray-400 mb-6">
            Choose a video display mode to get started
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => handleModeSwitch("primary")}
              disabled={isSaving}
              className="p-4 bg-dark-700 hover:bg-dark-600 rounded-lg border border-dark-600 hover:border-primary-500 transition-colors disabled:opacity-50"
            >
              <Monitor className="w-8 h-8 mx-auto mb-2 text-primary-500" />
              <h4 className="font-semibold text-white">Primary Video</h4>
              <p className="text-sm text-gray-400">Single main video feed</p>
            </button>

            <button
              onClick={() => handleModeSwitch("stream-wall")}
              disabled={isSaving}
              className="p-4 bg-dark-700 hover:bg-dark-600 rounded-lg border border-dark-600 hover:border-primary-500 transition-colors disabled:opacity-50"
            >
              <Grid3X3 className="w-8 h-8 mx-auto mb-2 text-primary-500" />
              <h4 className="font-semibold text-white">Stream Wall</h4>
              <p className="text-sm text-gray-400">
                Multiple video feeds in a grid
              </p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Mode Selector */}
      <div className="bg-dark-800 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">
            Video Display Mode
          </h3>
          <div className="flex items-center space-x-4">
            {/* Edit Mode Toggle */}
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-300">Edit Mode</span>
              <button
                onClick={() => setIsEditing(!isEditing)}
                disabled={isSaving}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50",
                  isEditing ? "bg-primary-600" : "bg-gray-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    isEditing ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Action Buttons */}
            {isEditing && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="flex items-center space-x-2 px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  <span className="text-sm font-medium">Cancel</span>
                </button>
                <button
                  onClick={handleSaveConfig}
                  disabled={isSaving}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {isSaving ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span className="text-sm font-medium">
                    {isSaving ? "Saving..." : "Save Changes"}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className={cn(
                "p-3 rounded-lg border",
                currentMode.mode === "primary"
                  ? "bg-primary-600 border-primary-500 text-white"
                  : "bg-dark-700 border-dark-600 text-gray-300"
              )}
            >
              {currentMode.mode === "primary" ? (
                <Monitor className="w-6 h-6" />
              ) : (
                <Grid3X3 className="w-6 h-6" />
              )}
            </div>
            <div>
              <h3 className="font-medium text-white">
                {currentMode.mode === "primary"
                  ? "Primary Video Mode"
                  : "Stream Wall Mode"}
              </h3>
              <p className="text-sm text-gray-400">
                {currentMode.mode === "primary"
                  ? "Single main video feed"
                  : "Multiple video feeds in a grid"}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {currentMode.mode === "primary" && (
              <button
                onClick={() => handleModeSwitch("stream-wall")}
                disabled={isSaving}
                className="flex items-center space-x-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 border border-dark-600 hover:border-primary-500 text-gray-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <Grid3X3 className="w-4 h-4" />
                <span className="text-sm font-medium">Open Stream Wall</span>
              </button>
            )}

            {currentMode.mode === "stream-wall" && (
              <button
                onClick={() => handleModeSwitch("primary")}
                disabled={isSaving}
                className="flex items-center space-x-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 border border-dark-600 hover:border-primary-500 text-gray-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <Monitor className="w-4 h-4" />
                <span className="text-sm font-medium">Switch to Primary Video</span>
              </button>
            )}

            <button
              onClick={handleGoOffline}
              disabled={isSaving}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              <WifiOff className="w-4 h-4" />
              <span className="text-sm font-medium">Go Offline</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode-specific Configuration */}
      {currentMode.mode === "primary" && localConfig?.primaryVideo && (
        <PrimaryVideoControls
          config={localConfig.primaryVideo}
          isEditing={isEditing}
          onChange={handlePrimaryVideoChange}
        />
      )}

      {currentMode.mode === "stream-wall" && localConfig?.streamWall && (
        <StreamWallControls
          config={localConfig.streamWall}
          availableLayouts={availableLayouts}
          availableStreams={getAllStreams()}
          selectedStreams={selectedStreams}
          isEditing={isEditing}
          onLayoutSelect={handleLayoutSelect}
          onStreamToggle={handleStreamToggle}
          onChange={handleStreamWallChange}
        />
      )}

      {/* Configuration Info */}
      <div className="bg-dark-800 rounded-lg p-4">
        <div className="flex items-center justify-between text-sm text-gray-400">
          <span>Last updated: {currentMode.lastUpdated.toLocaleString()}</span>
          {currentMode.updatedBy && <span>by {currentMode.updatedBy}</span>}
        </div>
      </div>
    </div>
  );
};

export default VideoModeControls;
