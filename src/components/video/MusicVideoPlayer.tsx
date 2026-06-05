"use client";

import { useState, useCallback, useMemo } from "react";
import { SkipForward, Loader2, AlertTriangle, Tv2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stream } from "@/types";
import FileUrlPlayer from "./FileUrlPlayer";
import { MusicVideoOverlay } from "./MusicVideoOverlay";
import { useMusicVideoQueue } from "@/hooks/useMusicVideoQueue";

interface MusicVideoPlayerProps {
  className?: string;
  muted?: boolean;
  volume?: number;
  onExit?: () => void;
}

export function MusicVideoPlayer({ className, muted = false, volume = 0.8, onExit }: MusicVideoPlayerProps) {
  const { currentVideo, advance, isLoading, error, total } = useMusicVideoQueue();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const handleTimeUpdate = useCallback((t: number) => setCurrentTime(t), []);
  const handleDurationChange = useCallback((d: number) => setDuration(d), []);

  const handleEnded = useCallback(() => {
    setCurrentTime(0);
    setDuration(0);
    advance();
  }, [advance]);

  const handleSkip = useCallback(() => {
    setCurrentTime(0);
    setDuration(0);
    advance();
  }, [advance]);

  // Build a Stream shape from the current video URL for FileUrlPlayer
  const stream: Stream | null = useMemo(() => {
    if (!currentVideo) { return null; }
    return {
      id: currentVideo.key,
      title: `${currentVideo.metadata.artist} – ${currentVideo.metadata.title}`,
      url: currentVideo.publicUrl,
      type: "file-url",
      status: "live",
    };
  }, [currentVideo]);

  if (isLoading) {
    return (
      <div className={cn("relative flex items-center justify-center bg-black w-full h-full", className)}>
        <div className="text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" />
          <p className="text-sm">Loading music videos…</p>
        </div>
      </div>
    );
  }

  if (error || !stream) {
    return (
      <div className={cn("relative flex items-center justify-center bg-black w-full h-full", className)}>
        <div className="text-center text-slate-400">
          <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
          <p className="text-sm font-semibold mb-1">No Music Videos Available</p>
          <p className="text-xs text-slate-500">{error ?? "No videos found in music-videos/"}</p>
          {onExit && (
            <button
              onClick={onExit}
              className="mt-4 px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded text-white transition-colors"
            >
              Exit
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative group bg-black w-full h-full overflow-hidden", className)}>
      <FileUrlPlayer
        stream={stream}
        autoplay
        muted={muted}
        volume={volume}
        controls={false}
        onEnded={handleEnded}
        onTimeUpdate={handleTimeUpdate}
        onDurationChange={handleDurationChange}
        className="w-full h-full"
      />

      {/* Overlay: logo + song info */}
      <MusicVideoOverlay
        metadata={currentVideo?.metadata ?? null}
        currentTime={currentTime}
        duration={duration}
      />

      {/* Top controls bar — visible on hover */}
      <div
        className={cn(
          "absolute top-0 left-0 right-0 z-30 bg-gradient-to-b from-black/70 to-transparent",
          "flex items-center justify-between px-4 py-3",
          "opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        )}
      >
        <div className="flex items-center gap-2 text-white">
          <Tv2 className="w-4 h-4 text-red-400" />
          <span className="text-xs font-bold uppercase tracking-widest">RM.tv</span>
          {total > 0 && (
            <span className="text-xs text-slate-400 ml-1">
              {total} video{total !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSkip}
            title="Skip to next video"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-xs transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Next
          </button>
          {onExit && (
            <button
              onClick={onExit}
              title="Exit music video mode"
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-xs transition-colors"
            >
              Exit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
