"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  WifiOff,
  RefreshCw,
  Monitor,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Send,
  ExternalLink,
} from "lucide-react";

interface OfflineFallbackProps {
  className?: string;
  backgroundVideoPath?: string;
  overlayImagePath?: string;
  showControls?: boolean;
  autoplay?: boolean;
  muted?: boolean;
  onRetry?: () => void;
  showSubmitButton?: boolean;
  submitButtonText?: string;
  submitButtonLink?: string;
}

export const OfflineFallback = ({
  className,
  backgroundVideoPath, // No default - will be set based on availability
  overlayImagePath = "/youtube.png",
  showControls = true,
  autoplay = true,
  muted = true,
  onRetry,
  showSubmitButton = true,
  submitButtonText = "Submit Streams",
  submitButtonLink = "/submit",
}: OfflineFallbackProps) => {
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(0.5);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  // Initialize video source with fallback logic
  const [currentVideoSrc, setCurrentVideoSrc] = useState(() => {
    // Try different sources in order of preference
    if (backgroundVideoPath) {
      return backgroundVideoPath;
    }
    // Try R2 first if no specific path provided
    const r2Url = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "https://untelevised-live.r2.dev"}/Static-Loop.mp4`;
    return r2Url;
  });

  // Start with video error as true if no background video path is provided
  // This will show the static fallback immediately instead of trying to load a video
  const [videoError, setVideoError] = useState(!backgroundVideoPath);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Handle video events with fallback chain
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const handleLoadedData = () => {
      setIsVideoLoaded(true);
      setVideoError(false);
    };

    const handleError = () => {
      console.error("Failed to load fallback video:", currentVideoSrc);

      // Try fallback sources in order
      if (currentVideoSrc === "/Static-Loop.mp4") {
        // If local file fails, try R2
        const r2Url = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "https://untelevised-live.r2.dev"}/Static-Loop.mp4`;
        console.warn("Local video failed, trying R2:", r2Url);
        setCurrentVideoSrc(r2Url);
        return;
      }

      if (
        currentVideoSrc.includes("r2.dev") ||
        currentVideoSrc.includes("r2.cloudflarestorage.com")
      ) {
        // If R2 also fails, show error state without video
        console.error("All video sources failed, showing static fallback");
        setVideoError(true);
        return;
      }

      // Fallback to error state
      setVideoError(true);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("error", handleError);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);

    return () => {
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("error", handleError);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
    };
  }, [currentVideoSrc]);

  // Auto-play when video is loaded
  useEffect(() => {
    if (isVideoLoaded && autoplay && videoRef.current) {
      videoRef.current.play().catch(console.error);
    }
  }, [isVideoLoaded, autoplay]);

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(console.error);
    }
  };

  const handleMuteToggle = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const newMuted = !isMuted;
    setIsMuted(newMuted);
    video.muted = newMuted;
  };

  const handleVolumeChange = (newVolume: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    setVolume(newVolume);
    video.volume = newVolume;
    setIsMuted(newVolume === 0);
    video.muted = newVolume === 0;
  };

  const handleImageLoad = () => {
    setIsImageLoaded(true);
    setImageError(false);
  };

  const handleImageError = () => {
    setImageError(true);
    console.error("Failed to load fallback overlay image:", overlayImagePath);
  };

  return (
    <div
      className={cn(
        "relative w-full h-full bg-dark-900 rounded-lg overflow-hidden",
        "flex items-center justify-center",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background Video */}
      {!videoError && (
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          loop
          autoPlay={autoplay}
          muted={isMuted}
          playsInline
          preload="auto"
          key={currentVideoSrc} // Force re-render when source changes
        >
          <source src={currentVideoSrc} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      )}

      {/* Fallback for video error */}
      {videoError && (
        <div className="absolute inset-0 bg-gradient-to-br from-dark-800 to-dark-900 flex items-center justify-center">
          <div className="text-center text-gray-400">
            <Monitor className="w-16 h-16 mx-auto mb-4" />
            <p className="text-lg font-medium">Video Unavailable</p>
            <p className="text-sm opacity-70">
              Background video failed to load
            </p>
          </div>
        </div>
      )}

      {/* Overlay Image - Full Screen with increased transparency */}
      {!imageError && (
        <Image
          src={overlayImagePath}
          alt="Offline Overlay"
          fill
          className={cn(
            "object-cover transition-opacity duration-300",
            isImageLoaded ? "opacity-40" : "opacity-0"
          )}
          onLoad={handleImageLoad}
          onError={handleImageError}
        />
      )}

      {/* Centered Content Overlay */}
      {isImageLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20 p-8">
          <div className="text-center text-white bg-black/40 p-6 rounded-lg backdrop-blur-sm max-w-md mx-auto">
            <h2 className="text-3xl font-bold mb-3 text-orange-400">Offline</h2>
            <p className="text-gray-300 mb-6 text-lg">
              Searching for livestreams...
            </p>

            <div className="flex flex-col gap-3 items-center">
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors w-full"
                >
                  <RefreshCw className="w-5 h-5" />
                  <span>Retry Connection</span>
                </button>
              )}

              {showSubmitButton && (
                <Link
                  href={submitButtonLink}
                  className="flex items-center justify-center space-x-2 px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium w-full"
                >
                  <Send className="w-5 h-5" />
                  <span>{submitButtonText}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fallback for image error */}
      {imageError && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="text-center text-white bg-black/40 p-8 rounded-lg backdrop-blur-sm max-w-md mx-4">
            <WifiOff className="w-20 h-20 mx-auto mb-4 text-red-400" />
            <h2 className="text-2xl font-bold mb-2">Offline</h2>
            <p className="text-gray-300 mb-6">
              The main video stream is currently unavailable.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <RefreshCw className="w-5 h-5" />
                  <span>Retry Connection</span>
                </button>
              )}

              {showSubmitButton && (
                <Link
                  href={submitButtonLink}
                  className="flex items-center justify-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Send className="w-5 h-5" />
                  <span>{submitButtonText}</span>
                  <ExternalLink className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Status Indicator */}
      <div className="absolute top-4 left-4 z-20">
        <div className="flex items-center space-x-2 bg-black/60 text-white px-3 py-2 rounded-lg backdrop-blur-sm">
          <WifiOff className="w-4 h-4 text-red-400" />
          <span className="text-sm font-medium">Offline</span>
        </div>
      </div>

      {/* Video Controls */}
      {showControls && !videoError && (
        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent",
            "p-4 transition-opacity duration-300 z-20",
            isHovered ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-4">
              <button
                onClick={handlePlayPause}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
                title={isPlaying ? "Pause" : "Play"}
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
                  title={isMuted ? "Unmute" : "Mute"}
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
              {/* Retry button removed - functionality is available in the main overlay */}
            </div>
          </div>
        </div>
      )}

      {/* No loading states - placeholder video serves as loading screen */}
    </div>
  );
};

// Hook for managing offline fallback state
export function useOfflineFallback(streamUrl?: string) {
  const [isOffline, setIsOffline] = useState(!streamUrl);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setIsOffline(!streamUrl || streamUrl.trim() === "");
  }, [streamUrl]);

  const retry = () => {
    setRetryCount((prev) => prev + 1);
    // Trigger a re-check of the stream
    if (streamUrl) {
      setIsOffline(false);
    }
  };

  return {
    isOffline,
    retry,
    retryCount,
  };
}
