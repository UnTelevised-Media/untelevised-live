"use client";

import { useState, useCallback, useEffect } from "react";
import { PrimaryVideoConfig, StreamType } from "@/types";
import {
  SocialStreamService,
  SocialStreamMetadata,
} from "@/lib/services/social-stream-service";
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
  Globe,
  Video,
  Grid3X3,
  Music,
  FileVideo,
} from "lucide-react";
import { FaYoutube, FaTwitch, FaFacebook } from "react-icons/fa";

interface PrimaryVideoControlsProps {
  config: PrimaryVideoConfig;
  isEditing: boolean;
  onChange: (updates: Partial<PrimaryVideoConfig>) => void;
  className?: string;
}

// Stream type options for the new intake system
const STREAM_TYPE_OPTIONS = [
  {
    type: "hls" as StreamType,
    label: "HLS/DASH Stream",
    description: "Traditional HLS (.m3u8) or DASH (.mpd) streams",
    icon: Globe,
    placeholder: "https://live.untelevised.live/hls.m3u8",
    supportedFormats: [".m3u8", ".mpd"],
  },
  {
    type: "social-stream" as StreamType,
    label: "Social Stream Intake",
    description: "YouTube, Twitch, TikTok, Facebook live streams",
    icon: Play,
    placeholder: "https://www.youtube.com/watch?v=...",
    supportedFormats: ["YouTube", "Twitch", "TikTok", "Facebook"],
  },
  {
    type: "file-url" as StreamType,
    label: "File URL Player",
    description: "Direct video file URLs (MP4, WebM, etc.)",
    icon: FileVideo,
    placeholder: "https://example.com/video.mp4",
    supportedFormats: [".mp4", ".webm", ".avi", ".mov", ".mkv"],
  },
  {
    type: "stream-wall" as StreamType,
    label: "Stream Wall",
    description: "Server-side composite video (coming soon)",
    icon: Grid3X3,
    placeholder: "stream-wall://composite",
    supportedFormats: ["Composite"],
    disabled: true,
  },
] as const;

