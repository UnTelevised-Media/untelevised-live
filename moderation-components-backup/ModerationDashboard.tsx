"use client";

import { useState, useEffect } from "react";
import { useUserSafe } from "@/hooks/use-user-safe";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  Activity,
  Users,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  Clock,
  Shield,
} from "lucide-react";

interface ModerationStats {
  totalStreams: number;
  liveStreams: number;
  offlineStreams: number;
  errorStreams: number;
  totalViewers: number;
  streamsByType: Record<string, number>;
}

interface RecentActivity {
  id: string;
  type: string;
  message: string;
  timestamp: Date;
  user: string;
}

const ModerationDashboard = () => {
  const { isModerator, isAdmin } = useUserSafe();
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user has moderation access
  const canModerate = isModerator() ?? isAdmin();

  useEffect(() => {
    if (!canModerate) {
      setError("Insufficient permissions");
      setIsLoading(false);
      return;
    }

    fetchModerationData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchModerationData, 30000);
    return () => clearInterval(interval);
  }, [canModerate]);

  const fetchModerationData = async () => {
    try {
      setError(null);
      const response = await apiClient.getModerationData();

      if (response.success && response.data) {
        setStats(response.data.stats);
        setRecentActivity(response.data.recentActivity ?? []);
      } else {
        setError(response.error ?? "Failed to fetch moderation data");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
    } finally {
      setIsLoading(false);
    }
  };

  if (!canModerate) {
    return (
      <div className="bg-dark-800 rounded-lg p-8 text-center">
        <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-medium text-white mb-2">Access Denied</h2>
        <p className="text-gray-400">
          You need moderator permissions to access this dashboard.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-dark-800 rounded-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="loading-spinner w-8 h-8" />
          <span className="ml-3 text-gray-400">Loading moderation data...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-dark-800 rounded-lg p-6">
        <div className="text-center py-8">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">
            Error Loading Data
          </h3>
          <p className="text-gray-400 mb-4">{error}</p>
          <button
            onClick={fetchModerationData}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const getHealthColor = (healthy: number, total: number) => {
    const percentage = total > 0 ? (healthy / total) * 100 : 0;
    if (percentage >= 90) {
      return "text-green-400";
    }
    if (percentage >= 70) {
      return "text-yellow-400";
    }
    return "text-red-400";
  };

  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-medium text-white">System Overview</h2>
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <Clock className="w-4 h-4" />
          <span>Last updated: {new Date().toLocaleTimeString()}</span>
        </div>
      </div>

      {stats && (
        <>
          {/* Main stats grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            <StatCard
              title="Total Streams"
              value={stats.totalStreams}
              icon={Activity}
              color="text-blue-400"
            />

            <StatCard
              title="Live Streams"
              value={stats.liveStreams}
              icon={CheckCircle}
              color="text-green-400"
            />

            <StatCard
              title="Offline"
              value={stats.offlineStreams}
              icon={XCircle}
              color="text-gray-400"
            />

            <StatCard
              title="Errors"
              value={stats.errorStreams}
              icon={AlertTriangle}
              color="text-red-400"
            />

            <StatCard
              title="Total Viewers"
              value={stats.totalViewers.toLocaleString()}
              icon={Users}
              color="text-purple-400"
            />

            <StatCard
              title="Health Score"
              value={`${Math.round((stats.liveStreams / Math.max(stats.totalStreams, 1)) * 100)}%`}
              icon={TrendingUp}
              color={getHealthColor(stats.liveStreams, stats.totalStreams)}
            />
          </div>

          {/* Stream types breakdown */}
          <div className="mb-6">
            <h3 className="text-lg font-medium text-white mb-3">
              Stream Types
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(stats.streamsByType).map(([type, count]) => (
                <div key={type} className="bg-dark-700 rounded-lg p-3">
                  <div className="text-sm text-gray-400 capitalize">{type}</div>
                  <div className="text-xl font-semibold text-white">
                    {count}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Recent activity */}
      <div>
        <h3 className="text-lg font-medium text-white mb-3">Recent Activity</h3>
        <div className="space-y-2">
          {recentActivity.length > 0 ? (
            recentActivity.slice(0, 5).map((activity) => (
              <div
                key={activity.id}
                className="flex items-center space-x-3 p-3 bg-dark-700 rounded-lg"
              >
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    activity.type === "stream_created"
                      ? "bg-green-400"
                      : activity.type === "stream_updated"
                        ? "bg-blue-400"
                        : activity.type === "stream_error"
                          ? "bg-red-400"
                          : "bg-gray-400"
                  )}
                />

                <div className="flex-1">
                  <p className="text-sm text-white">{activity.message}</p>
                  <div className="flex items-center space-x-2 text-xs text-gray-400">
                    <span>by {activity.user}</span>
                    <span>•</span>
                    <span>
                      {new Date(activity.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-4 text-gray-400">
              No recent activity
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const StatCard = ({ title, value, icon: Icon, color }: StatCardProps) => {
  return (
    <div className="bg-dark-700 rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-400">{title}</span>
        <Icon className={cn("w-4 h-4", color)} />
      </div>
      <div className={cn("text-2xl font-semibold", color)}>{value}</div>
    </div>
  );
};

export default ModerationDashboard;
