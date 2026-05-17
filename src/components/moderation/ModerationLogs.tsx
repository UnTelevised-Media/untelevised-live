"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { ModerationLog } from "@/types";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  Ban,
  Clock,
  MessageSquareX,
  Shield,
  User,
  Calendar,
  RefreshCw,
  Filter,
  Search,
  Download,
  Eye,
} from "lucide-react";

interface ModerationLogsProps {
  className?: string;
}

const ModerationLogs = ({ className }: ModerationLogsProps) => {
  const { hasPermission } = useUser();
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month">(
    "today"
  );

  const canViewLogs = hasPermission("moderation.log.view");

  useEffect(() => {
    if (canViewLogs) {
      fetchLogs();
    }
  }, [canViewLogs, filterType, timeRange]);

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        type: filterType,
        timeRange,
        limit: "50",
      });

      const response = await fetch(`/api/moderation/logs?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
        },
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          data?: ModerationLog[];
          error?: string;
        };
        if (result.success) {
          setLogs(result.data ?? []);
          setError(null);
        } else {
          setError(result.error ?? "Failed to fetch logs");
        }
      } else {
        setError("Failed to fetch logs");
      }
    } catch (err) {
      console.error("Error fetching logs:", err);
      setError("Failed to fetch logs");
    } finally {
      setIsLoading(false);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case "user.ban":
        return <Ban className="w-4 h-4 text-red-400" />;
      case "user.timeout":
        return <Clock className="w-4 h-4 text-orange-400" />;
      case "user.warn":
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case "message.delete":
        return <MessageSquareX className="w-4 h-4 text-blue-400" />;
      case "user.unban":
        return <Shield className="w-4 h-4 text-green-400" />;
      default:
        return <Activity className="w-4 h-4 text-gray-400" />;
    }
  };

  const getActionColor = (action: string): string => {
    switch (action) {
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
        return "text-gray-400";
    }
  };

  const formatActionType = (action: string): string => {
    return action
      .split(".")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const filteredLogs = logs.filter((log) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        log.targetUsername?.toLowerCase().includes(searchLower) ||
        log.moderatorUsername.toLowerCase().includes(searchLower) ||
        log.reason?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  const exportLogs = () => {
    const csvContent = [
      ["Timestamp", "Action", "Moderator", "Target", "Reason", "Duration"].join(
        ","
      ),
      ...filteredLogs.map((log) =>
        [
          new Date(log.timestamp).toISOString(),
          log.action,
          log.moderatorUsername,
          log.targetUsername ?? "",
          log.reason ?? "",
          log.duration ? `${log.duration}m` : "",
        ]
          .map((field) => `"${field}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `moderation-logs-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!canViewLogs) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            Access Denied
          </h3>
          <p className="text-gray-400">
            You don&apos;t have permission to view moderation logs.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-500" />
          <p className="text-gray-400">Loading moderation logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-gray-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <Eye className="w-6 h-6 text-blue-500" />
          <h3 className="text-xl font-semibold text-white">Moderation Logs</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportLogs}
            className="flex items-center gap-2 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors"
            title="Export Logs"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={fetchLogs}
            className="p-2 text-gray-400 hover:text-white transition-colors"
            title="Refresh Logs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-6 border-b border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Actions</option>
            <option value="user.ban">Bans</option>
            <option value="user.timeout">Timeouts</option>
            <option value="user.warn">Warnings</option>
            <option value="message.delete">Message Deletions</option>
            <option value="user.unban">Unbans</option>
          </select>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
            className="px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-6 border-b border-gray-700">
          <div className="bg-red-900/20 border border-red-700 rounded p-3">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-400 mr-2" />
              <p className="text-red-400">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Logs List */}
      <div className="p-6">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8">
            <Eye className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No moderation logs found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="bg-gray-700/50 rounded-lg p-4 border border-gray-600"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-gray-600 rounded-full flex-shrink-0">
                      {getActionIcon(log.action.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={cn(
                            "font-medium",
                            getActionColor(log.action.type)
                          )}
                        >
                          {formatActionType(log.action.type)}
                        </span>
                        {log.duration && (
                          <span className="text-xs bg-gray-600 px-2 py-1 rounded">
                            {log.duration}m
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-300">
                        <span className="text-blue-400">
                          {log.moderatorUsername}
                        </span>
                        {log.targetUsername && (
                          <>
                            {" "}
                            acted on{" "}
                            <span className="text-yellow-400">
                              {log.targetUsername}
                            </span>
                          </>
                        )}
                      </p>
                      {log.reason && (
                        <p className="text-sm text-gray-400 mt-1">
                          Reason: {log.reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModerationLogs;
