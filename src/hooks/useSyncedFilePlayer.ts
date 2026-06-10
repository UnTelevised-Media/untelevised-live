"use client";

import { useState, useEffect, useCallback } from "react";

export interface SyncedFilePlayerState {
  isActive: boolean;
  videoStartedAt: number; // ms unix timestamp when admin pressed Play
  seekTo: number;         // seconds into the video to start at
}

export function useSyncedFilePlayer(pollIntervalMs = 5000) {
  const [state, setState] = useState<SyncedFilePlayerState | null>(null);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/stream-intake/state");
      if (!res.ok) return;
      const data = (await res.json()) as { isActive: boolean; videoStartedAt?: number };
      if (!data.isActive) {
        setState(null);
        return;
      }
      setState({
        isActive: true,
        videoStartedAt: data.videoStartedAt!,
        seekTo: Math.max(0, (Date.now() - (data.videoStartedAt ?? 0)) / 1000),
      });
    } catch {
      // network failure — keep current state
    }
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, pollIntervalMs);
    return () => clearInterval(id);
  }, [fetchState, pollIntervalMs]);

  return { state, refresh: fetchState };
}
