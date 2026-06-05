"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import { Play, Pause, Volume2, VolumeX, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stream } from "@/types";
import FileUrlPlayer, { type FileUrlPlayerHandle } from "./FileUrlPlayer";
import { MusicVideoOverlay } from "./MusicVideoOverlay";
import { useSyncedMusicVideo } from "@/hooks/useSyncedMusicVideo";

interface MusicVideoPlayerProps {
  className?: string;
}

export function MusicVideoPlayer({ className }: MusicVideoPlayerProps) {
  const { state, advance } = useSyncedMusicVideo();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.8);
  const [showControls, setShowControls] = useState(false);
  const playerRef = useRef<FileUrlPlayerHandle>(null);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTimeUpdate = useCallback((t: number) => setCurrentTime(t), []);
  const handleDurationChange = useCallback((d: number) => setDuration(d), []);
  const handlePlay = useCallback(() => setIsPlaying(true), []);
  const handlePause = useCallback(() => setIsPlaying(false), []);

  const handleEnded = useCallback(() => {
    if (!state) { return; }
    setCurrentTime(0);
    setDuration(0);
    advance(state.currentIndex);
  }, [state, advance]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      playerRef.current?.pause();
    } else {
      playerRef.current?.play();
    }
  }, [isPlaying]);

  const handleVolume = useCallback((v: number) => {
    setVolumeState(v);
    setIsMuted(v === 0);
    playerRef.current?.setVolume(v);
  }, []);

  const toggleMute = useCallback(() => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    playerRef.current?.setVolume(newMuted ? 0 : volume);
  }, [isMuted, volume]);

  const revealControls = useCallback(() => {
    setShowControls(true);
    if (controlsTimerRef.current) { clearTimeout(controlsTimerRef.current); }
    controlsTimerRef.current = setTimeout(() => setShowControls(false), 3000);
  }, []);

  const stream: Stream | null = useMemo(() => {
    if (!state) { return null; }
    return {
      id: state.currentKey,
      title: `${state.metadata.artist} – ${state.metadata.title}`,
      url: state.publicUrl,
      type: "file-url",
      status: "live",
    };
  }, [state]);

  if (!state || !state.isActive) {
    return (
      <div className={cn("relative flex items-center justify-center bg-black w-full h-full", className)}>
        <div className="text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" />
          <p className="text-sm">Connecting to RM.tv…</p>
        </div>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className={cn("relative flex items-center justify-center bg-black w-full h-full", className)}>
        <div className="text-center text-slate-400">
          <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
          <p className="text-sm">No video available</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("relative bg-black w-full h-full overflow-hidden", className)}
      onMouseMove={revealControls}
      onMouseLeave={() => setShowControls(false)}
    >
      <FileUrlPlayer
        ref={playerRef}
        stream={stream}
        autoplay
        muted={isMuted}
        volume={isMuted ? 0 : volume}
        controls={false}
        hideFileBadge
        startTime={state.seekTo}
        onPlay={handlePlay}
        onPause={handlePause}
        onEnded={handleEnded}
        onTimeUpdate={handleTimeUpdate}
        onDurationChange={handleDurationChange}
        className="w-full h-full"
      />

      {/* Overlays: logo + song info */}
      <MusicVideoOverlay
        metadata={state.metadata}
        currentTime={currentTime}
        duration={duration}
      />

      {/* User controls: play/pause + volume only — fades in on hover */}
      <div
        className={cn(
          "absolute bottom-0 left-0 right-0 z-20 transition-opacity duration-300",
          "bg-gradient-to-t from-black/60 to-transparent px-4 pb-4 pt-8",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>

          <button
            onClick={toggleMute}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            {isMuted || volume === 0
              ? <VolumeX className="w-4 h-4" />
              : <Volume2 className="w-4 h-4" />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolume(Number(e.target.value))}
            className="w-24 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
