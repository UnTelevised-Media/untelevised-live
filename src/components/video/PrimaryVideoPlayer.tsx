"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { PrimaryVideoConfig, Stream, StreamQuality } from "@/types";
import VideoPlayer from "./VideoPlayer";
import { EmbedPlayer } from "./EmbedPlayer";
import { OfflineFallback, useOfflineFallback } from "./OfflineFallback";
import { StreamAnalytics, checkStreamHealth } from "@/lib/stream-utils";
import { cn } from "@/lib/utils";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Settings,
  AlertTriangle,
  Wifi,
  WifiOff,
  Loader2,
} from "lucide-react";

interface PrimaryVideoPlayerProps {
  config: PrimaryVideoConfig;
  className?: string;
  onConfigChange?: (config: Partial<PrimaryVideoConfig>) => void;
  onError?: (error: string) => void;
  onStreamStart?: () => void;
  onStreamEnd?: () => void;
  showControls?: boolean;
  showHealthIndicator?: boolean;
}

const PrimaryVideoPlayer = ({
  config,
  className,
  onConfigChange,
  onError,
  onStreamStart,
  onStreamEnd,
  showControls = true,
  showHealthIndicator = true,
}: PrimaryVideoPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(config.muted);
  const [volume, setVolume] = useState(0.8);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isHealthy, setIsHealthy] = useState(true);
  const [latency, setLatency] = useState<number | null>(null);
  const [currentQuality, setCurrentQuality] = useState<StreamQuality | null>(
    null
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const [analytics] = useState(() => new StreamAnalytics());

  // Offline fallback management
  const { isOffline, retry } = useOfflineFallback(config.streamUrl);

  // Create a stream object from the config for compatibility with existing components
  const stream: Stream = useMemo(
    () => ({
      id: "primary-video",
      title: config.title ?? "Live Stream",
      url: config.streamUrl,
      type: detectStreamType(config.streamUrl),
      status: isHealthy ? "live" : "error",
      metadata: {
        streamerName: "UnTelevised Live",
        quality: currentQuality ?? undefined,
      },
    }),
    [config.title, config.streamUrl, isHealthy, currentQuality]
  );

  // Detect stream type from URL
  function detectStreamType(url: string): Stream["type"] {
    if (url.includes(".m3u8")) {
      return "hls";
    }
    if (url.includes(".mpd")) {
      return "dash";
    }
    if (url.includes("twitch.tv")) {
      return "twitch";
    }
    if (url.includes("youtube.com") ?? url.includes("youtu.be")) {
      return "youtube";
    }
    if (url.includes("facebook.com")) {
      return "facebook";
    }
    if (url.includes("tiktok.com")) {
      return "tiktok";
    }
    if (url.includes("rumble.com")) {
      return "rumble";
    }
    if (url.includes("instagram.com")) {
      return "instagram";
    }
    if (url.includes("twitter.com") ?? url.includes("x.com")) {
      return "twitter";
    }
    if (url.includes("threads.net")) {
      return "threads";
    }
    return "custom";
  }

  // Health monitoring
  useEffect(() => {
    if (!config.streamUrl) {
      return;
    }

    const checkHealth = async () => {
      try {
        const health = await checkStreamHealth(stream);
        setIsHealthy(health.isHealthy);
        setLatency(health.latency ?? null);

        if (!health.isHealthy && health.error) {
          setError(health.error);
          onError?.(health.error);
        }
      } catch {
        setIsHealthy(false);
        setError("Failed to check stream health");
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [config.streamUrl, onError, stream]);

  // Event handlers
  const handlePlay = useCallback(() => {
    setIsPlaying(true);
    setIsLoading(false);
    setError(null);
    analytics.recordEvent("play", { streamId: stream.id });
    onStreamStart?.();
  }, [analytics, stream.id, onStreamStart]);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
    analytics.recordEvent("pause", { streamId: stream.id });
  }, [analytics, stream.id]);

  const handleError = useCallback(
    (errorMessage: string) => {
      setError(errorMessage);
      setIsLoading(false);
      setIsPlaying(false);
      analytics.recordEvent("error", {
        streamId: stream.id,
        error: errorMessage,
      });
      onError?.(errorMessage);
      onStreamEnd?.();
    },
    [analytics, stream.id, onError, onStreamEnd]
  );

  const handleQualityChange = useCallback(
    (quality: StreamQuality) => {
      setCurrentQuality(quality);
      analytics.recordEvent("quality_change", {
        streamId: stream.id,
        quality: quality.resolution,
      });
    },
    [analytics, stream.id]
  );

  const handleVolumeChange = useCallback(
    (newVolume: number) => {
      setVolume(newVolume);
      setIsMuted(newVolume === 0);

      const updatedConfig = { ...config, muted: newVolume === 0 };
      onConfigChange?.(updatedConfig);
    },
    [config, onConfigChange]
  );

  const handleMuteToggle = useCallback(() => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);

    const updatedConfig = { ...config, muted: newMuted };
    onConfigChange?.(updatedConfig);
  }, [isMuted, config, onConfigChange]);

  const handleFullscreenToggle = useCallback(() => {
    if (!containerRef.current) {
      return;
    }

    if (!isFullscreen) {
      containerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, [isFullscreen]);

  // Fullscreen event listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const renderPlayer = () => {
    if (!config.streamUrl) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-dark-800 text-gray-400">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Stream Configured</h3>
            <p>Please configure a stream URL in the admin dashboard</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-dark-800 text-gray-400">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <h3 className="text-xl font-semibold mb-2 text-red-400">
              Stream Error
            </h3>
            <p className="mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    switch (stream.type) {
      case "hls":
      case "dash":
        return (
          <VideoPlayer
            stream={stream}
            autoplay={config.autoplay}
            muted={isMuted}
            controls={false} // We'll use custom controls
            onPlay={handlePlay}
            onPause={handlePause}
            onError={handleError}
            onQualityChange={handleQualityChange}
            className="w-full h-full"
          />
        );

      case "twitch":
      case "youtube":
      case "facebook":
      case "tiktok":
      case "rumble":
      case "instagram":
      case "twitter":
      case "threads":
      case "embed":
        return (
          <EmbedPlayer
            stream={stream}
            autoplay={config.autoplay}
            muted={isMuted}
            onLoad={handlePlay}
            onError={handleError}
            className="w-full h-full"
          />
        );

      default:
        return (
          <div className="w-full h-full flex items-center justify-center bg-dark-800 text-gray-400">
            <div className="text-center">
              <AlertTriangle className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">
                Unsupported Stream Type
              </h3>
              <p>Stream type: {stream.type}</p>
            </div>
          </div>
        );
    }
  };

  // Show offline fallback when no stream URL is provided or stream is offline
  if (isOffline || !config.streamUrl || config.streamUrl.trim() === "") {
    return (
      <div className={cn("relative w-full h-full", className)}>
        <OfflineFallback
          className="w-full h-full"
          showControls={showControls}
          autoplay={config.autoplay}
          muted={config.muted}
          onRetry={() => {
            retry();
            onConfigChange?.({ streamUrl: config.streamUrl });
          }}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative group bg-black rounded-lg overflow-hidden",
        "aspect-video w-full",
        isFullscreen && "fixed inset-0 z-50 rounded-none",
        className
      )}
    >
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-dark-900/80 z-10">
          <div className="text-center text-white">
            <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin" />
            <p>Loading stream...</p>
          </div>
        </div>
      )}

      {/* Main player */}
      <div className="w-full h-full">{renderPlayer()}</div>

      {/* Health indicator */}
      {showHealthIndicator && (
        <div className="absolute top-4 left-4 flex items-center space-x-2 z-20">
          <div
            className={cn(
              "flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm",
              isHealthy
                ? "bg-green-600/80 text-white"
                : "bg-red-600/80 text-white"
            )}
          >
            {isHealthy ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
            <span>{isHealthy ? "Live" : "Offline"}</span>
          </div>

          {latency !== null && isHealthy && (
            <div className="bg-black/60 text-white px-3 py-1 rounded-full text-sm backdrop-blur-sm">
              {latency}ms
            </div>
          )}
        </div>
      )}

      {/* Stream info overlay */}
      <div className="absolute top-4 right-4 z-20">
        <div className="bg-black/60 text-white px-3 py-2 rounded-lg backdrop-blur-sm">
          <h3 className="font-semibold text-sm">{stream.title}</h3>
          {currentQuality && (
            <p className="text-xs text-gray-300">
              {currentQuality.resolution} •{" "}
              {Math.round(currentQuality.bitrate / 1000)}k
            </p>
          )}
        </div>
      </div>

      {/* Custom controls */}
      {showControls && config.controls && (
        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent",
            "p-4 transition-opacity duration-300",
            "opacity-0 group-hover:opacity-100"
          )}
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-4">
              <button
                onClick={isPlaying ? handlePause : handlePlay}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6" />
                )}
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleMuteToggle}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={(e) =>
                    handleVolumeChange(parseFloat(e.target.value))
                  }
                  className="w-20 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button className="p-2 hover:bg-white/20 rounded-full transition-colors">
                <Settings className="w-5 h-5" />
              </button>

              <button
                onClick={handleFullscreenToggle}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <Maximize className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrimaryVideoPlayer;
