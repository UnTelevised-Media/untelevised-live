"use client";

import { useState, useEffect, useCallback } from "react";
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
  Calendar,
  RefreshCw,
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

  const fetchLogs = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        type: filterType,
        timeRange,
        limit: "50",
      });

      const response = await fetch(`/api/moderation/logs?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("authToken")}` },
      });

      if (response.ok) {
        const result = await response.json() as { success?: boolean; data?: unknown[]; error?: string };
        if (result.success) {
          // Normalise API shape to the ModerationLog type the component expects
          const mapped = (result.data ?? []).map((e: any) => ({
            id: e.id,
            action: e.action ?? { type: e.type },
            targetUsername: e.targetUsername ?? e.target_username ?? null,
            moderatorUsername: e.moderatorUsername ?? e.moderator_username ?? "",
            reason: e.reason ?? null,
            duration: e.duration ?? null,
            timestamp: e.timestamp ?? e.created_at,
          })) as ModerationLog[];
          setLogs(mapped);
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
  }, [filterType, timeRange]);

  useEffect(() => {
    if (canViewLogs) {
      fetchLogs();
    }
  }, [canViewLogs, fetchLogs]);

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
        return <Activity className="w-4 h-4 text-slate-400" />;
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
        return "text-slate-400";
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
        (log.targetUsername?.toLowerCase().includes(searchLower) ?? false) ||
        log.moderatorUsername.toLowerCase().includes(searchLower) ||
        (log.reason?.toLowerCase().includes(searchLower) ?? false)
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
      <div className={cn("bg-slate-950 border border-slate-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-black text-white mb-2">
            Access Denied
          </h3>
          <p className="text-slate-400">
            You don&apos;t have permission to view moderation logs.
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
          <p className="text-slate-400">Loading moderation logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-slate-950 border border-slate-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <Eye className="w-6 h-6 text-untele" />
          <h3 className="text-xl font-black text-white">Moderation Logs</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportLogs}
            className="flex items-center gap-2 px-3 py-1 bg-untele hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
            title="Export Logs"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={fetchLogs}
            className="p-2 text-slate-400 hover:text-white transition-colors"
            title="Refresh Logs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-6 border-b border-slate-700">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-untele/60"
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
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-untele/60"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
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

      {/* Logs List */}
      <div className="p-6">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8">
            <Eye className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No moderation logs found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="bg-slate-900/50 rounded-lg p-4 border border-slate-700"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-slate-800 rounded-full flex-shrink-0">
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
                          <span className="text-xs bg-slate-800 px-2 py-1 rounded">
                            {log.duration}m
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-300">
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
                        <p className="text-sm text-slate-400 mt-1">
                          Reason: {log.reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1">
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
