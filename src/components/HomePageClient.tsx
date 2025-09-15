"use client";

import { useState, useEffect } from "react";
import { VideoDisplayManager } from "@/components/video/VideoDisplayManager";
import ChatPanel from "@/components/chat/ChatPanel";
import StreamControls from "@/components/stream/StreamControls";
import { OfflineFallback } from "@/components/video/OfflineFallback";
import { useVideoMode } from "@/hooks/useVideoMode";
import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

const HomePageClient = () => {
  const { currentMode: mode, error: videoModeError } = useVideoMode();
  const [connectionStatus, setConnectionStatus] = useState<
    "online" | "offline" | "checking"
  >("checking");
  const [retryCount, setRetryCount] = useState(0);

  // Monitor connection status
  useEffect(() => {
    // Only run in browser environment
    if (typeof window === "undefined" || typeof navigator === "undefined") {
      return;
    }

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
      {/* No connection status indicator - placeholder video serves as loading screen */}

      {/* Main layout - following anchor pattern */}
      <div className="flex flex-col lg:flex-row h-full max-h-[calc(100vh-8rem)] min-h-[calc(100vh-8rem)]">
        {/* Video content area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Stream controls - only show in stream wall mode */}
          {isStreamWallMode && <StreamControls />}

          {/* Video display - no loading skeleton, immediate fallback content */}
          <div className="flex-1 relative min-h-0">
            <VideoDisplayManager
              className="w-full h-full"
              showModeIndicator={!isPrimaryMode}
              allowModeSwitch={false}
            />
          </div>
        </div>

        {/* Chat sidebar - always visible with fixed dimensions */}
        <div className="w-full lg:w-80 flex-shrink-0 flex-grow-0 h-full max-h-[calc(100vh-8rem)] min-h-[calc(100vh-8rem)]">
          <ChatPanel />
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

export default HomePageClient;
