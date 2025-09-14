"use client";

import { useState, useCallback } from "react";
import { PrimaryVideoConfig } from "@/types";
import { cn } from "@/lib/utils";
import {
  Monitor,
  Play,
  Volume2,
  VolumeX,
  Settings,
  ExternalLink,
  RotateCcw,
  Check,
  AlertTriangle,
} from "lucide-react";

interface PrimaryVideoControlsProps {
  config: PrimaryVideoConfig;
  isEditing: boolean;
  onChange: (updates: Partial<PrimaryVideoConfig>) => void;
  className?: string;
}

const PrimaryVideoControls = ({
  config,
  isEditing,
  onChange,
  className,
}: PrimaryVideoControlsProps) => {
  const [streamUrlInput, setStreamUrlInput] = useState(config.streamUrl);
  const [titleInput, setTitleInput] = useState(config.title ?? "");
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleStreamUrlChange = useCallback(
    (url: string) => {
      setStreamUrlInput(url);
      setValidationError(null);

      if (isEditing) {
        onChange({ streamUrl: url });
      }
    },
    [isEditing, onChange]
  );

  const handleTitleChange = useCallback(
    (title: string) => {
      setTitleInput(title);

      if (isEditing) {
        onChange({ title });
      }
    },
    [isEditing, onChange]
  );

  const validateStreamUrl = useCallback(async () => {
    if (!streamUrlInput.trim()) {
      setValidationError("Stream URL is required");
      return false;
    }

    try {
      setIsValidating(true);
      setValidationError(null);

      // Basic URL validation
      const url = new URL(streamUrlInput);
      if (!["http:", "https:", "rtmp:", "rtmps:"].includes(url.protocol)) {
        throw new Error("Invalid protocol. Use HTTP, HTTPS, RTMP, or RTMPS");
      }

      // Check if it's a valid streaming format
      const isHLS = streamUrlInput.includes(".m3u8");
      const isDASH = streamUrlInput.includes(".mpd");
      const isRTMP = streamUrlInput.startsWith("rtmp");

      if (!isHLS && !isDASH && !isRTMP) {
        console.warn("URL may not be a valid streaming format");
      }

      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid stream URL";
      setValidationError(message);
      return false;
    } finally {
      setIsValidating(false);
    }
  }, [streamUrlInput]);

  const handleTestStream = useCallback(async () => {
    const isValid = await validateStreamUrl();
    if (isValid) {
      // In a real implementation, this would test the stream connectivity
      console.warn("Testing stream:", streamUrlInput);
    }
  }, [validateStreamUrl, streamUrlInput]);

  const resetToDefaults = useCallback(() => {
    const defaults: PrimaryVideoConfig = {
      streamUrl: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
      title: "UnTelevised Live",
      autoplay: true,
      controls: true,
      muted: false,
    };

    setStreamUrlInput(defaults.streamUrl);
    setTitleInput(defaults.title ?? "");
    onChange(defaults);
  }, [onChange]);

  return (
    <div className={cn("bg-dark-800 rounded-lg p-6", className)}>
      <div className="flex items-center mb-6">
        <Monitor className="w-6 h-6 text-primary-500 mr-3" />
        <h3 className="text-lg font-semibold text-white">
          Primary Video Configuration
        </h3>
      </div>

      <div className="space-y-6">
        {/* Stream URL */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Stream URL *
          </label>
          <div className="flex space-x-2">
            <div className="flex-1">
              <input
                type="url"
                value={streamUrlInput}
                onChange={(e) => handleStreamUrlChange(e.target.value)}
                disabled={!isEditing}
                placeholder="https://live.untelevised.live/hls.m3u8"
                className={cn(
                  "w-full px-3 py-2 bg-dark-700 border rounded-lg text-white placeholder-gray-400",
                  "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  validationError ? "border-red-500" : "border-dark-600"
                )}
              />
              {validationError && (
                <p className="mt-1 text-sm text-red-400 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  {validationError}
                </p>
              )}
            </div>

            {isEditing && (
              <button
                onClick={handleTestStream}
                disabled={isValidating ?? !streamUrlInput.trim()}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isValidating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <ExternalLink className="w-4 h-4" />
                )}
                <span>Test</span>
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-400">
            Supports HLS (.m3u8), DASH (.mpd), and RTMP streams
          </p>
        </div>

        {/* Stream Title */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Stream Title
          </label>
          <input
            type="text"
            value={titleInput}
            onChange={(e) => handleTitleChange(e.target.value)}
            disabled={!isEditing}
            placeholder="Enter stream title"
            className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* Playback Settings */}
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3">
            Playback Settings
          </h4>
          <div className="space-y-3">
            {/* Autoplay */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Play className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">Autoplay</span>
              </div>
              <button
                onClick={() => onChange({ autoplay: !config.autoplay })}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.autoplay ? "bg-primary-600" : "bg-dark-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    config.autoplay ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Settings className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">Show Controls</span>
              </div>
              <button
                onClick={() => onChange({ controls: !config.controls })}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.controls ? "bg-primary-600" : "bg-dark-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    config.controls ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Muted */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {config.muted ? (
                  <VolumeX className="w-4 h-4 text-gray-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-gray-400" />
                )}
                <span className="text-sm text-gray-300">Start Muted</span>
              </div>
              <button
                onClick={() => onChange({ muted: !config.muted })}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.muted ? "bg-primary-600" : "bg-dark-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    config.muted ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Stream Preview */}
        {config.streamUrl && (
          <div>
            <h4 className="text-sm font-medium text-gray-300 mb-3">Preview</h4>
            <div className="aspect-video bg-dark-900 rounded-lg border border-dark-600 flex items-center justify-center">
              <div className="text-center text-gray-400">
                <Monitor className="w-12 h-12 mx-auto mb-2" />
                <p className="text-sm">Stream preview would appear here</p>
                <p className="text-xs opacity-70">
                  {config.streamUrl.length > 50
                    ? `${config.streamUrl.substring(0, 50)}...`
                    : config.streamUrl}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        {isEditing && (
          <div className="flex items-center justify-between pt-4 border-t border-dark-600">
            <button
              onClick={resetToDefaults}
              className="flex items-center space-x-2 px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </button>

            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <Check className="w-4 h-4 text-green-400" />
              <span>Changes will be saved automatically</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrimaryVideoControls;
