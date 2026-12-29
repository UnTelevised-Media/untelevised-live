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
  /** True when the station is intentionally taken offline by an admin (not "searching") */
  intentional?: boolean;
}

export const OfflineFallback = ({
  className,
  backgroundVideoPath,
  overlayImagePath = "/youtube.png",
  showControls = true,
  autoplay = true,
  muted = true,
  onRetry,
  showSubmitButton = true,
  submitButtonText = "Submit Streams",
  submitButtonLink = "/submit",
  intentional = false,
}: OfflineFallbackProps) => {
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(0.5);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [currentVideoSrc, setCurrentVideoSrc] = useState(() => {
    if (backgroundVideoPath) { return backgroundVideoPath; }
    const r2Url = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev"}/Static-Loop.mp4`;
    return r2Url;
  });
  const [videoError, setVideoError] = useState(!backgroundVideoPath);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) { return; }

    const handleLoadedData = () => {
      setIsVideoLoaded(true);
      setVideoError(false);
    };

    const handleError = () => {
      if (currentVideoSrc === "/Static-Loop.mp4") {
        const r2Url = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev"}/Static-Loop.mp4`;
        setCurrentVideoSrc(r2Url);
        return;
      }
      if (currentVideoSrc.includes("r2.dev") || currentVideoSrc.includes("r2.cloudflarestorage.com")) {
        setVideoError(true);
        return;
      }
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

  useEffect(() => {
    if (isVideoLoaded && autoplay && videoRef.current) {
      videoRef.current.play().catch(console.error);
    }
  }, [isVideoLoaded, autoplay]);

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video) { return; }
    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(console.error);
    }
  };

  const handleMuteToggle = () => {
    const video = videoRef.current;
    if (!video) { return; }
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    video.muted = newMuted;
  };

  const handleVolumeChange = (newVolume: number) => {
    const video = videoRef.current;
    if (!video) { return; }
    setVolume(newVolume);
    video.volume = newVolume;
    setIsMuted(newVolume === 0);
    video.muted = newVolume === 0;
  };

  return (
    <div
      className={cn(
        "relative w-full h-full bg-black overflow-hidden",
        "flex items-center justify-center",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background video */}
      {!videoError && (
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          loop
          autoPlay={autoplay}
          muted={isMuted}
          playsInline
          preload="auto"
          key={currentVideoSrc}
        >
          <source src={currentVideoSrc} type="video/mp4" />
        </video>
      )}

      {/* Video error fallback */}
      {videoError && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-black flex items-center justify-center">
          <div className="text-center text-slate-600">
            <Monitor className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm opacity-50">Background unavailable</p>
          </div>
        </div>
      )}

      {/* Overlay image */}
      {!imageError && (
        <Image
          src={overlayImagePath}
          alt="Offline Overlay"
          fill
          className={cn(
            "object-cover transition-opacity duration-500",
            isImageLoaded ? "opacity-25" : "opacity-0"
          )}
          onLoad={() => { setIsImageLoaded(true); setImageError(false); }}
          onError={() => setImageError(true)}
        />
      )}

      {/* Radial vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(13,8,25,0.8)_100%)] z-10" />

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-20 p-8">
        <div className="text-center max-w-sm mx-auto">
          {/* Offline badge */}
          <div className="inline-flex items-center gap-2 bg-untele/10 border border-untele/30 text-untele px-4 py-1.5 text-xs font-black tracking-widest uppercase mb-6">
            <WifiOff className="w-3.5 h-3.5" />
            Offline
          </div>

          <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-2">
            {intentional ? "Off the Air" : "Searching for Streams"}
          </h2>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed">
            {intentional
              ? "UnTelevised is intentionally offline right now. We'll be back soon — submit your stream to be featured when we return."
              : "No live stream is currently active. Check back soon or submit your own stream."}
          </p>

          <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-untele hover:bg-red-700 text-white transition-all font-black uppercase tracking-widest text-xs"
              >
                <RefreshCw className="w-4 h-4" />
                Retry Connection
              </button>
            )}

            {showSubmitButton && (
              <Link
                href={submitButtonLink}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white transition-all font-black uppercase tracking-widest text-xs"
              >
                <Send className="w-4 h-4" />
                {submitButtonText}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Image-error fallback */}
      {imageError && (
        <div className="absolute inset-0 flex items-center justify-center z-20">
          <div className="text-center max-w-sm mx-auto px-6">
            <div className="w-16 h-16 bg-untele/10 border border-untele/30 flex items-center justify-center mx-auto mb-5">
              <WifiOff className="w-8 h-8 text-untele" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Offline</h2>
            <p className="text-slate-400 text-sm mb-6">
              The main video stream is currently unavailable.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="flex items-center justify-center gap-2 px-5 py-2 bg-untele hover:bg-red-700 text-white transition-all font-black uppercase tracking-widest text-xs"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retry
                </button>
              )}
              {showSubmitButton && (
                <Link
                  href={submitButtonLink}
                  className="flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-all font-black uppercase tracking-widest text-xs"
                >
                  <Send className="w-4 h-4" />
                  {submitButtonText}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Video controls */}
      {showControls && !videoError && (
        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent",
            "px-4 py-4 transition-opacity duration-300 z-30",
            isHovered ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="flex items-center gap-3 text-white">
            <button
              onClick={handlePlayPause}
              className="p-1.5 hover:bg-white/10 rounded-full transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleMuteToggle}
                className="p-1.5 hover:bg-white/10 rounded-full transition-colors"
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
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-16 h-0.5 bg-white/20 rounded-full appearance-none cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export function useOfflineFallback(streamUrl?: string) {
  const [isOffline, setIsOffline] = useState(!streamUrl);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setIsOffline(!streamUrl || streamUrl.trim() === "");
  }, [streamUrl]);

  const retry = () => {
    setRetryCount((prev) => prev + 1);
    if (streamUrl) { setIsOffline(false); }
  };

  return { isOffline, retry, retryCount };
}
