"use client";

import { Suspense, useState, useEffect } from "react";
import { VideoDisplayManager } from "@/components/video/VideoDisplayManager";
import ChatPanel from "@/components/chat/ChatPanel";
import StreamControls from "@/components/stream/StreamControls";

import { OfflineFallback } from "@/components/video/OfflineFallback";
import { useVideoMode } from "@/hooks/useVideoMode";
import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

const HomePage = () => {
  const { currentMode: mode, error: videoModeError } = useVideoMode();
  const [connectionStatus, setConnectionStatus] = useState<
    "online" | "offline" | "checking"
  >("checking");
  const [retryCount, setRetryCount] = useState(0);

  // Monitor connection status
  useEffect(() => {
    const checkConnection = () => {
      setConnectionStatus(navigator.onLine ? "online" : "offline");
    };

    checkConnection();
    window.addEventListener("online", checkConnection);
    window.addEventListener("offline", checkConnection);

    return () => {
      window.removeEventListener("online", checkConnection);
      window.removeEventListener("offline", checkConnection);
    };
  }, []);

  // Handle retry functionality
  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    window.location.reload();
  };

  // Only show critical error state for connection issues, not loading states
  if (videoModeError && connectionStatus === "offline") {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white max-w-md mx-4">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Connection Error</h1>
          <p className="text-gray-400 mb-6">
            Unable to connect to the video system. Please check your connection
            and try again.
          </p>
          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="w-full px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
            >
              Retry Connection
            </button>
            <p className="text-xs text-gray-500">Error: {videoModeError}</p>
          </div>
        </div>
      </div>
    );
  }

  // Offline state with enhanced fallback
  if (connectionStatus === "offline") {
    return (
      <div className="min-h-screen bg-gray-900">
        <OfflineFallback
          className="w-full h-screen"
          backgroundVideoPath="/Static-Loop.mp4"
          overlayImagePath="/youtube.png"
          onRetry={handleRetry}
          showSubmitButton={true}
          submitButtonText="Submit Streams"
          submitButtonLink="/submit"
        />
      </div>
    );
  }

  // Determine layout based on video mode
  const isPrimaryMode = mode?.mode === "primary";
  const isStreamWallMode = mode?.mode === "stream-wall";

  return (
    <div
      className={cn(
        "min-h-screen bg-gray-900 text-white transition-all duration-300",
        isPrimaryMode ? "p-0" : "container mx-auto px-4 py-6"
      )}
    >
      {/* Connection status indicator */}
      {connectionStatus === "checking" && (
        <div className="fixed top-4 right-4 z-50 bg-yellow-600/90 text-white px-3 py-2 rounded-lg text-sm flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
          <span>Checking connection...</span>
        </div>
      )}

      {/* Main layout - following anchor pattern */}
      <div className="flex flex-col lg:flex-row h-full max-h-[calc(100vh-8rem)] min-h-[calc(100vh-8rem)]">
        {/* Video content area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Stream controls - only show in stream wall mode */}
          {isStreamWallMode && (
            <Suspense
              fallback={<div className="h-12 loading-pulse flex-shrink-0" />}
            >
              <StreamControls />
            </Suspense>
          )}

          {/* Video display */}
          <div className="flex-1 relative min-h-0">
            <Suspense
              fallback={
                isPrimaryMode ? (
                  <PrimaryVideoSkeleton mode={mode} />
                ) : (
                  <StreamGridSkeleton mode={mode} />
                )
              }
            >
              <VideoDisplayManager
                className="w-full h-full"
                showModeIndicator={!isPrimaryMode}
                allowModeSwitch={false}
              />
            </Suspense>
          </div>
        </div>

        {/* Chat sidebar - always visible with fixed dimensions */}
        <div className="w-full lg:w-80 flex-shrink-0 flex-grow-0 h-full max-h-[calc(100vh-8rem)] min-h-[calc(100vh-8rem)]">
          <Suspense fallback={<ChatSkeleton />}>
            <ChatPanel />
          </Suspense>
        </div>
      </div>

      {/* Mode indicator (for debugging/admin) */}
      {process.env.NODE_ENV === "development" && (
        <div className="fixed bottom-4 left-4 z-50 bg-black/80 text-white px-3 py-2 rounded-lg text-xs">
          Mode: {mode?.mode ?? "unknown"} | Retry: {retryCount}
        </div>
      )}
    </div>
  );
};

