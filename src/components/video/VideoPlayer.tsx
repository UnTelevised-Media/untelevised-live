"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import HlsJs, { Events, ErrorDetails, ErrorTypes } from "hls.js";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Stream, StreamQuality } from "@/types";

interface VideoPlayerProps {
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

const VideoPlayer = ({
  stream,
  className,
  autoplay = true,
  muted = true,
  controls = true,
  onPlay,
  onPause,
  onError,
  onQualityChange,
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<HlsJs | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(0.7);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  // Removed isLoading state - placeholder video serves as loading screen
  const [error, setError] = useState<string | null>(null);
  const [, setQualities] = useState<StreamQuality[]>([]);
  const [currentQuality, setCurrentQuality] = useState<StreamQuality | null>(
    null
  );
  const [autoplayFailed, setAutoplayFailed] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);

  const hideControlsTimeout = useRef<NodeJS.Timeout | null>(null);

  // Safe autoplay function that handles browser policy
  const attemptAutoplay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !autoplay) {
      return;
    }

    try {
      // First try with muted autoplay (browsers allow this)
      video.muted = true;
      setIsMuted(true);
      await video.play();
      setAutoplayFailed(false);
    } catch (error) {
      console.warn("Autoplay failed:", error);
      setAutoplayFailed(true);
      // Don't throw error, just show play button overlay
    }
  }, [autoplay]);

  // Handle user interaction to start playback
  const handleUserPlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    try {
      setUserInteracted(true);
      setAutoplayFailed(false);
      await video.play();
    } catch (error) {
      console.error("Failed to play video:", error);
      setError("Failed to start video playback");
    }
  }, []);

  // Initialize HLS player
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    // Clean up previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Handle direct file URLs
    if (stream.type === "file-url") {
      video.src = stream.url;
      if (autoplay) {
        attemptAutoplay();
      }
    }
    // eslint-disable-next-line import/no-named-as-default-member
    else if (stream.type === "hls" && HlsJs.isSupported()) {
      const hls = new HlsJs({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 5,
        liveDurationInfinity: true,
        highBufferWatchdogPeriod: 2,
      });

      hlsRef.current = hls;

      hls.loadSource(stream.url);
      hls.attachMedia(video);

      hls.on(Events.MANIFEST_PARSED, () => {
        setError(null);

        // Extract available qualities
        const levels = hls.levels.map((level) => ({
          resolution: `${level.width}x${level.height}`,
          bitrate: level.bitrate,
          fps: level.frameRate ?? 30,
        }));
        setQualities(levels);

        if (autoplay) {
          attemptAutoplay();
        }
      });

      hls.on(Events.ERROR, (event, data) => {
        console.error("HLS Error:", data);
        if (data.fatal) {
          let errorMessage = "Stream unavailable";

          // Provide more specific error messages based on error type and details
          if (data.type === ErrorTypes.NETWORK_ERROR) {
            switch (data.details) {
              case ErrorDetails.MANIFEST_LOAD_ERROR:
                errorMessage = "Stream not found or unavailable";
                break;
              case ErrorDetails.MANIFEST_LOAD_TIMEOUT:
                errorMessage = "Stream connection timeout";
                break;
              default:
                errorMessage = "Network connection error";
            }
          } else if (data.details === ErrorDetails.MANIFEST_PARSING_ERROR) {
            errorMessage = "Invalid stream format";
          } else {
            errorMessage = `Streaming error: ${data.details}`;
          }

          setError(errorMessage);
          onError?.(errorMessage);
        }
      });

      hls.on(Events.LEVEL_SWITCHED, (event, data) => {
        const level = hls.levels[data.level];
        if (level) {
          const quality: StreamQuality = {
            resolution: `${level.width}x${level.height}`,
            bitrate: level.bitrate,
            fps: level.frameRate ?? 30,
          };
          setCurrentQuality(quality);
          onQualityChange?.(quality);
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS support (Safari)
      video.src = stream.url;
      if (autoplay) {
        attemptAutoplay();
      }
    } else if (stream.type === "dash") {
      // DASH streams would need a DASH.js implementation
      setError("DASH streams not yet supported");
    } else {
      setError(`${stream.type.toUpperCase()} not supported in this browser`);
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [
    stream.url,
    stream.type,
    autoplay,
    onError,
    onQualityChange,
    attemptAutoplay,
  ]);

  // Video event handlers
  const handlePlay = useCallback(() => {
    setIsPlaying(true);
    onPlay?.();
  }, [onPlay]);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
    onPause?.();
  }, [onPause]);

  const handleLoadStart = useCallback(() => {
    // No loading state - placeholder video serves as loading screen
  }, []);

  const handleCanPlay = useCallback(() => {
    // No loading state - placeholder video serves as loading screen
  }, []);

  const handleError = useCallback(() => {
    const errorMessage = "Failed to load video";
    setError(errorMessage);
    onError?.(errorMessage);
  }, [onError]);

  // Control handlers
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (isPlaying) {
      video.pause();
    } else {
      handleUserPlay();
    }
  }, [isPlaying, handleUserPlay]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const handleVolumeChange = useCallback((newVolume: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    video.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (!isFullscreen) {
      if (video.requestFullscreen) {
        video.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }, [isFullscreen]);

  // Show/hide controls
  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimeout.current) {
      clearTimeout(hideControlsTimeout.current);
    }
    hideControlsTimeout.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  }, []);

  // Fullscreen change handler
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  if (error) {
    return (
      <div
        className={cn(
          "video-container flex items-center justify-center",
          className
        )}
      >
        <div className="text-center text-red-400">
          <p className="text-lg font-medium">Stream Error</p>
          <p className="text-sm text-gray-400 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("video-container group", className)}
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => setShowControls(false)}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        muted={isMuted}
        playsInline
        onPlay={handlePlay}
        onPause={handlePause}
        onLoadStart={handleLoadStart}
        onCanPlay={handleCanPlay}
        onError={handleError}
        onClick={togglePlay}
      />

      {/* No loading spinner - placeholder video serves as loading screen */}

      {/* Autoplay failed overlay - show play button */}
      {autoplayFailed && !userInteracted && !isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <button
            onClick={handleUserPlay}
            className="flex items-center justify-center w-20 h-20 bg-white/20 hover:bg-white/30 rounded-full transition-all duration-300 hover:scale-110"
          >
            <Play className="w-10 h-10 text-white ml-1" />
          </button>
          <div className="absolute bottom-20 text-center text-white">
            <p className="text-sm">Click to start video</p>
            <p className="text-xs text-gray-300 mt-1">
              Autoplay was blocked by your browser
            </p>
          </div>
        </div>
      )}

      {/* Controls */}
      {controls && (
        <div
          className={cn(
            "video-controls transition-opacity duration-300",
            (showControls ?? !isPlaying) ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <button
                onClick={togglePlay}
                className="p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleMute}
                  className="p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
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
                  className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {currentQuality && (
                <span className="text-xs bg-black/50 px-2 py-1 rounded">
                  {currentQuality.resolution}
                </span>
              )}

              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stream info overlay */}
      <div className="absolute top-4 left-4 bg-black/70 rounded-lg px-3 py-2">
        <h3 className="text-sm font-medium text-white">{stream.title}</h3>
        {stream.metadata?.streamerName && (
          <p className="text-xs text-gray-300">
            {stream.metadata.streamerName}
          </p>
        )}
      </div>

      {/* Live indicator */}
      {stream.status === "live" && (
        <div className="absolute top-4 right-4 bg-red-600 text-white px-2 py-1 rounded text-xs font-medium">
          LIVE
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;
