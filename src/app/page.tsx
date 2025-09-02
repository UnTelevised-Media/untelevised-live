"use client";

import { Suspense, useState, useEffect } from "react";
import { VideoDisplayManager } from "@/components/video/VideoDisplayManager";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { StreamControls } from "@/components/stream/StreamControls";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { OfflineFallback } from "@/components/video/OfflineFallback";
import { useVideoMode } from "@/hooks/useVideoMode";
import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

export default function HomePage() {
  const { currentMode: mode, isLoading, error } = useVideoMode();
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

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <LoadingSpinner className="w-12 h-12 mx-auto mb-4" />
          <p className="text-lg">Loading UnTelevised Live...</p>
          <p className="text-sm text-gray-400 mt-2">
            Initializing video display system
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white max-w-md mx-4">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">System Error</h1>
          <p className="text-gray-400 mb-6">
            Unable to initialize the video display system. Please try again.
          </p>
          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="w-full px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
            >
              Retry Connection
            </button>
            <p className="text-xs text-gray-500">Error: {error}</p>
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
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          <span>Checking connection...</span>
        </div>
      )}

      {/* Main layout - following anchor pattern */}
      <div className="flex flex-col lg:flex-row h-full min-h-[calc(100vh-8rem)]">
        {/* Video content area */}
        <div className="flex-1 flex flex-col">
          {/* Stream controls - only show in stream wall mode */}
          {isStreamWallMode && (
            <Suspense fallback={<div className="h-12 loading-pulse" />}>
              <StreamControls />
            </Suspense>
          )}

          {/* Video display */}
          <div className="flex-1 relative">
            <Suspense
              fallback={
                isPrimaryMode ? (
                  <PrimaryVideoSkeleton />
                ) : (
                  <StreamGridSkeleton />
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

        {/* Chat sidebar - always visible */}
        <div className="w-full lg:w-80 flex-shrink-0">
          <Suspense fallback={<ChatSkeleton />}>
            <ChatPanel />
          </Suspense>
        </div>
      </div>

      {/* Mode indicator (for debugging/admin) */}
      {process.env.NODE_ENV === "development" && (
        <div className="fixed bottom-4 left-4 z-50 bg-black/80 text-white px-3 py-2 rounded-lg text-xs">
          Mode: {mode?.mode || "unknown"} | Retry: {retryCount}
        </div>
      )}
    </div>
  );
}

function PrimaryVideoSkeleton() {
  return (
    <div className="w-full h-full bg-gray-800 flex items-center justify-center">
      <div className="text-center text-white">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-500 mx-auto mb-4"></div>
        <p className="text-lg">Loading Primary Video...</p>
        <p className="text-sm text-gray-400 mt-2">Initializing video stream</p>
      </div>
    </div>
  );
}

function StreamGridSkeleton() {
  return (
    <div className="stream-grid-2x2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="stream-cell">
          <div className="w-full h-full loading-pulse" />
        </div>
      ))}
    </div>
  );
}

function ChatSkeleton() {
  return (
    <div className="chat-container h-full">
      <div className="p-4 border-b border-dark-700">
        <div className="h-6 w-24 loading-pulse" />
      </div>
      <div className="flex-1 p-4 space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex space-x-2">
            <div className="w-8 h-8 rounded-full loading-pulse" />
            <div className="flex-1 space-y-1">
              <div className="h-4 w-20 loading-pulse" />
              <div className="h-4 w-full loading-pulse" />
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 border-t border-dark-700">
        <div className="h-10 w-full loading-pulse rounded-md" />
      </div>
    </div>
  );
}
