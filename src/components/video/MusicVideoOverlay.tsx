"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import type { MusicVideoMetadata } from "@/types";

interface MusicVideoOverlayProps {
  metadata: MusicVideoMetadata | null;
  currentTime: number;
  duration: number;
}

const TICKER_WINDOW = 12; // seconds to show song info at start and end

function shouldShowTicker(currentTime: number, duration: number): boolean {
  if (duration <= 0) { return currentTime < TICKER_WINDOW; }
  return currentTime < TICKER_WINDOW || currentTime > duration - TICKER_WINDOW;
}

export function MusicVideoOverlay({ metadata, currentTime, duration }: MusicVideoOverlayProps) {
  const tickerVisible = shouldShowTicker(currentTime, duration);

  return (
    <>
      {/* Bottom-left: song info ticker — first 12 s and last 12 s */}
      {metadata && (
        <div
          className={cn(
            "absolute bottom-4 left-4 z-20 max-w-xs transition-opacity duration-300",
            tickerVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <div className="bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/10">
            <p className="text-white text-sm font-bold leading-tight truncate">
              {metadata.title}
            </p>
            <p className="text-slate-300 text-xs mt-0.5 truncate">
              {metadata.artist}
              {metadata.featuring && (
                <span className="text-slate-400"> ft. {metadata.featuring}</span>
              )}
            </p>
            {(metadata.remix || metadata.album) && (
              <p className="text-slate-500 text-[10px] mt-0.5 truncate">
                {metadata.remix ?? metadata.album}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Bottom-right: RMTV logo — always visible */}
      <div className="absolute bottom-4 right-4 z-20">
        <Image
          src="/RMTV-Logo.png"
          alt="RM.tv"
          width={64}
          height={32}
          className="object-contain opacity-90 drop-shadow-md"
          priority
        />
      </div>
    </>
  );
}
