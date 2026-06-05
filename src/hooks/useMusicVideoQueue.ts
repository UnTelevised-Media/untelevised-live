"use client";

import { useState, useEffect, useCallback } from "react";
import type { MusicVideoItem } from "@/types";

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}

interface MusicVideoQueueResult {
  currentVideo: MusicVideoItem | null;
  advance: () => void;
  isLoading: boolean;
  error: string | null;
  total: number;
}

export function useMusicVideoQueue(): MusicVideoQueueResult {
  const [videos, setVideos] = useState<MusicVideoItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetch("/api/music-videos")
      .then((r) => {
        if (!r.ok) { throw new Error(`HTTP ${r.status}`); }
        return r.json() as Promise<{ videos: MusicVideoItem[] }>;
      })
      .then((data) => {
        if (cancelled) { return; }
        setVideos(shuffleArray(data.videos));
        setCurrentIndex(0);
      })
      .catch((e: unknown) => {
        if (cancelled) { return; }
        setError(e instanceof Error ? e.message : "Failed to load music videos");
      })
      .finally(() => {
        if (!cancelled) { setIsLoading(false); }
      });

    return () => { cancelled = true; };
  }, []);

  const advance = useCallback(() => {
    setCurrentIndex((i) => {
      if (videos.length === 0) { return 0; }
      return (i + 1) % videos.length;
    });
  }, [videos.length]);

  const currentVideo: MusicVideoItem | null = videos.length > 0 ? (videos[currentIndex] ?? null) : null;

  return { currentVideo, advance, isLoading, error, total: videos.length };
}
