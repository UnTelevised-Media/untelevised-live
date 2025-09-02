"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  Wifi,
  WifiOff,
  RefreshCw,
  AlertTriangle,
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

export function OfflineFallback({
  className,
  backgroundVideoPath = "/Static-Loop.mp4",
  overlayImagePath = "/youtube.png",
  showControls = true,
  autoplay = true,
  muted = true,
  onRetry,
  showSubmitButton = true,
  submitButtonText = "Submit Streams",
  submitButtonLink = "/submit",
}: OfflineFallbackProps) {
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(0.5);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Handle video events
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedData = () => {
      setIsVideoLoaded(true);
      setVideoError(false);
    };

    const handleError = () => {
      setVideoError(true);
      console.error("Failed to load fallback video:", backgroundVideoPath);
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
  }, [backgroundVideoPath]);

  // Auto-play when video is loaded
  useEffect(() => {
    if (isVideoLoaded && autoplay && videoRef.current) {
      videoRef.current.play().catch(console.error);
    }
  }, [isVideoLoaded, autoplay]);

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(console.error);
    }
  };

  const handleMuteToggle = () => {
    const video = videoRef.current;
    if (!video) return;

    const newMuted = !isMuted;
    setIsMuted(newMuted);
    video.muted = newMuted;
  };

  const handleVolumeChange = (newVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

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
          muted={isMuted}
          playsInline
          preload="auto"
        >
          <source src={backgroundVideoPath} type="video/mp4" />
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

      {/* Overlay Image and Content */}
      {!imageError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 p-8">
          <div className="flex flex-col items-center justify-center max-w-2xl mx-auto text-center">
            <img
              src={overlayImagePath}
              alt="Offline Overlay"
              className={cn(
                "max-w-full max-h-[60%] object-contain transition-opacity duration-300 mb-8",
                isImageLoaded ? "opacity-90" : "opacity-0"
              )}
              onLoad={handleImageLoad}
              onError={handleImageError}
            />

            {isImageLoaded && (
              <div className="text-center text-white bg-black/60 p-6 rounded-lg backdrop-blur-sm">
                <h2 className="text-3xl font-bold mb-3 text-orange-400">
                  Offline
                </h2>
                <p className="text-gray-300 mb-6 text-lg">
                  Searching for livestreams...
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
                      className="flex items-center justify-center space-x-2 px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
                    >
                      <Send className="w-5 h-5" />
                      <span>{submitButtonText}</span>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fallback for image error */}
      {imageError && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="text-center text-white bg-black/60 p-8 rounded-lg backdrop-blur-sm max-w-md mx-4">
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
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="flex items-center space-x-2 px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span className="text-sm">Retry</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Loading States */}
      {!isVideoLoaded && !videoError && (
        <div className="absolute inset-0 flex items-center justify-center bg-dark-900/80 z-30">
          <div className="text-center text-white">
            <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p>Loading fallback content...</p>
          </div>
        </div>
      )}
    </div>
  );
}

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
