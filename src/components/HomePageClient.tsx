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

  useEffect(() => {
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

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    window.location.reload();
  };

  if (videoModeError && connectionStatus === "offline") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center text-white max-w-md mx-4">
          <div className="w-20 h-20 bg-untele/10 border border-untele/30 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-untele" />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-widest mb-3">
            Connection Error
          </h1>
          <p className="text-slate-300 mb-8 leading-relaxed">
            Unable to connect to the video system. Please check your connection
            and try again.
          </p>
          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="w-full px-6 py-3 bg-untele hover:bg-red-700 text-white transition-all font-black uppercase tracking-widest text-xs"
            >
              Retry Connection
            </button>
            <p className="text-xs text-slate-500">Error: {videoModeError}</p>
          </div>
        </div>
      </div>
    );
  }

  if (connectionStatus === "offline") {
    return (
      <div className="min-h-screen bg-black">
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

  // stream-wall is the only mode that uses the padded container layout
  const isStreamWallMode = mode?.mode === "stream-wall";
  const isFullscreen = !isStreamWallMode;

  return (
    <div
      className={cn(
        "min-h-screen bg-black text-white transition-all duration-300",
        isFullscreen ? "p-0" : "container mx-auto px-4 py-4"
      )}
    >
      <div className="flex flex-col lg:flex-row h-full max-h-[calc(100vh-4rem)] min-h-[calc(100vh-4rem)]">
        {/* Video content */}
        <div className="flex-1 flex flex-col min-w-0">
          {isStreamWallMode && <StreamControls />}
          <div className="flex-1 relative min-h-0">
            <VideoDisplayManager
              className="w-full h-full"
              showModeIndicator={isStreamWallMode}
              allowModeSwitch={false}
            />
          </div>
        </div>

        {/* Chat sidebar */}
        <div className="w-full lg:w-80 flex-shrink-0 flex-grow-0 h-full max-h-[calc(100vh-4rem)] min-h-[calc(100vh-4rem)]">
          <ChatPanel />
        </div>
      </div>

      {process.env.NODE_ENV === "development" && (
        <div className="fixed bottom-4 left-4 z-50 glass-dark text-white px-3 py-2 text-xs border border-slate-700">
          Mode: {mode?.mode ?? "unknown"} | Retry: {retryCount}
        </div>
      )}
    </div>
  );
};

export default HomePageClient;
