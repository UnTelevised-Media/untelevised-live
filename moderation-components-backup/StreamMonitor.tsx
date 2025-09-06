"use client";

import { useState, useEffect } from "react";
import { useUserSafe } from "@/hooks/use-user-safe";
import { apiClient } from "@/lib/api-client";
import { Stream, StreamHealthStatus } from "@/types";
import { cn } from "@/lib/utils";
import {
  Play,
  Pause,
  Square,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Clock,
  Wifi,
  WifiOff,
  MoreVertical,
  Trash2,
  Flag,
  RefreshCw,
} from "lucide-react";

interface StreamWithHealth extends Stream {
  health?: {
    isHealthy: boolean;
    latency?: number;
    error?: string;
  };
}

const StreamMonitor = () => {
  const { isModerator, isAdmin } = useUserSafe();
  const [streams, setStreams] = useState<StreamWithHealth[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStream, setSelectedStream] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const canModerate = isModerator() ?? isAdmin();

  useEffect(() => {
    if (!canModerate) {
      return;
    }

    fetchStreams();

    // Refresh streams every 15 seconds
    const interval = setInterval(fetchStreams, 15000);
    return () => clearInterval(interval);
  }, [canModerate]);

  const fetchStreams = async () => {
    try {
      setError(null);

      // Fetch streams and their health status
      const [streamsResponse, healthResponse] = await Promise.all([
        apiClient.getStreams(),
        apiClient.checkStreamHealth(),
      ]);

      if (streamsResponse.success && healthResponse.success) {
        const streamsData = streamsResponse.data ?? [];
        const healthData = healthResponse.data?.streams ?? [];

        // Merge stream data with health information
        const streamsWithHealth = streamsData.map((stream) => {
          const healthInfo = healthData.find(
            (h: { streamId: string; health: StreamHealthStatus }) =>
              h.streamId === stream.id
          );
          return {
            ...stream,
            health: healthInfo?.health
              ? {
                  isHealthy: healthInfo.health.status === "healthy",
                  latency: healthInfo.health.latency,
                  error:
                    healthInfo.health.status === "error"
                      ? "Stream error"
                      : undefined,
                }
              : undefined,
          };
        });

        setStreams(streamsWithHealth);
      } else {
        setError("Failed to fetch stream data");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch streams");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStreamAction = async (
    streamId: string,
    action: string,
    reason?: string
  ) => {
    if (!canModerate) {
      return;
    }

    setActionLoading(streamId);

    try {
      let response;

      switch (action) {
        case "disable":
          response = await apiClient.performModerationAction({
            action: "disable_stream",
            target: streamId,
            reason: reason ?? "Disabled by moderator",
          });
          break;

        case "enable":
          response = await apiClient.performModerationAction({
            action: "enable_stream",
            target: streamId,
            reason: reason ?? "Enabled by moderator",
          });
          break;

        case "remove":
          response = await apiClient.performModerationAction({
            action: "remove_stream",
            target: streamId,
            reason: reason ?? "Removed by moderator",
          });
          break;

        case "flag":
          response = await apiClient.performModerationAction({
            action: "flag_stream",
            target: streamId,
            reason: reason ?? "Flagged for review",
          });
          break;

        case "health_check":
          response = await apiClient.forceHealthCheck(streamId);
          break;

        default:
          throw new Error("Unknown action");
      }

      if (response.success) {
        // Refresh streams after action
        await fetchStreams();
      } else {
        setError(response.error ?? "Action failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusIcon = (stream: StreamWithHealth) => {
    if (stream.health && !stream.health.isHealthy) {
      return <WifiOff className="w-4 h-4 text-red-400" />;
    }

    switch (stream.status) {
      case "live":
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case "offline":
        return <XCircle className="w-4 h-4 text-gray-400" />;
      case "error":
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case "starting":
        return <Clock className="w-4 h-4 text-yellow-400" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (stream: StreamWithHealth) => {
    if (stream.health && !stream.health.isHealthy) {
      return "text-red-400";
    }

    switch (stream.status) {
      case "live":
        return "text-green-400";
      case "offline":
        return "text-gray-400";
      case "error":
        return "text-red-400";
      case "starting":
        return "text-yellow-400";
      default:
        return "text-gray-400";
    }
  };

  if (!canModerate) {
    return (
      <div className="bg-dark-800 rounded-lg p-6 text-center">
        <p className="text-gray-400">
          Insufficient permissions to view stream monitor
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-dark-800 rounded-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="loading-spinner w-6 h-6" />
          <span className="ml-3 text-gray-400">Loading streams...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-medium text-white">Stream Monitor</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchStreams}
            className="p-2 bg-dark-700 hover:bg-dark-600 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
          <span className="text-sm text-gray-400">
            {streams.length} streams
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <div className="space-y-3">
        {streams.length > 0 ? (
          streams.map((stream) => (
            <div
              key={stream.id}
              className={cn(
                "flex items-center space-x-4 p-4 bg-dark-700 rounded-lg transition-colors",
                selectedStream === stream.id && "ring-2 ring-primary-500"
              )}
            >
              {/* Stream thumbnail/preview */}
              <div className="w-20 h-12 bg-dark-600 rounded flex items-center justify-center">
                {getStatusIcon(stream)}
              </div>

              {/* Stream info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <h3 className="text-white font-medium truncate">
                    {stream.title}
                  </h3>
                  <span className="text-xs bg-dark-600 px-2 py-1 rounded uppercase">
                    {stream.type}
                  </span>
                </div>

                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <span
                    className={cn(
                      "flex items-center space-x-1",
                      getStatusColor(stream)
                    )}
                  >
                    <span>{stream.status}</span>
                  </span>

                  {stream.viewerCount !== undefined && (
                    <span className="flex items-center space-x-1">
                      <Eye className="w-3 h-3" />
                      <span>{stream.viewerCount.toLocaleString()}</span>
                    </span>
                  )}

                  {stream.health?.latency && (
                    <span className="flex items-center space-x-1">
                      <Wifi className="w-3 h-3" />
                      <span>{stream.health.latency}ms</span>
                    </span>
                  )}
                </div>

                {stream.health?.error && (
                  <p className="text-xs text-red-400 mt-1">
                    {stream.health.error}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2">
                {actionLoading === stream.id ? (
                  <div className="loading-spinner w-4 h-4" />
                ) : (
                  <>
                    {stream.status === "live" ? (
                      <button
                        onClick={() => handleStreamAction(stream.id, "disable")}
                        className="p-2 bg-red-600 hover:bg-red-700 rounded transition-colors"
                        title="Disable Stream"
                      >
                        <Pause className="w-4 h-4 text-white" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStreamAction(stream.id, "enable")}
                        className="p-2 bg-green-600 hover:bg-green-700 rounded transition-colors"
                        title="Enable Stream"
                      >
                        <Play className="w-4 h-4 text-white" />
                      </button>
                    )}

                    <button
                      onClick={() =>
                        handleStreamAction(stream.id, "health_check")
                      }
                      className="p-2 bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                      title="Health Check"
                    >
                      <RefreshCw className="w-4 h-4 text-white" />
                    </button>

                    <div className="relative">
                      <button
                        onClick={() =>
                          setSelectedStream(
                            selectedStream === stream.id ? null : stream.id
                          )
                        }
                        className="p-2 bg-dark-600 hover:bg-dark-500 rounded transition-colors"
                      >
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>

                      {selectedStream === stream.id && (
                        <div className="absolute right-0 top-10 bg-dark-700 border border-dark-600 rounded-lg shadow-xl z-10 min-w-32">
                          <button
                            onClick={() =>
                              handleStreamAction(stream.id, "flag")
                            }
                            className="flex items-center space-x-2 w-full px-3 py-2 text-left text-yellow-400 hover:bg-dark-600 transition-colors"
                          >
                            <Flag className="w-4 h-4" />
                            <span>Flag</span>
                          </button>
                          <button
                            onClick={() =>
                              handleStreamAction(stream.id, "remove")
                            }
                            className="flex items-center space-x-2 w-full px-3 py-2 text-left text-red-400 hover:bg-dark-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Remove</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-400">
            <Square className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No streams found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StreamMonitor;
