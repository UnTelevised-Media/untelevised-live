"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import type { MusicVideoMetadata } from "@/types";

interface MusicVideoOverlayProps {
  metadata: MusicVideoMetadata | null;
  currentTime: number;
  duration: number;
}

const TICKER_WINDOW = 12;

function shouldShowTicker(currentTime: number, duration: number): boolean {
  if (duration <= 0) { return currentTime < TICKER_WINDOW; }
  return currentTime < TICKER_WINDOW || currentTime > duration - TICKER_WINDOW;
}

export function MusicVideoOverlay({ metadata, currentTime, duration }: MusicVideoOverlayProps) {
  const tickerVisible = shouldShowTicker(currentTime, duration);

  return (
    <>
      {/* Bottom-left: song info — first/last 12 s, +15% larger text */}
      {metadata && (
        <div
          className={cn(
            "absolute bottom-4 left-4 z-20 max-w-sm transition-opacity duration-300",
            tickerVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <div className="bg-black/75 backdrop-blur-sm rounded-lg px-4 py-2.5 border border-white/10">
            {/* title: was text-sm → text-base (+15%) */}
            <p className="text-white text-base font-bold leading-tight truncate">
              {metadata.title}
            </p>
            {/* artist: was text-xs → text-sm (+15%) */}
            <p className="text-slate-300 text-sm mt-0.5 truncate">
              {metadata.artist}
              {metadata.featuring && (
                <span className="text-slate-400"> ft. {metadata.featuring}</span>
              )}
            </p>
            {(metadata.remix || metadata.album) && (
              /* remix/album: was text-[10px] → text-xs (+15%) */
              <p className="text-slate-500 text-xs mt-0.5 truncate">
                {metadata.remix ?? metadata.album}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Bottom-right: RMTV logo — 90px mobile, 116px desktop */}
      <div className="absolute bottom-2 right-2 z-20">
        <Image
          src="/RMTV-Logo.png"
          alt="RM.tv"
          width={116}
          height={58}
          className="object-contain opacity-90 drop-shadow-md w-[90px] lg:w-[116px]"
          priority
        />
      </div>
    </>
  );
}