const PrimaryVideoControls = ({
  config,
  isEditing,
  onChange,
  className,
}: PrimaryVideoControlsProps) => {
  const [streamUrlInput, setStreamUrlInput] = useState(config.streamUrl);
  const [titleInput, setTitleInput] = useState(config.title ?? "");
  const [selectedStreamType, setSelectedStreamType] =
    useState<StreamType>("hls");
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [validationSuccess, setValidationSuccess] = useState<string | null>(
    null
  );
  const [detectedMetadata, setDetectedMetadata] =
    useState<SocialStreamMetadata | null>(null);

  // Auto-detect stream type based on URL
  useEffect(() => {
    if (!streamUrlInput.trim()) {
      return;
    }

    const detectStreamType = () => {
      const url = streamUrlInput.toLowerCase();

      // Social media platforms
      if (url.includes("youtube.com") || url.includes("youtu.be")) {
        setSelectedStreamType("social-stream");
        return;
      }
      if (url.includes("twitch.tv")) {
        setSelectedStreamType("social-stream");
        return;
      }
      if (url.includes("tiktok.com")) {
        setSelectedStreamType("social-stream");
        return;
      }
      if (url.includes("facebook.com")) {
        setSelectedStreamType("social-stream");
        return;
      }

      // File URLs
      if (url.match(/\.(mp4|webm|avi|mov|mkv|m4v|flv)(\?|$)/)) {
        setSelectedStreamType("file-url");
        return;
      }

      // Stream Wall
      if (url.startsWith("stream-wall://")) {
        setSelectedStreamType("stream-wall");
        return;
      }

      // Default to HLS/DASH
      setSelectedStreamType("hls");
    };

    detectStreamType();
  }, [streamUrlInput]);

  const handleStreamUrlChange = useCallback(
    (url: string) => {
      setStreamUrlInput(url);
      setValidationError(null);
      setValidationSuccess(null);
      setDetectedMetadata(null);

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
      setValidationSuccess(null);
      setDetectedMetadata(null);

      // Validate based on detected stream type
      switch (selectedStreamType) {
        case "social-stream": {
          const result =
            await SocialStreamService.validateSocialStreamUrl(streamUrlInput);
          if (!result.isValid) {
            throw new Error(result.error ?? "Invalid social media URL");
          }

          if (result.metadata) {
            setDetectedMetadata(result.metadata);
            setValidationSuccess(
              `Valid ${result.metadata.platform} ${result.metadata.isLive ? "live stream" : "video"} detected`
            );

            // Auto-update title if not set
            if (!titleInput && result.metadata.title) {
              setTitleInput(result.metadata.title);
              onChange({ title: result.metadata.title });
            }
          }
          break;
        }

        case "file-url": {
          // Validate file URL
          const url = new URL(streamUrlInput);
          if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("File URLs must use HTTP or HTTPS protocol");
          }

          const supportedExtensions = [
            ".mp4",
            ".webm",
            ".avi",
            ".mov",
            ".mkv",
            ".m4v",
            ".flv",
          ];
          const hasValidExtension = supportedExtensions.some((ext) =>
            streamUrlInput.toLowerCase().includes(ext)
          );

          if (!hasValidExtension) {
            console.warn("URL may not be a supported video file format");
          }

          setValidationSuccess("Valid video file URL detected");
          break;
        }

        case "stream-wall": {
          if (!streamUrlInput.startsWith("stream-wall://")) {
            throw new Error(
              "Stream Wall URLs must start with 'stream-wall://'"
            );
          }
          setValidationSuccess(
            "Stream Wall configuration detected (placeholder)"
          );
          break;
        }

        case "hls":
        case "dash":
        case "rtmp":
        default: {
          // Traditional HLS/DASH/RTMP validation
          const url = new URL(streamUrlInput);
          if (!["http:", "https:", "rtmp:", "rtmps:"].includes(url.protocol)) {
            throw new Error(
              "Invalid protocol. Use HTTP, HTTPS, RTMP, or RTMPS"
            );
          }

          const isHLS = streamUrlInput.includes(".m3u8");
          const isDASH = streamUrlInput.includes(".mpd");
          const isRTMP = streamUrlInput.startsWith("rtmp");

          if (isHLS) {
            setValidationSuccess("Valid HLS stream URL detected");
          } else if (isDASH) {
            setValidationSuccess("Valid DASH stream URL detected");
          } else if (isRTMP) {
            setValidationSuccess("Valid RTMP stream URL detected");
          } else {
            setValidationSuccess(
              "Stream URL validated (format not auto-detected)"
            );
          }
          break;
        }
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
  }, [streamUrlInput, selectedStreamType, titleInput, onChange]);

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
    <div className={cn("bg-slate-900 rounded-lg p-6", className)}>
      <div className="flex items-center mb-6">
        <Monitor className="w-6 h-6 text-untele mr-3" />
        <h3 className="text-lg font-black text-white">
          Primary Video Configuration
        </h3>
      </div>

      <div className="space-y-6">
        {/* Stream Type Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-3">
            Stream Intake Type
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {STREAM_TYPE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = selectedStreamType === option.type;
              const isDisabled = false; // All options are enabled

              return (
                <button
                  key={option.type}
                  onClick={() =>
                    !isDisabled && setSelectedStreamType(option.type)
                  }
                  disabled={!isEditing || isDisabled}
                  className={cn(
                    "p-3 rounded-lg border text-left transition-colors",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    isSelected
                      ? "bg-untele border-untele/40 text-white"
                      : "bg-slate-800 border-slate-700 text-slate-300 hover:border-untele/40",
                    isDisabled && "opacity-40"
                  )}
                >
                  <div className="flex items-start space-x-3">
                    <Icon
                      className={cn(
                        "w-5 h-5 mt-0.5",
                        isSelected ? "text-white" : "text-untele"
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium">{option.label}</h4>
                        {/* All options are enabled */}
                      </div>
                      <p className="text-xs opacity-80 mt-1">
                        {option.description}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {option.supportedFormats.slice(0, 3).map((format) => (
                          <span
                            key={format}
                            className="text-xs bg-slate-700 px-1.5 py-0.5 rounded"
                          >
                            {format}
                          </span>
                        ))}
                        {option.supportedFormats.length > 3 && (
                          <span className="text-xs text-slate-400">
                            +{option.supportedFormats.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stream URL */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Stream URL *
          </label>
          <div className="flex space-x-2">
            <div className="flex-1">
              <input
                type="url"
                value={streamUrlInput}
                onChange={(e) => handleStreamUrlChange(e.target.value)}
                disabled={!isEditing}
                placeholder={
                  STREAM_TYPE_OPTIONS.find(
                    (opt) => opt.type === selectedStreamType
                  )?.placeholder ?? "Enter stream URL"
                }
                className={cn(
                  "w-full px-3 py-2 bg-slate-800 border rounded-lg text-white placeholder-gray-400",
                  "focus:outline-none focus:ring-2 focus:ring-untele/40 focus:border-transparent",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  validationError
                    ? "border-red-500"
                    : validationSuccess
                      ? "border-green-500"
                      : "border-slate-700"
                )}
              />
              {validationError && (
                <p className="mt-1 text-sm text-red-400 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  {validationError}
                </p>
              )}
              {validationSuccess && !validationError && (
                <p className="mt-1 text-sm text-green-400 flex items-center">
                  <Check className="w-4 h-4 mr-1" />
                  {validationSuccess}
                </p>
              )}
            </div>

            {isEditing && (
              <button
                onClick={handleTestStream}
                disabled={isValidating || !streamUrlInput.trim()}
                className="px-4 py-2 bg-untele text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isValidating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <ExternalLink className="w-4 h-4" />
                )}
                <span>Validate</span>
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {
              STREAM_TYPE_OPTIONS.find((opt) => opt.type === selectedStreamType)
                ?.description
            }
          </p>
        </div>

        {/* Detected Metadata */}
        {detectedMetadata && (
          <div className="bg-slate-800 rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center">
              <Settings className="w-4 h-4 mr-2" />
              Detected Stream Information
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-400">Platform:</span>
                <div className="flex items-center space-x-2 mt-1">
                  {detectedMetadata.platform === "youtube" && (
                    <FaYoutube className="w-4 h-4 text-red-500" />
                  )}
                  {detectedMetadata.platform === "twitch" && (
                    <FaTwitch className="w-4 h-4 text-purple-500" />
                  )}
                  {detectedMetadata.platform === "facebook" && (
                    <FaFacebook className="w-4 h-4 text-blue-500" />
                  )}
                  {detectedMetadata.platform === "tiktok" && (
                    <Music className="w-4 h-4 text-pink-500" />
                  )}
                  <span className="text-white capitalize">
                    {detectedMetadata.platform}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-slate-400">Type:</span>
                <p className="text-white mt-1">
                  {detectedMetadata.isLive ? "Live Stream" : "Video"}
                </p>
              </div>
              {detectedMetadata.title && (
                <div className="col-span-2">
                  <span className="text-slate-400">Title:</span>
                  <p className="text-white mt-1">{detectedMetadata.title}</p>
                </div>
              )}
              {detectedMetadata.channelName && (
                <div>
                  <span className="text-slate-400">Channel:</span>
                  <p className="text-white mt-1">
                    {detectedMetadata.channelName}
                  </p>
                </div>
              )}
              {detectedMetadata.embedUrl && (
                <div>
                  <span className="text-slate-400">Embed URL:</span>
                  <p className="text-white mt-1 text-xs font-mono truncate">
                    {detectedMetadata.embedUrl}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stream Title */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Stream Title
          </label>
          <input
            type="text"
            value={titleInput}
            onChange={(e) => handleTitleChange(e.target.value)}
            disabled={!isEditing}
            placeholder="Enter stream title"
            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-untele/40 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* Playback Settings */}
        <div>
          <h4 className="text-sm font-medium text-slate-300 mb-3">
            Playback Settings
          </h4>
          <div className="space-y-3">
            {/* Autoplay */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Play className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-300">Autoplay</span>
              </div>
              <button
                onClick={() => onChange({ autoplay: !config.autoplay })}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.autoplay ? "bg-untele" : "bg-slate-700"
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
                <Settings className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-300">Show Controls</span>
              </div>
              <button
                onClick={() => onChange({ controls: !config.controls })}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.controls ? "bg-untele" : "bg-slate-700"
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
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-slate-400" />
                )}
                <span className="text-sm text-slate-300">Start Muted</span>
              </div>
              <button
                onClick={() => onChange({ muted: !config.muted })}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.muted ? "bg-untele" : "bg-slate-700"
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
            <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center">
              <Video className="w-4 h-4 mr-2" />
              Stream Preview
            </h4>
            <div className="aspect-video bg-slate-950 rounded-lg border border-slate-700 flex items-center justify-center">
              <div className="text-center text-slate-400">
                {selectedStreamType === "social-stream" && detectedMetadata ? (
                  <div>
                    {detectedMetadata.platform === "youtube" && (
                      <FaYoutube className="w-12 h-12 mx-auto mb-2 text-red-500" />
                    )}
                    {detectedMetadata.platform === "twitch" && (
                      <FaTwitch className="w-12 h-12 mx-auto mb-2 text-purple-500" />
                    )}
                    {detectedMetadata.platform === "facebook" && (
                      <FaFacebook className="w-12 h-12 mx-auto mb-2 text-blue-500" />
                    )}
                    {detectedMetadata.platform === "tiktok" && (
                      <Music className="w-12 h-12 mx-auto mb-2 text-pink-500" />
                    )}
                    <p className="text-sm text-white">
                      {detectedMetadata.platform.charAt(0).toUpperCase() +
                        detectedMetadata.platform.slice(1)}{" "}
                      {detectedMetadata.isLive ? "Live Stream" : "Video"}
                    </p>
                    <p className="text-xs opacity-70 mt-1">
                      {detectedMetadata.title ??
                        "Social media content detected"}
                    </p>
                  </div>
                ) : selectedStreamType === "file-url" ? (
                  <div>
                    <FileVideo className="w-12 h-12 mx-auto mb-2 text-green-500" />
                    <p className="text-sm text-white">Direct Video File</p>
                    <p className="text-xs opacity-70 mt-1">
                      File URL player will handle this content
                    </p>
                  </div>
                ) : selectedStreamType === "stream-wall" ? (
                  <div>
                    <Grid3X3 className="w-12 h-12 mx-auto mb-2 text-yellow-500" />
                    <p className="text-sm text-white">Stream Wall Composite</p>
                    <p className="text-xs opacity-70 mt-1">
                      Server-side composition (coming soon)
                    </p>
                  </div>
                ) : (
                  <div>
                    <Monitor className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-sm">HLS/DASH Stream Preview</p>
                    <p className="text-xs opacity-70 mt-1">
                      Traditional streaming protocol detected
                    </p>
                  </div>
                )}
                <div className="mt-3 p-2 bg-slate-900 rounded text-xs font-mono">
                  {config.streamUrl.length > 60
                    ? `${config.streamUrl.substring(0, 60)}...`
                    : config.streamUrl}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        {isEditing && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-700">
            <button
              onClick={resetToDefaults}
              className="flex items-center space-x-2 px-4 py-2 text-slate-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </button>

            <div className="flex items-center space-x-2 text-sm text-slate-400">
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
