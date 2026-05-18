"use client";

import { useState, useEffect, useCallback } from "react";
import { Stream, StreamQuality } from "@/types";
import VideoPlayer from "./VideoPlayer";
import { EmbedPlayer } from "./EmbedPlayer";
import FileUrlPlayer from "./FileUrlPlayer";
import { VideoErrorDisplay } from "./VideoErrorDisplay";
import { StreamAnalytics, checkStreamHealth } from "@/lib/stream-utils";
import { videoErrorHandler, VideoError } from "@/lib/video-error-handler";
import { cn } from "@/lib/utils";
import { AlertTriangle, Wifi, WifiOff } from "lucide-react";

interface StreamPlayerProps {
  stream: Stream;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  showHealthIndicator?: boolean;
  onStreamStart?: (streamId: string) => void;
  onStreamEnd?: (streamId: string) => void;
  onError?: (streamId: string, error: string) => void;
  onQualityChange?: (streamId: string, quality: StreamQuality) => void;
}

export const StreamPlayer = ({
  stream,
  className,
  autoplay = true,
  muted = true,
  controls = true,
  showHealthIndicator = true,
  onStreamStart,
  onStreamEnd,
  onError,
  onQualityChange,
}: StreamPlayerProps) => {
  const [isHealthy, setIsHealthy] = useState(true);
  const [latency, setLatency] = useState<number | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [analytics] = useState(() => new StreamAnalytics());
  const [videoError, setVideoError] = useState<VideoError | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  // const [fallbackAttempted, setFallbackAttempted] = useState(false);

  // Health check effect
  useEffect(() => {
    if (!showHealthIndicator) {
      return;
    }

    // Skip health checks for external streams to avoid CORS errors
    const isExternalStream = (() => {
      try {
        const url = new URL(stream.url);
        return url.hostname !== window.location.hostname;
      } catch {
        return true; // If URL parsing fails, assume external
      }
    })();

    if (isExternalStream) {
      // For external streams, assume healthy and skip health checks
      setIsHealthy(true);
      setLatency(null);
      setHealthError(null);
      return;
    }

    const checkHealth = async () => {
      try {
        const health = await checkStreamHealth(stream);
        setIsHealthy(health.isHealthy);
        setLatency(health.latency ?? null);
        setHealthError(health.error ?? null);

        if (!health.isHealthy && health.error) {
          analytics.trackError(stream.id, health.error);
        }
      } catch {
        setIsHealthy(false);
        setHealthError("Health check failed");
      }
    };

    // Initial health check
    checkHealth();

    // Periodic health checks for live streams
    let interval: NodeJS.Timeout | null = null;
    if (stream.status === "live") {
      interval = setInterval(checkHealth, 30000); // Check every 30 seconds
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [stream, showHealthIndicator, analytics]);

  const handlePlay = useCallback(() => {
    analytics.trackStreamStart(stream.id, {
      type: stream.type,
      title: stream.title,
      url: stream.url,
    });
    onStreamStart?.(stream.id);
  }, [stream, analytics, onStreamStart]);

  const handlePause = useCallback(() => {
    onStreamEnd?.(stream.id);
  }, [stream.id, onStreamEnd]);

  const handleError = useCallback(
    (error: string | unknown) => {
      const errorString = typeof error === "string" ? error : String(error);
      analytics.trackError(stream.id, errorString);

      // Process error through enhanced error handler
      const videoErr = videoErrorHandler.processError(stream.id, error, {
        streamType: stream.type,
        url: stream.url,
        playerType:
          stream.type === "hls" || stream.type === "dash"
            ? stream.type
            : stream.type === "file-url"
              ? "file"
              : "embed",
      });

      setVideoError(videoErr);
      onError?.(stream.id, errorString);
    },
    [stream.id, stream.type, stream.url, analytics, onError]
  );

  const handleRetry = useCallback(() => {
    if (retryCount >= 3) {
      return;
    }

    setRetryCount((prev) => prev + 1);
    setVideoError(null);
    videoErrorHandler.clearErrorHistory(stream.id);

    // Force component re-render by updating a key or triggering reload
    window.location.reload();
  }, [retryCount, stream.id]);

  // Fallback handling is integrated into the error display component
  // const handleFallback = useCallback(() => {
  //   if (fallbackAttempted || !videoError) {
  //     return;
  //   }

  //   const fallback = videoErrorHandler.getSuggestedFallback(stream, videoError);
  //   if (fallback) {
  //     setFallbackAttempted(true);

  //     if (fallback.action === "open_external" && fallback.url) {
  //       window.open(fallback.url, "_blank", "noopener,noreferrer");
  //     } else if (fallback.action === "try_native" && fallback.streamType) {
  //       // This would require updating the stream type, which might need parent component handling
  //       console.log("Suggested fallback:", fallback);
  //     }
  //   }
  // }, [fallbackAttempted, videoError, stream]);

  const handleQualityChange = useCallback(
    (quality: StreamQuality) => {
      analytics.trackQualityChange(stream.id, "auto", quality.resolution);
      onQualityChange?.(stream.id, quality);
    },
    [stream.id, analytics, onQualityChange]
  );

  const renderPlayer = () => {
    switch (stream.type) {
      case "hls":
      case "dash":
        return (
          <VideoPlayer
            stream={stream}
            autoplay={autoplay}
            muted={muted}
            controls={controls}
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
            autoplay={autoplay}
            muted={muted}
            controls={controls}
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
            autoplay={autoplay}
            muted={muted}
            onLoad={handlePlay}
            onError={handleError}
            className="w-full h-full"
          />
        );

      case "stream-wall":
        return (
          <div className="w-full h-full flex items-center justify-center bg-slate-950 text-white">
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
              <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
              <p>Unsupported stream type: {stream.type}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={cn("relative group", className)}>
      {/* Main player */}
      <div className="aspect-video bg-black rounded-lg overflow-hidden">
        {videoError ? (
          <VideoErrorDisplay
            error={videoError}
            stream={stream}
            onRetry={handleRetry}
            onDismiss={() => setVideoError(null)}
            className="w-full h-full"
          />
        ) : (
          renderPlayer()
        )}
      </div>

      {/* Health indicator */}
      {showHealthIndicator && (
        <div className="absolute top-2 left-2 flex items-center space-x-2">
          <div
            className={cn(
              "flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium",
              isHealthy
                ? "bg-green-600/80 text-white"
                : "bg-red-600/80 text-white"
            )}
          >
            {isHealthy ? (
              <Wifi className="w-3 h-3" />
            ) : (
              <WifiOff className="w-3 h-3" />
            )}
            <span>{isHealthy ? "Connected" : "Disconnected"}</span>
          </div>

          {latency !== null && isHealthy && (
            <div className="bg-black/60 text-white px-2 py-1 rounded text-xs">
              {latency}ms
            </div>
          )}
        </div>
      )}

      {/* Error overlay */}
      {healthError && !isHealthy && (
        <div className="absolute bottom-4 left-4 right-4 bg-red-600/90 text-white p-3 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium">Stream Error</p>
              <p className="text-xs opacity-90">{healthError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Stream metadata overlay */}
      <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-black/70 text-white p-2 rounded-lg text-xs space-y-1">
          <div>Type: {stream.type.toUpperCase()}</div>
          <div>Status: {stream.status.toUpperCase()}</div>
          {stream.viewerCount !== undefined && (
            <div>Viewers: {stream.viewerCount.toLocaleString()}</div>
          )}
          {stream.metadata?.category && (
            <div>Category: {stream.metadata.category}</div>
          )}
        </div>
      </div>
    </div>
  );
};

// Specialized components for different use cases
export const LiveStreamPlayer = (
  props: Omit<StreamPlayerProps, "stream"> & { stream: Stream }
) => {
  return <StreamPlayer {...props} autoplay={true} showHealthIndicator={true} />;
};

export const VODPlayer = (
  props: Omit<StreamPlayerProps, "stream"> & { stream: Stream }
) => {
  return (
    <StreamPlayer {...props} autoplay={false} showHealthIndicator={false} />
  );
};

export const PreviewPlayer = (
  props: Omit<StreamPlayerProps, "stream"> & { stream: Stream }
) => {
  return (
    <StreamPlayer
      {...props}
      autoplay={false}
      muted={true}
      controls={false}
      showHealthIndicator={false}
    />
  );
};
