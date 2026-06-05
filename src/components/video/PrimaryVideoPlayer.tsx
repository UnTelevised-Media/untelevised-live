"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { PrimaryVideoConfig, Stream, StreamQuality } from "@/types";
import VideoPlayer from "./VideoPlayer";
import { EmbedPlayer } from "./EmbedPlayer";
import FileUrlPlayer from "./FileUrlPlayer";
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
  X,
  Tv2,
  CalendarClock,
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
  // Music video mode controls
  autoPlayBySchedule?: boolean;
  onAutoPlayToggle?: (value: boolean) => void;
  manualMvActive?: boolean;
  onMvModeToggle?: () => void;
}

const PrimaryVideoPlayer = ({
  config,
  className,
  onConfigChange,
  onError,
  onStreamStart,
  onStreamEnd,
  showControls = true,
  showHealthIndicator: _showHealthIndicator = true,
  autoPlayBySchedule = false,
  onAutoPlayToggle,
  manualMvActive = false,
  onMvModeToggle,
}: PrimaryVideoPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(config.muted);
  const [volume, setVolume] = useState(0.8);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Removed isLoading state - placeholder video serves as loading screen
  const [error, setError] = useState<string | null>(null);
  const [isHealthy, setIsHealthy] = useState(true);
  const [, setLatency] = useState<number | null>(null);
  const [currentQuality, setCurrentQuality] = useState<StreamQuality | null>(
    null
  );
  const [showSettings, setShowSettings] = useState(false);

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

  // Our postMessage controls only work for YouTube; other social embeds need their native controls
  const isYouTube =
    config.streamUrl.includes("youtube.com") ||
    config.streamUrl.includes("youtu.be");

  // Detect stream type from URL
  function detectStreamType(url: string): Stream["type"] {
    if (url.includes(".m3u8")) {
      return "hls";
    }
    if (url.includes(".mpd")) {
      return "dash";
    }

    // Check for direct video file URLs
    const videoExtensions = [
      ".mp4",
      ".webm",
      ".avi",
      ".mov",
      ".mkv",
      ".m4v",
      ".flv",
    ];
    if (videoExtensions.some((ext) => url.toLowerCase().includes(ext))) {
      return "file-url";
    }

    // Social media platforms
    if (url.includes("twitch.tv")) {
      return "social-stream";
    }
    if (url.includes("youtube.com") || url.includes("youtu.be")) {
      return "social-stream";
    }
    if (url.includes("facebook.com")) {
      return "social-stream";
    }
    if (url.includes("tiktok.com")) {
      return "social-stream";
    }
    if (url.includes("rumble.com")) {
      return "rumble";
    }
    if (url.includes("instagram.com")) {
      return "instagram";
    }
    if (url.includes("twitter.com") || url.includes("x.com")) {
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

    // Skip health checks for external streams to avoid CORS errors
    const isExternalStream = (() => {
      try {
        const url = new URL(config.streamUrl);
        return url.hostname !== window.location.hostname;
      } catch {
        return true; // If URL parsing fails, assume external
      }
    })();

    if (isExternalStream) {
      // For external streams, assume healthy and skip health checks
      setIsHealthy(true);
      setLatency(null);
      setError(null);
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

  const handleSettingsToggle = useCallback(() => {
    setShowSettings(!showSettings);
  }, [showSettings]);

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
        <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4" />
            <h3 className="text-xl font-black mb-2">No Stream Configured</h3>
            <p>Please configure a stream URL in the admin dashboard</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <h3 className="text-xl font-black mb-2 text-red-400">
              Stream Error
            </h3>
            <p className="mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-untele hover:bg-red-700 text-white rounded-lg transition-colors"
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

      case "file-url":
        return (
          <FileUrlPlayer
            stream={stream}
            autoplay={config.autoplay}
            muted={isMuted}
            volume={isMuted ? 0 : volume}
            controls={false} // We'll use custom controls
            onPlay={handlePlay}
            onPause={handlePause}
            onError={handleError}
            onQualityChange={handleQualityChange}
            className="w-full h-full"
          />
        );

      case "social-stream":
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
            volume={volume}
            onLoad={handlePlay}
            onError={handleError}
            className="w-full h-full"
          />
        );

      case "stream-wall":
        return (
          <div className="w-full h-full flex items-center justify-center bg-slate-900 text-white">
            <div className="text-center">
              <div className="text-6xl mb-4">??</div>
              <div className="text-xl font-medium mb-2">Stream Wall</div>
              <div className="text-slate-400">Coming Soon</div>
              <div className="text-sm text-slate-500 mt-2">
                Server-side composite video with overlay metadata
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400">
            <div className="text-center">
              <AlertTriangle className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-black mb-2">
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
    <div className={cn("flex flex-col w-full", className)}>
    <div
      ref={containerRef}
      className={cn(
        "relative group bg-black rounded-lg overflow-hidden",
        "aspect-video w-full",
        isFullscreen && "fixed inset-0 z-50 rounded-none",
      )}
    >
      {/* No loading overlay - placeholder video serves as loading screen */}

      {/* Main player */}
      <div className="w-full h-full">{renderPlayer()}</div>

      {/* Custom controls  only for YouTube (postMessage) and non-social streams.
          Twitch/Facebook/Rumble etc. need their native controls accessible. */}
      {showControls && config.controls && (stream.type !== "social-stream" || isYouTube) && (
        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent z-10",
            "p-4 transition-opacity duration-300",
            "opacity-0 group-hover:opacity-100"
          )}
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-4">
              {stream.type !== "social-stream" && (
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
              )}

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
              <button
                onClick={handleSettingsToggle}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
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

      {/* Settings Panel  same gate as custom controls */}
      {showSettings && (stream.type !== "social-stream" || isYouTube) && (
        <div className="absolute top-4 right-4 z-40 bg-black/90 text-white p-4 rounded-lg backdrop-blur-sm w-64">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Video Settings</h3>
            <button
              onClick={handleSettingsToggle}
              className="p-1 hover:bg-white/20 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Volume */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm">Volume</span>
                <span className="text-xs text-slate-400">{isMuted ? "Muted" : `${Math.round(volume * 100)}%`}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleMuteToggle}
                  className="p-1 hover:bg-white/20 rounded transition-colors shrink-0"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="flex-1 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            {/* Non-live stream controls */}
            {stream.type !== "social-stream" && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Autoplay</span>
                  <button
                    onClick={() => onConfigChange?.({ autoplay: !config.autoplay })}
                    className={cn(
                      "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                      config.autoplay ? "bg-untele" : "bg-slate-800"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-3 w-3 transform rounded-full bg-white transition-transform",
                        config.autoplay ? "translate-x-5" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Show Controls</span>
                  <button
                    onClick={() => onConfigChange?.({ controls: !config.controls })}
                    className={cn(
                      "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                      config.controls ? "bg-untele" : "bg-slate-800"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-3 w-3 transform rounded-full bg-white transition-transform",
                        config.controls ? "translate-x-5" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>

                {currentQuality && (
                  <div className="pt-2 border-t border-slate-700">
                    <div className="text-xs text-slate-400 mb-1">Stream Quality</div>
                    <div className="text-sm">
                      {currentQuality.resolution} {" "}
                      {Math.round(currentQuality.bitrate / 1000)}k {" "}
                      {currentQuality.fps}fps
                    </div>
                  </div>
                )}

                {/* Music video controls */}
                {(onAutoPlayToggle || onMvModeToggle) && (
                  <div className='pt-2 border-t border-slate-700 space-y-3'>
                    <div className='text-xs text-slate-400 font-semibold uppercase tracking-wider'>
                      RM.tv
                    </div>
                    {onAutoPlayToggle && (
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center gap-1.5'>
                          <CalendarClock className='w-3.5 h-3.5 text-slate-400' />
                          <span className='text-sm'>Auto Play by Schedule</span>
                        </div>
                        <button
                          onClick={() => onAutoPlayToggle(!autoPlayBySchedule)}
                          className={cn(
                            'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
                            autoPlayBySchedule ? 'bg-orange-500' : 'bg-slate-800'
                          )}
                        >
                          <span
                            className={cn(
                              'inline-block h-3 w-3 transform rounded-full bg-white transition-transform',
                              autoPlayBySchedule ? 'translate-x-5' : 'translate-x-1'
                            )}
                          />
                        </button>
                      </div>
                    )}
                    {onMvModeToggle && (
                      <button
                        onClick={onMvModeToggle}
                        className={cn(
                          'w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                          manualMvActive
                            ? 'bg-orange-500 hover:bg-orange-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        )}
                      >
                        <Tv2 className='w-4 h-4' />
                        {manualMvActive ? 'Stop Music Videos' : 'Play Music Videos'}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
    </div>
  );
};

export default PrimaryVideoPlayer;
