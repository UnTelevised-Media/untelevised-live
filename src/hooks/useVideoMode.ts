"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  VideoDisplayMode,
  VideoModeConfig,
  PrimaryVideoConfig,
  StreamWallConfig,
  LayoutTemplate,
} from "@/types";
import { isSuccessResponse } from "@/lib/validation/utils";

// Parse error message from a failed API response
async function parseApiError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json() as { error?: string };
    if (body.error) { return `${body.error} (${response.status})`; }
  } catch { /* JSON parse failed */ }
  return `${fallback} (${response.status})`;
}

// Helper function to get auth headers
function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Only access localStorage in browser environment
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("authToken");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  return headers;
}

interface UseVideoModeReturn {
  currentMode: VideoModeConfig | null;
  isLoading: boolean;
  error: string | null;
  switchMode: (
    mode: VideoDisplayMode,
    config?: Partial<VideoModeConfig>
  ) => Promise<void>;
  updatePrimaryVideo: (config: Partial<PrimaryVideoConfig>) => Promise<void>;
  updateStreamWall: (config: Partial<StreamWallConfig>) => Promise<void>;
  getAvailableLayouts: () => Promise<LayoutTemplate[]>;
  refreshConfig: () => Promise<void>;
}

// Default layout templates
const DEFAULT_LAYOUTS: LayoutTemplate[] = [
  {
    id: "single",
    name: "Single Stream",
    rows: 1,
    cols: 1,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "dual-horizontal",
    name: "2x1 Grid",
    rows: 1,
    cols: 2,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-1-0",
        x: 1,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "quad",
    name: "2x2 Grid",
    rows: 2,
    cols: 2,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-1-0",
        x: 1,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-0-1",
        x: 0,
        y: 1,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-1-1",
        x: 1,
        y: 1,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "nine-grid",
    name: "3x3 Grid",
    rows: 3,
    cols: 3,
    cells: Array.from({ length: 9 }, (_, i) => ({
      id: `cell-${i % 3}-${Math.floor(i / 3)}`,
      x: i % 3,
      y: Math.floor(i / 3),
      width: 1,
      height: 1,
      overlayPosition: "bottom-left" as const,
    })),
  },
];

// Default fallback mode to show immediately
const getDefaultFallbackMode = (): VideoModeConfig => ({
  mode: "primary",
  primaryVideo: {
    streamUrl: "", // Empty URL will trigger OfflineFallback
    title: "UnTelevised Live",
    autoplay: true,
    controls: true,
    muted: true,
  },
  lastUpdated: new Date(),
});

