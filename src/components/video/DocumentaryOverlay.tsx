"use client";

import { cn } from "@/lib/utils";
import type { DocumentaryMetadata } from "@/types";

interface DocumentaryOverlayProps {
  metadata: DocumentaryMetadata | null;
  currentTime: number;
  duration: number;
}

// Show for 90 seconds (1 min 30 sec) at the start and end of each film
const TICKER_WINDOW = 90;

function shouldShow(currentTime: number, duration: number): boolean {
  if (duration <= 0) return currentTime < TICKER_WINDOW;
  return currentTime < TICKER_WINDOW || currentTime > duration - TICKER_WINDOW;
}

export function DocumentaryOverlay({ metadata, currentTime, duration }: DocumentaryOverlayProps) {
  const visible = shouldShow(currentTime, duration);

  if (!metadata) return null;

  return (
    <div
      className={cn(
        "absolute bottom-4 left-4 z-20 max-w-md transition-opacity duration-500",
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      )}
    >
      <div className="bg-black/80 backdrop-blur-sm px-5 py-3.5 border border-white/10">
        <p className="text-white text-lg font-bold leading-tight">{metadata.title}</p>
        {metadata.director && (
          <p className="text-slate-300 text-sm mt-1.5">
            Directed by <span className="text-white font-medium">{metadata.director}</span>
          </p>
        )}
        {metadata.year && (
          <p className="text-slate-500 text-xs mt-0.5 font-mono">{metadata.year}</p>
        )}
      </div>
    </div>
  );
}
