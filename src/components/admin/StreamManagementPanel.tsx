"use client";

import { useState, useEffect } from "react";
import { Stream, StreamType, StreamMetadata } from "@/types";
import { useStream } from "@/stores/stream-store";
import { FaYoutube, FaTwitch, FaFacebook } from "react-icons/fa";
import { cn } from "@/lib/utils";
import {
  Monitor,
  Globe,
  FileVideo,
  Grid3X3,
  Music,
  Play,
  Pause,
  Trash2,
  EyeOff,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  MessageSquare,
} from "lucide-react";

interface StreamManagementPanelProps {
  className?: string;
}

const StreamManagementPanel = ({ className }: StreamManagementPanelProps) => {
  const { getAllStreams, removeStream, updateStream } = useStream();
  const [streams, setStreams] = useState<Stream[]>([]);
  const [selectedStream, setSelectedStream] = useState<string | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  useEffect(() => {
    const allStreams = getAllStreams();
    setStreams(allStreams);
  }, [getAllStreams]);

  const getStreamTypeIcon = (type: StreamType) => {
    switch (type) {
      case "social-stream":
        return Play;
      case "file-url":
        return FileVideo;
      case "stream-wall":
        return Grid3X3;
      case "hls":
      case "dash":
      case "rtmp":
      default:
        return Globe;
    }
  };

  const getStreamTypeLabel = (type: StreamType) => {
    switch (type) {
      case "social-stream":
        return "Social Stream";
      case "file-url":
        return "File URL";
      case "stream-wall":
        return "Stream Wall";
      case "hls":
        return "HLS Stream";
      case "dash":
        return "DASH Stream";
      case "rtmp":
        return "RTMP Stream";
      default:
        return "Unknown";
    }
  };

  const getPlatformIcon = (metadata: StreamMetadata | undefined) => {
    if (!metadata?.platform) {
      return null;
    }

    switch (metadata.platform) {
      case "youtube":
        return <FaYoutube className="w-4 h-4 text-red-500" />;
      case "twitch":
        return <FaTwitch className="w-4 h-4 text-purple-500" />;
      case "facebook":
        return <FaFacebook className="w-4 h-4 text-blue-500" />;
      case "tiktok":
        return <Music className="w-4 h-4 text-pink-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "live":
        return "text-green-400";
      case "offline":
        return "text-slate-400";
      case "error":
        return "text-red-400";
      case "starting":
        return "text-yellow-400";
      default:
        return "text-slate-400";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "live":
        return <CheckCircle className="w-4 h-4" />;
      case "offline":
        return <EyeOff className="w-4 h-4" />;
      case "error":
        return <AlertTriangle className="w-4 h-4" />;
      case "starting":
        return <Clock className="w-4 h-4" />;
      default:
        return <EyeOff className="w-4 h-4" />;
    }
  };

  const filteredStreams = showInactive
    ? streams
    : streams.filter(
        (stream) => stream.status === "live" || stream.status === "starting"
      );

  const handleStreamAction = async (
    streamId: string,
    action: "start" | "stop" | "delete"
  ) => {
    const stream = streams.find((s) => s.id === streamId);
    if (!stream) {
      return;
    }

    try {
      switch (action) {
        case "start":
          await updateStream(streamId, { status: "starting" });
          // In real implementation, this would start the stream
          setTimeout(() => {
            updateStream(streamId, { status: "live" });
          }, 2000);
          break;
        case "stop":
          await updateStream(streamId, { status: "offline" });
          break;
        case "delete":
          await removeStream(streamId);
          break;
      }

      // Refresh streams
      const updatedStreams = getAllStreams();
      setStreams(updatedStreams);
    } catch (error) {
      console.error(`Failed to ${action} stream:`, error);
    }
  };

  return (
    <div className={cn("bg-slate-900 rounded-lg p-6", className)}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-black text-white flex items-center">
          <Activity className="w-5 h-5 mr-2 text-untele" />
          Stream Management
        </h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowInactive(!showInactive)}
            className={cn(
              "px-3 py-1 rounded text-sm transition-colors",
              showInactive
                ? "bg-untele text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            )}
          >
            {showInactive ? "Hide Inactive" : "Show All"}
          </button>
        </div>
      </div>

      {filteredStreams.length === 0 ? (
        <div className="text-center py-8">
          <Monitor className="w-12 h-12 mx-auto mb-4 text-slate-400" />
          <h4 className="text-lg font-medium text-white mb-2">
            No Active Streams
          </h4>
          <p className="text-slate-400">
            {showInactive
              ? "No streams have been configured yet."
              : "No active streams found. Toggle 'Show All' to see inactive streams."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredStreams.map((stream) => {
            const StreamIcon = getStreamTypeIcon(stream.type);
            const isSelected = selectedStream === stream.id;

            return (
              <div
                key={stream.id}
                className={cn(
                  "p-4 rounded-lg border transition-colors cursor-pointer",
                  isSelected
                    ? "bg-untele/10 border-untele/40"
                    : "bg-slate-800 border-slate-700 hover:border-slate-600"
                )}
                onClick={() => setSelectedStream(isSelected ? null : stream.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <StreamIcon className="w-5 h-5 text-untele" />
                      {getPlatformIcon(stream.metadata)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-white truncate">
                          {stream.title}
                        </h4>
                        <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded">
                          {getStreamTypeLabel(stream.type)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 truncate">
                        {stream.url}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    {/* Stream Stats */}
                    <div className="flex items-center space-x-4 text-sm text-slate-400">
                      {stream.viewerCount !== undefined && (
                        <div className="flex items-center space-x-1">
                          <Users className="w-4 h-4" />
                          <span>{stream.viewerCount}</span>
                        </div>
                      )}
                      {stream.metadata?.chatCount !== undefined && (
                        <div className="flex items-center space-x-1">
                          <MessageSquare className="w-4 h-4" />
                          <span>
                            {stream.metadata.chatCount.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div
                      className={cn(
                        "flex items-center space-x-1",
                        getStatusColor(stream.status)
                      )}
                    >
                      {getStatusIcon(stream.status)}
                      <span className="text-sm capitalize">
                        {stream.status}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-1">
                      {stream.status === "live" ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStreamAction(stream.id, "stop");
                          }}
                          className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                          title="Stop Stream"
                        >
                          <Pause className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStreamAction(stream.id, "start");
                          }}
                          className="p-1 text-slate-400 hover:text-green-400 transition-colors"
                          title="Start Stream"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStreamAction(stream.id, "delete");
                        }}
                        className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                        title="Delete Stream"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isSelected && (
                  <div className="mt-4 pt-4 border-t border-slate-700">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-slate-400">Type:</span>
                        <p className="text-white mt-1">
                          {getStreamTypeLabel(stream.type)}
                        </p>
                      </div>

                      {stream.metadata?.platform && (
                        <div>
                          <span className="text-slate-400">Platform:</span>
                          <p className="text-white mt-1 capitalize">
                            {String(stream.metadata.platform)}
                          </p>
                        </div>
                      )}

                      {stream.startedAt && (
                        <div>
                          <span className="text-slate-400">Started:</span>
                          <p className="text-white mt-1">
                            {new Date(stream.startedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      )}

                      <div>
                        <span className="text-slate-400">Status:</span>
                        <p
                          className={cn(
                            "mt-1 capitalize",
                            getStatusColor(stream.status)
                          )}
                        >
                          {stream.status}
                        </p>
                      </div>
                    </div>

                    {stream.metadata &&
                      Object.keys(stream.metadata).length > 0 && (
                        <div className="mt-4">
                          <span className="text-slate-400 text-sm">
                            Metadata:
                          </span>
                          <div className="mt-2 p-3 bg-slate-950 rounded text-xs font-mono text-slate-300">
                            {JSON.stringify(stream.metadata, null, 2)}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StreamManagementPanel;
