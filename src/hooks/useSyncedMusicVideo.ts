"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { MusicVideoMetadata } from "@/types";

export interface SyncedVideoState {
  isActive: boolean;
  currentKey: string;
  publicUrl: string;
  metadata: MusicVideoMetadata;
  videoStartedAt: number;
  currentIndex: number;
  total: number;
  seekTo: number; // seconds into the current video to start at
}

interface ApiState {
  isActive: boolean;
  currentKey?: string;
  publicUrl?: string;
  metadata?: MusicVideoMetadata;
  videoStartedAt?: number;
  currentIndex?: number;
  total?: number;
}

export function useSyncedMusicVideo(pollIntervalMs = 10_000) {
  const [state, setState] = useState<SyncedVideoState | null>(null);
  const lastKeyRef = useRef<string>("");

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/rmtv/state");
      if (!res.ok) { return; }
      const data = (await res.json()) as ApiState;

      if (!data.isActive || !data.currentKey) {
        setState(null);
        return;
      }

      const seekTo = Math.max(0, (Date.now() - (data.videoStartedAt ?? 0)) / 1000);

      setState({
        isActive: true,
        currentKey: data.currentKey,
        publicUrl: data.publicUrl!,
        metadata: data.metadata!,
        videoStartedAt: data.videoStartedAt!,
        currentIndex: data.currentIndex ?? 0,
        total: data.total ?? 0,
        seekTo: data.currentKey === lastKeyRef.current ? 0 : seekTo,
      });
      lastKeyRef.current = data.currentKey;
    } catch {
      // network failure — keep current state
    }
  }, []);

  // Advance the shared playlist when this client's video ends
  const advance = useCallback(async (fromIndex: number) => {
    try {
      const res = await fetch("/api/rmtv/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromIndex }),
      });
      if (!res.ok) { return; }
      const data = (await res.json()) as ApiState & { advanced?: boolean };
      if (!data.isActive || !data.currentKey) {
        setState(null);
        return;
      }
      setState({
        isActive: true,
        currentKey: data.currentKey,
        publicUrl: data.publicUrl!,
        metadata: data.metadata!,
        videoStartedAt: data.videoStartedAt!,
        currentIndex: data.currentIndex ?? 0,
        total: data.total ?? 0,
        seekTo: 0, // new video always starts from beginning
      });
      lastKeyRef.current = data.currentKey;
    } catch {
      // retry on next poll
    }
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, pollIntervalMs);
    return () => clearInterval(id);
  }, [fetchState, pollIntervalMs]);

  return { state, advance, refresh: fetchState };
}
