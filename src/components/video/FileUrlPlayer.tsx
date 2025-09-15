"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SkipBack,
  SkipForward,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Stream, StreamQuality } from "@/types";

interface FileUrlPlayerProps {
  stream: Stream;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onError?: (error: string) => void;
  onQualityChange?: (quality: StreamQuality) => void;
}

const FileUrlPlayer = ({
  stream,
  className,
  autoplay = true,
  muted = true,
  controls = true,
  onPlay,
  onPause,
  onError,
  onQualityChange,
}: FileUrlPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(0.7);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userInteracted, setUserInteracted] = useState(false);
  const [autoplayFailed, setAutoplayFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [corsError, setCorsError] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  // Auto-hide controls after 3 seconds of inactivity
  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    const timer = setTimeout(() => setShowControls(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  // Handle play/pause toggle
  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    try {
      if (isPlaying) {
        await video.pause();
      } else {
        setUserInteracted(true);
        await video.play();
      }
    } catch (error) {
      console.error("Failed to toggle playback:", error);
      setError("Failed to control video playback");
    }
  }, [isPlaying]);

  // Handle volume changes
  const handleVolumeChange = useCallback((newVolume: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    setVolume(newVolume);
    video.volume = newVolume;
    setIsMuted(newVolume === 0);
  }, []);

  // Handle mute toggle
  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const newMuted = !isMuted;
    setIsMuted(newMuted);
    video.muted = newMuted;
  }, [isMuted]);

  // Handle seek
  const handleSeek = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    video.currentTime = time;
    setCurrentTime(time);
  }, []);

  // Skip forward/backward
  const skipTime = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      if (!video) {
        return;
      }

      const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
      handleSeek(newTime);
    },
    [currentTime, duration, handleSeek]
  );

  // Handle fullscreen toggle
  const toggleFullscreen = useCallback(async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    try {
      if (!isFullscreen) {
        if (video.requestFullscreen) {
          await video.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (error) {
      console.error("Failed to toggle fullscreen:", error);
    }
  }, [isFullscreen]);

  // Format time for display
  const formatTime = useCallback((time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }, []);

  // Validate video URL and check for CORS issues
  const validateVideoUrl = useCallback(
    async (
      url: string
    ): Promise<{
      isValid: boolean;
      supportsCors: boolean;
      error?: string;
    }> => {
      try {
        // Basic URL validation
        const urlObj = new URL(url);

        // Check if it's a supported video format
        const supportedExtensions = [
          ".mp4",
          ".webm",
          ".avi",
          ".mov",
          ".mkv",
          ".m4v",
          ".flv",
          ".ogg",
        ];
        const hasVideoExtension = supportedExtensions.some((ext) =>
          urlObj.pathname.toLowerCase().includes(ext)
        );

        if (!hasVideoExtension) {
          return {
            isValid: false,
            supportsCors: false,
            error: "URL does not appear to be a video file",
          };
        }

        // Check CORS support with a HEAD request
        try {
          const response = await fetch(url, {
            method: "HEAD",
            mode: "cors",
            cache: "no-cache",
          });

          return {
            isValid: response.ok,
            supportsCors: true,
            error: response.ok
              ? undefined
              : `HTTP ${response.status}: ${response.statusText}`,
          };
        } catch (corsError) {
          // CORS error or network error
          const errorMessage =
            corsError instanceof Error ? corsError.message : "Unknown error";

          if (
            errorMessage.includes("CORS") ||
            errorMessage.includes("Failed to fetch")
          ) {
            return {
              isValid: true, // Assume valid, let video element handle it
              supportsCors: false,
              error: "CORS restrictions detected",
            };
          }

          return {
            isValid: false,
            supportsCors: false,
            error: errorMessage,
          };
        }
      } catch (error) {
        return {
          isValid: false,
          supportsCors: false,
          error: error instanceof Error ? error.message : "Invalid URL",
        };
      }
    },
    []
  );

  // Retry mechanism for failed video loads
  const handleRetry = useCallback(async () => {
    if (retryCount >= 3) {
      setError("Maximum retry attempts reached. Please check the video URL.");
      return;
    }

    setRetryCount((prev) => prev + 1);
    setError(null);
    setIsLoading(true);
    setCorsError(false);
    setNetworkError(false);

    // Validate URL before retrying
    const validation = await validateVideoUrl(stream.url);
    if (!validation.isValid && validation.error) {
      setError(`URL validation failed: ${validation.error}`);
      setIsLoading(false);
      return;
    }

    if (!validation.supportsCors) {
      setCorsError(true);
    }

    // Force video reload
    const video = videoRef.current;
    if (video) {
      video.load(); // Reload the video
    }
  }, [retryCount, stream.url, validateVideoUrl]);

  // Attempt autoplay
  const attemptAutoplay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !autoplay) {
      return;
    }

    try {
      await video.play();
      setAutoplayFailed(false);
    } catch (error) {
      console.warn("Autoplay failed:", error);
      setAutoplayFailed(true);
    }
  }, [autoplay]);

  // Initialize video player
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setRetryCount(0);
    setCorsError(false);
    setNetworkError(false);

    // Validate URL before setting source
    validateVideoUrl(stream.url)
      .then((validation) => {
        if (
          !validation.isValid &&
          validation.error &&
          !validation.error.includes("CORS")
        ) {
          setError(`Invalid video URL: ${validation.error}`);
          setIsLoading(false);
          return;
        }

        if (!validation.supportsCors) {
          setCorsError(true);
        }

        // Set video source
        video.src = stream.url;
        video.muted = isMuted;
        video.volume = volume;
      })
      .catch((error) => {
        console.error("URL validation error:", error);
        // Continue with video loading even if validation fails
        video.src = stream.url;
        video.muted = isMuted;
        video.volume = volume;
      });

    // Video event handlers
    const handleLoadStart = () => setIsLoading(true);
    const handleCanPlay = () => {
      setIsLoading(false);
      if (autoplay && !userInteracted) {
        attemptAutoplay();
      }
    };
    const handleLoadedMetadata = () => {
      setDuration(video.duration);

      // Extract quality information
      if (onQualityChange && video.videoWidth && video.videoHeight) {
        const quality: StreamQuality = {
          resolution: `${video.videoWidth}x${video.videoHeight}`,
          bitrate: 0, // Not available for direct file playback
          fps: 30, // Default assumption
        };
        onQualityChange(quality);
      }
    };
    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handlePlay = () => {
      setIsPlaying(true);
      onPlay?.();
    };
    const handlePause = () => {
      setIsPlaying(false);
      onPause?.();
    };
    const handleVideoError = (event: Event) => {
      const video = event.target as HTMLVideoElement;
      let errorMessage = "Failed to load video file";

      if (video.error) {
        switch (video.error.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            errorMessage = "Video loading was aborted";
            break;
          case MediaError.MEDIA_ERR_NETWORK:
            errorMessage = "Network error while loading video";
            setNetworkError(true);
            break;
          case MediaError.MEDIA_ERR_DECODE:
            errorMessage = "Video format not supported or corrupted";
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            errorMessage = "Video format or source not supported";
            break;
          default:
            errorMessage = `Video error: ${video.error.message || "Unknown error"}`;
        }
      }

      // Add CORS information if detected
      if (corsError) {
        errorMessage += " (CORS restrictions may apply)";
      }

      setError(errorMessage);
      setIsLoading(false);
      onError?.(errorMessage);
    };
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    // Add event listeners
    video.addEventListener("loadstart", handleLoadStart);
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("error", handleVideoError);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      video.removeEventListener("loadstart", handleLoadStart);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("error", handleVideoError);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [
    stream.url,
    isMuted,
    volume,
    autoplay,
    userInteracted,
    attemptAutoplay,
    onPlay,
    onPause,
    onError,
    onQualityChange,
    validateVideoUrl,
    corsError,
  ]);

  // Get file type from URL
  const getFileType = () => {
    try {
      const url = new URL(stream.url);
      const extension = url.pathname.split(".").pop()?.toLowerCase();
      return extension ?? "unknown";
    } catch {
      return "unknown";
    }
  };

  return (
    <div
      className={cn("file-url-player group relative", className)}
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => setShowControls(false)}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        muted={isMuted}
        playsInline
        onClick={togglePlay}
        preload="metadata"
      />

      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white" />
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70">
          <div className="text-center text-white p-6 max-w-md">
            <div className="text-red-400 mb-4">⚠️</div>
            <div className="font-medium mb-2">Video Loading Failed</div>
            <div className="text-sm text-gray-300 mb-4">{error}</div>

            <div className="flex flex-col space-y-3">
              {retryCount < 3 && (
                <button
                  onClick={handleRetry}
                  className="flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry ({retryCount}/3)</span>
                </button>
              )}

              <button
                onClick={() =>
                  window.open(stream.url, "_blank", "noopener,noreferrer")
                }
                className="flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Direct Link</span>
              </button>
            </div>

            {(corsError || networkError) && (
              <div className="text-xs text-gray-400 mt-4 p-3 bg-gray-800 rounded-lg">
                <p className="font-medium mb-1">Troubleshooting Tips:</p>
                {corsError && (
                  <p className="mb-1">
                    • CORS restrictions may prevent direct playback
                  </p>
                )}
                {networkError && (
                  <p className="mb-1">• Check your internet connection</p>
                )}
                <p>• Try opening the direct link in a new tab</p>
                <p>• Ensure the video URL is accessible and valid</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Autoplay failed overlay */}
      {autoplayFailed && !userInteracted && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
          <button
            onClick={togglePlay}
            className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-6 py-3 transition-colors"
          >
            <Play className="w-6 h-6" />
            <span className="font-medium">Play Video</span>
          </button>
        </div>
      )}

      {/* File type indicator */}
      <div className="absolute top-4 right-4 z-20">
        <div className="bg-black/70 text-white px-2 py-1 rounded text-xs font-medium uppercase">
          {getFileType()}
        </div>
      </div>

      {/* Custom controls */}
      {controls && (showControls || isFullscreen) && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 z-10">
          {/* Progress bar */}
          <div className="mb-4">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="w-full h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-white/70 mt-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Control buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => skipTime(-10)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                title="Skip back 10s"
              >
                <SkipBack className="w-5 h-5 text-white" />
              </button>

              <button
                onClick={togglePlay}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 text-white" />
                ) : (
                  <Play className="w-6 h-6 text-white" />
                )}
              </button>

              <button
                onClick={() => skipTime(10)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                title="Skip forward 10s"
              >
                <SkipForward className="w-5 h-5 text-white" />
              </button>

              <button
                onClick={toggleMute}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                {isMuted ? (
                  <VolumeX className="w-5 h-5 text-white" />
                ) : (
                  <Volume2 className="w-5 h-5 text-white" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-20 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <button
              onClick={toggleFullscreen}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              {isFullscreen ? (
                <Minimize className="w-5 h-5 text-white" />
              ) : (
                <Maximize className="w-5 h-5 text-white" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUrlPlayer;