const PrimaryVideoSkeleton = ({ mode: _mode }: { mode: unknown }) => {
  return (
    <div className="absolute inset-0 w-full h-full bg-gray-800 rounded-lg overflow-hidden">
      {/* Video placeholder with aspect ratio */}
      <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-800 relative">
        {/* Shimmer effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-600/20 to-transparent animate-pulse" />

        {/* Minimal loading indicator */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white/80">
            <div className="w-12 h-12 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium">Loading Video</p>
          </div>
        </div>

        {/* Mock video controls overlay */}
        <div className="absolute bottom-4 left-4 right-4">
          <div className="bg-black/40 rounded-lg p-3 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-600/50 rounded-full" />
                <div className="w-16 h-2 bg-gray-600/50 rounded" />
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-gray-600/50 rounded" />
                <div className="w-6 h-6 bg-gray-600/50 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StreamGridSkeleton = ({ mode }: { mode: unknown }) => {
  const gridSize =
    (mode as { streamWall?: { layoutTemplate?: { cells?: unknown[] } } })
      ?.streamWall?.layoutTemplate?.cells?.length ?? 4;
  return (
    <div className="absolute inset-0 w-full h-full p-4">
      <div className="stream-grid-2x2 w-full h-full">
        {Array.from({ length: gridSize }).map((_, i) => (
          <div
            key={i}
            className="stream-cell bg-gradient-to-br from-gray-700 to-gray-800 relative overflow-hidden"
          >
            {/* Shimmer effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-600/20 to-transparent animate-pulse" />

            {/* Stream placeholder content */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-white/70">
                <div className="w-8 h-8 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs font-medium">Stream {i + 1}</p>
              </div>
            </div>

            {/* Mock stream overlay */}
            <div className="absolute top-2 left-2 bg-black/40 rounded px-2 py-1">
              <div className="w-12 h-3 bg-gray-600/50 rounded" />
            </div>
            <div className="absolute top-2 right-2 bg-red-600/40 rounded px-2 py-1">
              <div className="w-8 h-3 bg-red-500/50 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ChatSkeleton = () => {
  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-8rem)] min-h-[calc(100vh-8rem)] bg-dark-900 rounded-lg border border-dark-700">
      {/* Chat header skeleton - matches ChatPanel header exactly */}
      <div className="flex items-center justify-between p-4 border-b border-dark-700 flex-shrink-0">
        <div className="flex items-center space-x-2">
          <div className="h-6 w-24 loading-pulse rounded" />
          <div className="w-2 h-2 rounded-full loading-pulse" />
        </div>
        <div className="flex items-center space-x-4">
          {/* Active Chatters skeleton */}
          <div className="flex items-center space-x-1">
            <div className="w-4 h-4 loading-pulse rounded" />
            <div className="h-4 w-6 loading-pulse rounded" />
          </div>
          {/* Total Viewers skeleton */}
          <div className="flex items-center space-x-1">
            <div className="w-4 h-4 loading-pulse rounded" />
            <div className="h-4 w-8 loading-pulse rounded" />
          </div>
          <div className="w-4 h-4 loading-pulse rounded" />
        </div>
      </div>

      {/* Messages area skeleton - matches ChatPanel messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0 scroll-smooth">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex space-x-2">
            <div className="w-8 h-8 rounded-full loading-pulse flex-shrink-0" />
            <div className="flex-1 space-y-1 min-w-0">
              <div className="h-4 w-20 loading-pulse rounded" />
              <div className="h-4 w-full loading-pulse rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Chat input skeleton - matches ChatPanel input area */}
      <div className="border-t border-dark-700 p-4 flex-shrink-0">
        <div className="flex space-x-2">
          <div className="flex-1 h-10 loading-pulse rounded-lg" />
          <div className="w-12 h-10 loading-pulse rounded-lg" />
        </div>
      </div>
    </div>
  );
};

export default HomePage;
