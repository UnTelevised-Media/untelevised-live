"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import {
  Shield,
  Ban,
  Clock,
  AlertTriangle,
  Activity,
  BarChart3,
  Calendar,
  RefreshCw,
  Flag,
} from "lucide-react";

interface ModerationDashboardProps {
  className?: string;
}

interface ModerationStats {
  totalActions: number;
  actionsToday: number;
  activeTimeouts: number;
  activeBans: number;
  pendingAppeals: number;
  pendingReports: number;
  actionsByType: Record<string, number>;
  topModerators: Array<{ userId: string; username: string; actionCount: number }>;
}

interface ActivityLog {
  id: string;
  type: string;
  message: string;
  timestamp: string;
  user: string;
}

const ModerationDashboard = ({ className }: ModerationDashboardProps) => {
  const { hasPermission } = useUser();
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month">(
    "today"
  );

  const canViewStats = hasPermission("moderation.log.view");

  useEffect(() => {
    if (canViewStats) {
      fetchModerationData();
    }
  }, [canViewStats, timeRange]);

  const fetchModerationData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/moderation", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
          data?: {
            totalModerationActions?: number;
            actionsToday?: number;
            activeTimeouts?: number;
            activeBans?: number;
            pendingAppeals?: number;
            actionsByType?: Record<string, number>;
            topModerators?: Array<{
              userId: string;
              username: string;
              actionCount: number;
            }>;
            recentActivity?: Array<ActivityLog>;
          };
        };
        if (result.success && result.data) {
          const d = result.data;
          setStats({
            totalActions: d.totalActions ?? d.totalModerationActions ?? 0,
            actionsToday: d.actionsToday ?? 0,
            activeTimeouts: d.activeTimeouts ?? 0,
            activeBans: d.activeBans ?? 0,
            pendingAppeals: d.pendingAppeals ?? 0,
            pendingReports: d.pendingReports ?? 0,
            actionsByType: d.actionsByType ?? {},
            topModerators: (d.topModerators ?? []).map((m: any) => ({
              userId: m.moderator_id ?? m.userId,
              username: m.moderator_username ?? m.username,
              actionCount: m.action_count ?? m.actionCount ?? 0,
            })),
          });
          setRecentActivity(d.recentActivity ?? []);
          setError(null);
        } else {
          setError((result as any).error ?? "Failed to fetch moderation data");
        }
      } else {
        setError("Failed to fetch moderation data");
      }
    } catch (err) {
      console.error("Error fetching moderation data:", err);
      setError("Failed to fetch moderation data");
    } finally {
      setIsLoading(false);
    }
  };

  const getActionTypeColor = (type: string): string => {
    switch (type) {
      case "user.ban":
        return "text-red-400";
      case "user.timeout":
        return "text-orange-400";
      case "user.warn":
        return "text-yellow-400";
      case "message.delete":
        return "text-blue-400";
      case "user.unban":
        return "text-green-400";
      default:
        return "text-slate-400";
    }
  };

  const formatActionType = (type: string): string => {
    return type
      .split(".")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  if (!canViewStats) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-black text-white mb-2">
            Access Denied
          </h3>
          <p className="text-slate-400">
            You don&apos;t have permission to view moderation statistics.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-untele" />
          <p className="text-slate-400">Loading moderation data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-slate-950 border border-slate-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-untele" />
          <h3 className="text-xl font-black text-white">
            Moderation Dashboard
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
            className="px-3 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:border-untele/60"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button
            onClick={fetchModerationData}
            className="p-2 text-slate-400 hover:text-white transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-6 border-b border-slate-700">
          <div className="bg-untele/10 border border-untele/30 rounded-lg p-3">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-untele mr-2" />
              <p className="text-untele">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      {stats && (
        <div className="p-6 border-b border-slate-700">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-900/20 rounded-lg mx-auto mb-2">
                <Activity className="w-6 h-6 text-blue-400" />
              </div>
              <div className="text-2xl font-black text-white">
                {stats.totalActions}
              </div>
              <div className="text-sm text-slate-400">Total Actions</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-green-900/20 rounded-lg mx-auto mb-2">
                <Calendar className="w-6 h-6 text-green-400" />
              </div>
              <div className="text-2xl font-black text-white">
                {stats.actionsToday}
              </div>
              <div className="text-sm text-slate-400">Today</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-orange-900/20 rounded-lg mx-auto mb-2">
                <Clock className="w-6 h-6 text-orange-400" />
              </div>
              <div className="text-2xl font-black text-white">
                {stats.activeTimeouts}
              </div>
              <div className="text-sm text-slate-400">Active Timeouts</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-red-900/20 rounded-lg mx-auto mb-2">
                <Ban className="w-6 h-6 text-red-400" />
              </div>
              <div className="text-2xl font-black text-white">
                {stats.activeBans}
              </div>
              <div className="text-sm text-slate-400">Active Bans</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-yellow-900/20 rounded-lg mx-auto mb-2">
                <AlertTriangle className="w-6 h-6 text-yellow-400" />
              </div>
              <div className="text-2xl font-black text-white">{stats.pendingAppeals}</div>
              <div className="text-sm text-slate-400">Pending Appeals</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-amber-900/20 rounded-lg mx-auto mb-2">
                <Flag className="w-6 h-6 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-white">{stats.pendingReports}</div>
              <div className="text-sm text-slate-400">Pending Reports</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
        {/* Actions by Type */}
        {stats && Object.keys(stats.actionsByType).length > 0 && (
          <div>
            <h4 className="text-lg font-black text-white mb-4">
              Actions by Type
            </h4>
            <div className="space-y-3">
              {Object.entries(stats.actionsByType)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <span className={cn("text-sm", getActionTypeColor(type))}>
                      {formatActionType(type)}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-900 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full"
                          style={{
                            width: `${Math.min(100, (count / Math.max(...Object.values(stats.actionsByType))) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-white font-medium w-8 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Top Moderators */}
        {stats && stats.topModerators.length > 0 && (
          <div>
            <h4 className="text-lg font-black text-white mb-4">
              Top Moderators
            </h4>
            <div className="space-y-3">
              {stats.topModerators.slice(0, 5).map((moderator, index) => (
                <div
                  key={moderator.userId}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-6 h-6 bg-blue-900/20 rounded text-xs text-blue-400 font-medium">
                      {index + 1}
                    </div>
                    <span className="text-sm text-white">
                      {moderator.username}
                    </span>
                  </div>
                  <span className="text-sm text-slate-400">
                    {moderator.actionCount} actions
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <div className="p-6 border-t border-slate-700">
          <h4 className="text-lg font-black text-white mb-4">
            Recent Activity
          </h4>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {recentActivity.slice(0, 10).map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 p-3 bg-slate-900/50 rounded"
              >
                <div className="flex items-center justify-center w-8 h-8 bg-blue-900/20 rounded-full flex-shrink-0">
                  <Activity className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white">{activity.message}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-400">
                      by {activity.user}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(activity.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ModerationDashboard;
