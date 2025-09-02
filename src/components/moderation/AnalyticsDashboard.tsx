"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Eye,
  MessageCircle,
  Clock,
  Activity,
  Calendar,
} from "lucide-react";

interface AnalyticsData {
  viewerMetrics: {
    concurrent: number;
    peak: number;
    total: number;
    averageWatchTime: number;
    bounceRate: number;
  };
  chatMetrics: {
    totalMessages: number;
    activeUsers: number;
    messagesPerMinute: number;
    averageMessageLength: number;
  };
  streamMetrics: {
    totalStreams: number;
    liveStreams: number;
    averageUptime: number;
    totalWatchTime: number;
  };
  trends: {
    viewerGrowth: number;
    chatActivity: number;
    streamHealth: number;
  };
}

export const AnalyticsDashboard = () => {
  const { isModerator, isAdmin } = useUser();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [timeRange, setTimeRange] = useState<"1h" | "24h" | "7d" | "30d">(
    "24h"
  );
  const [isLoading, setIsLoading] = useState(true);

  const canViewAnalytics = isModerator() ?? isAdmin();

  useEffect(() => {
    if (!canViewAnalytics) {
      setIsLoading(false);
      return;
    }

    fetchAnalytics();

    // Refresh analytics every 60 seconds
    const interval = setInterval(fetchAnalytics, 60000);
    return () => clearInterval(interval);
  }, [canViewAnalytics, timeRange]);

  const fetchAnalytics = async () => {
    try {
      // Mock analytics data - in production, this would come from your analytics service
      const mockData: AnalyticsData = {
        viewerMetrics: {
          concurrent: Math.floor(Math.random() * 500) + 100,
          peak: Math.floor(Math.random() * 1000) + 500,
          total: Math.floor(Math.random() * 10000) + 5000,
          averageWatchTime: Math.floor(Math.random() * 30) + 15, // minutes
          bounceRate: Math.random() * 0.3 + 0.1, // 10-40%
        },
        chatMetrics: {
          totalMessages: Math.floor(Math.random() * 5000) + 1000,
          activeUsers: Math.floor(Math.random() * 200) + 50,
          messagesPerMinute: Math.floor(Math.random() * 50) + 10,
          averageMessageLength: Math.floor(Math.random() * 30) + 20,
        },
        streamMetrics: {
          totalStreams: Math.floor(Math.random() * 10) + 5,
          liveStreams: Math.floor(Math.random() * 5) + 2,
          averageUptime: Math.random() * 0.3 + 0.7, // 70-100%
          totalWatchTime: Math.floor(Math.random() * 1000) + 500, // hours
        },
        trends: {
          viewerGrowth: (Math.random() - 0.5) * 0.4, // -20% to +20%
          chatActivity: (Math.random() - 0.5) * 0.6, // -30% to +30%
          streamHealth: (Math.random() - 0.5) * 0.2, // -10% to +10%
        },
      };

      setAnalytics(mockData);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatPercentage = (value: number) => {
    const sign = value >= 0 ? "+" : "";
    return `${sign}${(value * 100).toFixed(1)}%`;
  };

  const getTrendColor = (value: number) => {
    if (value > 0.05) {
      return "text-green-400";
    }
    if (value < -0.05) {
      return "text-red-400";
    }
    return "text-gray-400";
  };

  const getTrendIcon = (value: number) => {
    if (value > 0.05) {
      return TrendingUp;
    }
    if (value < -0.05) {
      return TrendingDown;
    }
    return Activity;
  };

  if (!canViewAnalytics) {
    return (
      <div className="bg-dark-800 rounded-lg p-6 text-center">
        <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">Analytics require moderator permissions</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-dark-800 rounded-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="loading-spinner w-6 h-6" />
          <span className="ml-3 text-gray-400">Loading analytics...</span>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="bg-dark-800 rounded-lg p-6 text-center">
        <p className="text-gray-400">Failed to load analytics data</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-medium text-white">Analytics</h2>

        {/* Time range selector */}
        <div className="flex bg-dark-700 rounded-lg p-1">
          {(["1h", "24h", "7d", "30d"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded transition-colors",
                timeRange === range
                  ? "bg-primary-600 text-white"
                  : "text-gray-400 hover:text-white"
              )}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <MetricCard
          title="Concurrent Viewers"
          value={analytics.viewerMetrics.concurrent.toLocaleString()}
          trend={analytics.trends.viewerGrowth}
          icon={Eye}
        />

        <MetricCard
          title="Chat Activity"
          value={`${analytics.chatMetrics.messagesPerMinute}/min`}
          trend={analytics.trends.chatActivity}
          icon={MessageCircle}
        />

        <MetricCard
          title="Stream Health"
          value={`${(analytics.streamMetrics.averageUptime * 100).toFixed(0)}%`}
          trend={analytics.trends.streamHealth}
          icon={Activity}
        />

        <MetricCard
          title="Avg. Watch Time"
          value={formatDuration(analytics.viewerMetrics.averageWatchTime)}
          trend={0}
          icon={Clock}
        />
      </div>

      {/* Detailed metrics */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-medium text-gray-300 mb-2">
            Viewer Metrics
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Peak Viewers:</span>
              <span className="text-white">
                {analytics.viewerMetrics.peak.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Total Views:</span>
              <span className="text-white">
                {analytics.viewerMetrics.total.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Bounce Rate:</span>
              <span className="text-white">
                {(analytics.viewerMetrics.bounceRate * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Watch Time:</span>
              <span className="text-white">
                {analytics.streamMetrics.totalWatchTime}h
              </span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-300 mb-2">
            Chat Metrics
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Total Messages:</span>
              <span className="text-white">
                {analytics.chatMetrics.totalMessages.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Active Users:</span>
              <span className="text-white">
                {analytics.chatMetrics.activeUsers}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Avg. Length:</span>
              <span className="text-white">
                {analytics.chatMetrics.averageMessageLength} chars
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Activity:</span>
              <span className="text-white">
                {analytics.chatMetrics.messagesPerMinute}/min
              </span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-300 mb-2">
            Stream Status
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Total Streams:</span>
              <span className="text-white">
                {analytics.streamMetrics.totalStreams}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Live Now:</span>
              <span className="text-green-400">
                {analytics.streamMetrics.liveStreams}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Uptime:</span>
              <span className="text-white">
                {(analytics.streamMetrics.averageUptime * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Health:</span>
              <span className={getTrendColor(analytics.trends.streamHealth)}>
                {analytics.trends.streamHealth > 0 ? "Good" : "Fair"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MetricCardProps {
  title: string;
  value: string;
  trend: number;
  icon: React.ComponentType<{ className?: string }>;
}

const MetricCard = ({ title, value, trend, icon: Icon }: MetricCardProps) => {
  const TrendIcon =
    trend > 0.05 ? TrendingUp : trend < -0.05 ? TrendingDown : Activity;
  const trendColor =
    trend > 0.05
      ? "text-green-400"
      : trend < -0.05
        ? "text-red-400"
        : "text-gray-400";

  return (
    <div className="bg-dark-700 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <Icon className="w-4 h-4 text-gray-400" />
        {trend !== 0 && (
          <div className={cn("flex items-center space-x-1", trendColor)}>
            <TrendIcon className="w-3 h-3" />
            <span className="text-xs">{Math.abs(trend * 100).toFixed(0)}%</span>
          </div>
        )}
      </div>
      <div className="text-lg font-semibold text-white mb-1">{value}</div>
      <div className="text-xs text-gray-400">{title}</div>
    </div>
  );
};