export function useVideoMode(): UseVideoModeReturn {
  const [currentMode, setCurrentMode] = useState<VideoModeConfig | null>(
    getDefaultFallbackMode()
  );
  const [isLoading] = useState(false); // Always false - no loading states
  const [error, setError] = useState<string | null>(null);

  // Use ref to avoid dependency issues
  const currentModeRef = useRef<VideoModeConfig | null>(null);

  // Update ref when currentMode changes
  useEffect(() => {
    currentModeRef.current = currentMode;
  }, [currentMode]);

  // Broadcast mode changes to other tabs/windows using BroadcastChannel
  const broadcastModeChange = useCallback((mode: VideoModeConfig) => {
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        const channel = new BroadcastChannel("video-mode-updates");
        channel.postMessage({
          type: "video.mode.changed",
          payload: mode,
          timestamp: new Date().toISOString(),
        });
        channel.close();
      } catch (error) {
        console.error("Failed to broadcast mode change:", error);
      }
    }
  }, []);

  // Load current video mode configuration
  const loadCurrentMode = useCallback(async () => {
    try {
      setError(null);
      // Don't set loading state - keep showing fallback content

      // Use public endpoint for reading video mode (accessible to anonymous users)
      const response = await fetch("/api/video-mode", {
        signal: AbortSignal.timeout(2000), // 2 second timeout for faster fallback
      });
      if (!response.ok) {
        throw new Error(`Failed to load video mode: ${response.statusText}`);
      }

      const data = await response.json();
      if (isSuccessResponse(data) && (data as { mode?: unknown }).mode) {
        const loadedMode = (data as unknown as { mode: VideoModeConfig }).mode;
        // Accept the stored mode if it has content OR if the mode is a state-only mode
        // (offline / music-video / scheduler don't require a stream URL to be meaningful)
        const isStateOnlyMode =
          loadedMode?.mode === "offline" ||
          loadedMode?.mode === "music-video" ||
          loadedMode?.mode === "scheduler";
        if (loadedMode && (isStateOnlyMode || loadedMode.primaryVideo?.streamUrl || loadedMode.streamWall)) {
          setCurrentMode(loadedMode);
        }
        // If no valid content and not a state-only mode, keep the fallback
      }
    } catch (err) {
      console.warn("Failed to load video mode, keeping fallback:", err);
      // Don't change the current mode - keep showing fallback
      setError(null); // Don't show error, just keep fallback
    }
    // Never set loading to true - always show content
  }, []);

  // Switch video display mode
  const switchMode = useCallback(
    async (mode: VideoDisplayMode, config?: Partial<VideoModeConfig>) => {
      try {
        setError(null);

        const payload = { mode, ...(config ?? {}), lastUpdated: new Date().toISOString() };

        const response = await fetch("/api/admin/video-mode", {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const msg = await parseApiError(response, "Failed to switch video mode");
          throw new Error(msg);
        }

        const data: unknown = await response.json();
        if (isSuccessResponse(data) && (data as { mode?: unknown }).mode) {
          const newMode = (data as unknown as { mode: VideoModeConfig }).mode;
          setCurrentMode(newMode);
          broadcastModeChange(newMode);
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to switch video mode";
        setError(errorMessage);
        throw err;
      }
    },
    [broadcastModeChange]
  );

  // Update primary video configuration
  const updatePrimaryVideo = useCallback(
    async (config: Partial<PrimaryVideoConfig>) => {
      try {
        setError(null);

        const current = currentModeRef.current;
        const isPrimaryLike =
          current?.mode === "primary" ||
          current?.mode === "stream-intake" ||
          current?.mode === "scheduler" ||
          current?.mode === "offline" ||
          current?.mode === "music-video";
        if (!current || !isPrimaryLike) {
          throw new Error("Current mode does not support primary video config");
        }

        const response = await fetch("/api/admin/primary-video", {
          method: "PATCH",
          headers: getAuthHeaders(),
          body: JSON.stringify(config),
        });

        if (!response.ok) {
          const msg = await parseApiError(response, "Failed to update primary video");
          throw new Error(msg);
        }

        const updatedConfig: VideoModeConfig = {
          ...current,
          primaryVideo: { ...current.primaryVideo!, ...config },
          lastUpdated: new Date(),
        };
        setCurrentMode(updatedConfig);
        broadcastModeChange(updatedConfig);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to update primary video";
        setError(errorMessage);
        throw err;
      }
    },
    [broadcastModeChange]
  );

  // Update stream wall configuration
  const updateStreamWall = useCallback(
    async (config: Partial<StreamWallConfig>) => {
      try {
        setError(null);

        const current = currentModeRef.current;
        if (!current || current.mode !== "stream-wall") {
          throw new Error("Current mode is not stream wall");
        }

        const response = await fetch("/api/admin/stream-wall", {
          method: "PATCH",
          headers: getAuthHeaders(),
          body: JSON.stringify(config),
        });

        if (!response.ok) {
          const msg = await parseApiError(response, "Failed to update stream wall");
          throw new Error(msg);
        }

        const updatedConfig: VideoModeConfig = {
          ...current,
          streamWall: { ...current.streamWall!, ...config },
          lastUpdated: new Date(),
        };
        setCurrentMode(updatedConfig);
        broadcastModeChange(updatedConfig);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to update stream wall";
        setError(errorMessage);
        throw err;
      }
    },
    [broadcastModeChange]
  );

  // Get available layout templates
  const getAvailableLayouts = useCallback(async (): Promise<
    LayoutTemplate[]
  > => {
    try {
      const response = await fetch("/api/admin/layouts", {
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        // Fallback to default layouts if API fails
        console.warn("Failed to load layouts from API, using defaults");
        return DEFAULT_LAYOUTS;
      }

      const data: unknown = await response.json();
      if (isSuccessResponse(data) && (data as { layouts?: unknown }).layouts) {
        return (
          (data as unknown as { layouts: LayoutTemplate[] }).layouts ??
          DEFAULT_LAYOUTS
        );
      }
      return DEFAULT_LAYOUTS;
    } catch (err) {
      console.warn("Error loading layouts:", err);
      return DEFAULT_LAYOUTS;
    }
  }, []);

  // Refresh configuration
  const refreshConfig = useCallback(async () => {
    await loadCurrentMode();
  }, [loadCurrentMode]);

  // Load initial configuration
  useEffect(() => {
    loadCurrentMode();
  }, [loadCurrentMode]);

  // Set up real-time updates via WebSocket with polling fallback
  useEffect(() => {
    // Only run in browser environment
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    let ws: WebSocket | null = null;
    let pollInterval: NodeJS.Timeout | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let broadcastChannel: BroadcastChannel | null = null;

    const connectWebSocket = () => {
      try {
        const wsUrl = new URL(
          "/api/realtime/websocket",
          window.location.origin
        );
        wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";

        ws = new WebSocket(wsUrl.toString());

        ws.onopen = () => {
          console.log("Video mode WebSocket connected");
          // Subscribe to video mode updates
          ws?.send(
            JSON.stringify({
              type: "subscribe",
              topic: "video.mode",
            })
          );

          // Clear polling interval if WebSocket is working
          if (pollInterval) {
            clearInterval(pollInterval);
            pollInterval = null;
          }
        };

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            if (message.type === "video.mode.changed") {
              // Update current mode from WebSocket message
              setCurrentMode(message.payload);
            }
          } catch (error) {
            console.error("Error parsing WebSocket message:", error);
          }
        };

        ws.onclose = () => {
          console.log("Video mode WebSocket disconnected");
          ws = null;
          // Fallback to polling after WebSocket disconnects
          startPolling();

          // Attempt to reconnect after 5 seconds
          reconnectTimeout = setTimeout(connectWebSocket, 5000);
        };

        ws.onerror = (error) => {
          console.error("Video mode WebSocket error:", error);
        };
      } catch (error) {
        console.error("Failed to connect WebSocket:", error);
        // Fallback to polling
        startPolling();
      }
    };

    // Fallback polling mechanism
    const startPolling = () => {
      if (!pollInterval && !ws) {
        pollInterval = setInterval(() => {
          if (!document.hidden) {
            loadCurrentMode();
          }
        }, 30000); // Poll every 30 seconds as fallback
      }
    };

    // Handle visibility change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Pause updates when tab is hidden
        if (pollInterval) {
          clearInterval(pollInterval);
          pollInterval = null;
        }
      } else {
        // Resume updates when tab becomes visible
        if (!ws && !pollInterval) {
          startPolling();
        }
      }
    };

    // Set up BroadcastChannel for cross-tab communication
    if ("BroadcastChannel" in window) {
      broadcastChannel = new BroadcastChannel("video-mode-updates");
      broadcastChannel.onmessage = (event) => {
        if (event.data.type === "video.mode.changed") {
          setCurrentMode(event.data.payload);
        }
      };
    }

    // Start with WebSocket, fallback to polling if needed
    connectWebSocket();

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (ws) {
        ws.close();
      }
      if (pollInterval) {
        clearInterval(pollInterval);
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      if (broadcastChannel) {
        broadcastChannel.close();
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadCurrentMode]);

  return {
    currentMode,
    isLoading,
    error,
    switchMode,
    updatePrimaryVideo,
    updateStreamWall,
    getAvailableLayouts,
    refreshConfig,
  };
}

