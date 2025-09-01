import { Suspense } from "react";
import { VideoDisplayManager } from "@/components/video/VideoDisplayManager";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { StreamControls } from "@/components/stream/StreamControls";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-6 h-full bg-gray-900 text-white">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full min-h-[calc(100vh-8rem)]">
        {/* Main streaming area */}
        <div className="lg:col-span-3 space-y-4">
          {/* Stream controls */}
          <Suspense fallback={<div className="h-12 loading-pulse" />}>
            <StreamControls />
          </Suspense>

          {/* Video display - dynamically switches between primary video and stream wall */}
          <Suspense fallback={<StreamGridSkeleton />}>
            <VideoDisplayManager
              className="flex-1"
              showModeIndicator={true}
              allowModeSwitch={false} // Only allow mode switching in admin dashboard
            />
          </Suspense>
        </div>

        {/* Chat sidebar */}
        <div className="lg:col-span-1">
          <Suspense fallback={<ChatSkeleton />}>
            <ChatPanel />
          </Suspense>
        </div>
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
