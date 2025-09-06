import { Suspense } from "react";
import ModerationDashboard from "@/components/moderation/ModerationDashboard";
import StreamMonitor from "@/components/moderation/StreamMonitor";
import ChatModeration from "@/components/moderation/ChatModeration";
import AnalyticsDashboard from "@/components/moderation/AnalyticsDashboard";

// Force dynamic rendering since this page requires authentication context
export const dynamic = "force-dynamic";
const ModerationPage = () => {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">
          Moderation Dashboard
        </h1>
        <p className="text-gray-400">
          Monitor and manage streams, chat, and community activity
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main dashboard */}
        <div className="xl:col-span-2 space-y-6">
          <Suspense fallback={<DashboardSkeleton />}>
            <ModerationDashboard />
          </Suspense>

          <Suspense fallback={<StreamMonitorSkeleton />}>
            <StreamMonitor />
          </Suspense>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Suspense fallback={<ChatModerationSkeleton />}>
            <ChatModeration />
          </Suspense>

          <Suspense fallback={<AnalyticsSkeleton />}>
            <AnalyticsDashboard />
          </Suspense>
        </div>
      </div>
    </div>
  );
};

const DashboardSkeleton = () => {
  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="h-6 w-48 bg-dark-600 rounded mb-4" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-dark-700 rounded-lg p-4">
            <div className="h-4 w-24 bg-dark-600 rounded mb-2" />
            <div className="h-8 w-16 bg-dark-600 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};

const StreamMonitorSkeleton = () => {
  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="h-6 w-32 bg-dark-600 rounded mb-4" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center space-x-4 p-3 bg-dark-700 rounded-lg"
          >
            <div className="w-16 h-10 bg-dark-600 rounded" />
            <div className="flex-1">
              <div className="h-4 w-48 bg-dark-600 rounded mb-1" />
              <div className="h-3 w-32 bg-dark-600 rounded" />
            </div>
            <div className="w-20 h-8 bg-dark-600 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};

const ChatModerationSkeleton = () => {
  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="h-6 w-32 bg-dark-600 rounded mb-4" />
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-dark-600 rounded-full" />
            <div className="flex-1">
              <div className="h-3 w-20 bg-dark-600 rounded mb-1" />
              <div className="h-4 w-full bg-dark-600 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AnalyticsSkeleton = () => {
  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="h-6 w-24 bg-dark-600 rounded mb-4" />
      <div className="space-y-4">
        <div className="h-32 bg-dark-600 rounded" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-dark-700 rounded p-3">
              <div className="h-3 w-16 bg-dark-600 rounded mb-2" />
              <div className="h-6 w-12 bg-dark-600 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ModerationPage;
