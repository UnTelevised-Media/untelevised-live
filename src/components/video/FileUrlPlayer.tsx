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

    // Set video source
    video.src = stream.url;
    video.muted = isMuted;
    video.volume = volume;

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
    const handleError = () => {
      const errorMessage = "Failed to load video file";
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
    video.addEventListener("error", handleError);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      video.removeEventListener("loadstart", handleLoadStart);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("error", handleError);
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
          <div className="text-center text-white p-6">
            <div className="text-red-400 mb-2">⚠️</div>
            <div className="font-medium mb-2">Video Error</div>
            <div className="text-sm text-gray-300">{error}</div>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4 inline mr-2" />
              Retry
            </button>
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
