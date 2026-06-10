"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import { Play, Pause, Volume2, VolumeX, Film } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stream } from "@/types";
import FileUrlPlayer, { type FileUrlPlayerHandle } from "./FileUrlPlayer";
import { DocumentaryOverlay } from "./DocumentaryOverlay";
import { parseDocumentaryFilename } from "@/lib/documentary-parser";

interface DocumentaryPlayerProps {
  documentaryKeys: string[];
  className?: string;
}

const R2_BASE =
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ??
  "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";

function keyToUrl(key: string): string {
  return `${R2_BASE}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export function DocumentaryPlayer({ documentaryKeys, className }: DocumentaryPlayerProps) {
  const [queueIndex, setQueueIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.9);
  const [showControls, setShowControls] = useState(false);
  const playerRef = useRef<FileUrlPlayerHandle>(null);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveIndex = queueIndex % Math.max(1, documentaryKeys.length);
  const currentKey = documentaryKeys[effectiveIndex];
  const metadata = useMemo(
    () => (currentKey ? parseDocumentaryFilename(currentKey) : null),
    [currentKey]
  );

  const stream: Stream | null = useMemo(() => {
    if (!currentKey) return null;
    return {
      id: currentKey,
      title: metadata?.title ?? currentKey,
      url: keyToUrl(currentKey),
      type: "file-url",
      status: "live",
    };
  }, [currentKey, metadata?.title]);

  const handleEnded = useCallback(() => {
    setCurrentTime(0);
    setDuration(0);
    setQueueIndex((i) => i + 1);
  }, []);

  const revealControls = useCallback(() => {
    setShowControls(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => setShowControls(false), 3000);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) playerRef.current?.pause();
    else playerRef.current?.play();
  }, [isPlaying]);

  const handleVolume = useCallback((v: number) => {
    setVolumeState(v);
    setIsMuted(v === 0);
    playerRef.current?.setVolume(v);
  }, []);

  const toggleMute = useCallback(() => {
    const nm = !isMuted;
    setIsMuted(nm);
    playerRef.current?.setVolume(nm ? 0 : volume);
  }, [isMuted, volume]);

  if (!stream) {
    return (
      <div className={cn("flex items-center justify-center bg-black w-full h-full", className)}>
        <p className="text-slate-400 text-sm">No documentaries in this slot</p>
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
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onTimeUpdate={setCurrentTime}
        onDurationChange={setDuration}
        className="w-full h-full"
      />

      <DocumentaryOverlay
        metadata={metadata}
        currentTime={currentTime}
        duration={duration}
      />

      {/* Queue position indicator */}
      {documentaryKeys.length > 1 && (
        <div className="absolute top-3 left-3 z-20">
          <div className="glass-dark flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-slate-300 border border-slate-700/50">
            <Film className="w-3 h-3 text-blue-400" />
            {effectiveIndex + 1} / {documentaryKeys.length}
          </div>
        </div>
      )}

      {/* Hover controls — top-right, vertical stack */}
      <div
        className={cn(
          "absolute top-4 right-4 z-20 transition-opacity duration-300 flex flex-col items-center gap-3",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <button
          onClick={togglePlay}
          className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors backdrop-blur-sm"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
        <button
          onClick={toggleMute}
          className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors backdrop-blur-sm"
        >
          {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={isMuted ? 0 : volume}
          onChange={(e) => handleVolume(Number(e.target.value))}
          style={{ writingMode: "vertical-lr", direction: "rtl" }}
          className="h-20 w-1.5 bg-white/30 rounded-lg appearance-none cursor-pointer accent-white"
        />
      </div>
    </div>
  );
}