// Helper function to create default video mode config
export function createDefaultVideoModeConfig(
  mode: VideoDisplayMode
): VideoModeConfig {
  const baseConfig: VideoModeConfig = {
    mode,
    lastUpdated: new Date(),
  };

  if (mode === "primary" || mode === "stream-intake" || mode === "scheduler" || mode === "offline" || mode === "music-video") {
    baseConfig.primaryVideo = {
      streamUrl: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
      title: "UnTelevised Live",
      autoplay: true,
      controls: true,
      muted: false,
    };
  } else if (mode === "stream-wall") {
    const defaultLayout = DEFAULT_LAYOUTS[1] ?? DEFAULT_LAYOUTS[0];
    if (!defaultLayout) {
      throw new Error("No default layout templates available");
    }
    baseConfig.streamWall = {
      layoutTemplate: defaultLayout, // Default to 2x1 grid or fallback to first layout
      selectedStreams: [],
      showOverlays: true,
      overlayConfig: {
        showTitle: true,
        showStreamerName: true,
        showViewerCount: true,
        showStatus: true,
        position: "bottom-left",
        style: {
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          textColor: "#ffffff",
          fontSize: 12,
          padding: 8,
          borderRadius: 4,
          opacity: 0.9,
        },
      },
      compositeSettings: {
        outputResolution: "1920x1080",
        outputBitrate: 6000,
        outputFps: 30,
        audioMixing: "single",
        transitionEffects: false,
      },
    };
  }

  return baseConfig;
}
