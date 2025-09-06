"use client";

import { useState, useEffect, useCallback } from "react";
import { Stream, OverlayConfig, OverlayPosition } from "@/types";
import { cn } from "@/lib/utils";
import {
  Eye,
  Users,
  Clock,
  Signal,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  Monitor,
  Activity,
  Zap,
  TrendingUp,
} from "lucide-react";

interface StreamOverlayProps {
  stream: Stream;
  config: OverlayConfig;
  position?: OverlayPosition;
  className?: string;
  isVisible?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
}

export const StreamOverlay = ({
  stream,
  config,
  position = config.position,
  className,
  isVisible = true,
  onVisibilityChange: _onVisibilityChange,
}: StreamOverlayProps) => {
  const [, setCurrentTime] = useState(new Date());
  const [streamStats, setStreamStats] = useState({
    uptime: 0,
    bitrate: stream.metadata?.quality?.bitrate ?? 0,
    fps: stream.metadata?.quality?.fps ?? 0,
    resolution: stream.metadata?.quality?.resolution ?? "",
    droppedFrames: 0,
    latency: 0,
  });

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Simulate stream statistics updates
  useEffect(() => {
    const interval = setInterval(() => {
      setStreamStats((prev) => ({
        ...prev,
        uptime: prev.uptime + 1,
        bitrate:
          (stream.metadata?.quality?.bitrate ?? 0) + Math.random() * 200 - 100,
        fps: (stream.metadata?.quality?.fps ?? 30) + Math.random() * 2 - 1,
        droppedFrames: prev.droppedFrames + Math.floor(Math.random() * 3),
        latency: 50 + Math.random() * 100,
      }));
    }, 5000);

    return () => clearInterval(interval);
  }, [stream.metadata?.quality]);

  const formatUptime = useCallback((seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  }, []);

  const formatNumber = useCallback((num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  }, []);

  const getPositionClasses = useCallback((pos: OverlayPosition) => {
    const classes = {
      "top-left": "top-2 left-2",
      "top-right": "top-2 right-2",
      "bottom-left": "bottom-2 left-2",
      "bottom-right": "bottom-2 right-2",
      center: "top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2",
    };
    return classes[pos] ?? classes["bottom-left"];
  }, []);

  const getStatusColor = useCallback((status: Stream["status"]) => {
    switch (status) {
      case "live":
        return "text-green-400";
      case "offline":
        return "text-red-400";
      case "error":
        return "text-red-400";
      case "starting":
        return "text-yellow-400";
      default:
        return "text-gray-400";
    }
  }, []);

  const getStatusIcon = useCallback((status: Stream["status"]) => {
    switch (status) {
      case "live":
        return <Wifi className="w-3 h-3" />;
      case "offline":
        return <WifiOff className="w-3 h-3" />;
      case "error":
        return <WifiOff className="w-3 h-3" />;
      case "starting":
        return <Activity className="w-3 h-3 animate-pulse" />;
      default:
        return <Signal className="w-3 h-3" />;
    }
  }, []);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={cn(
        "absolute z-10 rounded backdrop-blur-sm transition-opacity duration-300",
        getPositionClasses(position),
        className
      )}
      style={{
        backgroundColor: config.style.backgroundColor,
        color: config.style.textColor,
        fontSize: `${config.style.fontSize}px`,
        padding: `${config.style.padding}px`,
        borderRadius: `${config.style.borderRadius}px`,
        opacity: config.style.opacity,
      }}
    >
      <div className="space-y-1 min-w-0">
        {/* Stream Title */}
        {config.showTitle && (
          <div className="font-semibold truncate max-w-48">{stream.title}</div>
        )}

        {/* Streamer Name */}
        {config.showStreamerName && stream.metadata?.streamerName && (
          <div className="text-xs opacity-80 truncate flex items-center space-x-1">
            <Users className="w-3 h-3 flex-shrink-0" />
            <span>{stream.metadata.streamerName}</span>
          </div>
        )}

        {/* Status and Viewer Count Row */}
        <div className="flex items-center justify-between space-x-3 text-xs">
          {/* Status */}
          {config.showStatus && (
            <div
              className={cn(
                "flex items-center space-x-1",
                getStatusColor(stream.status)
              )}
            >
              {getStatusIcon(stream.status)}
              <span className="capitalize">{stream.status}</span>
            </div>
          )}

          {/* Viewer Count */}
          {config.showViewerCount && stream.viewerCount !== undefined && (
            <div className="flex items-center space-x-1">
              <Eye className="w-3 h-3 flex-shrink-0" />
              <span>{formatNumber(stream.viewerCount)}</span>
            </div>
          )}
        </div>

        {/* Technical Info */}
        {stream.metadata?.quality && (
          <div className="text-xs opacity-70 space-y-0.5">
            {/* Resolution and FPS */}
            <div className="flex items-center justify-between space-x-2">
              <span>{streamStats.resolution}</span>
              <span>{Math.round(streamStats.fps)} FPS</span>
            </div>

            {/* Bitrate */}
            <div className="flex items-center space-x-1">
              <TrendingUp className="w-3 h-3" />
              <span>{Math.round(streamStats.bitrate / 1000)}k</span>
            </div>
          </div>
        )}

        {/* Stream Uptime */}
        {stream.status === "live" && (
          <div className="text-xs opacity-60 flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>{formatUptime(streamStats.uptime)}</span>
          </div>
        )}

        {/* Latency Indicator */}
        {stream.status === "live" && streamStats.latency > 0 && (
          <div className="text-xs opacity-60 flex items-center space-x-1">
            <Zap className="w-3 h-3" />
            <span>{Math.round(streamStats.latency)}ms</span>
          </div>
        )}
      </div>
    </div>
  );
};

// Enhanced overlay with additional features
interface EnhancedStreamOverlayProps extends StreamOverlayProps {
  showTechnicalDetails?: boolean;
  showHealthIndicator?: boolean;
  showAudioIndicator?: boolean;
  isAudioMuted?: boolean;
  onToggleDetails?: () => void;
}

export const EnhancedStreamOverlay = ({
  stream,
  config,
  position = config.position,
  className,
  isVisible = true,
  showTechnicalDetails = false,
  showHealthIndicator = true,
  showAudioIndicator = true,
  isAudioMuted = false,
  onVisibilityChange: _onVisibilityChange,
  onToggleDetails,
}: EnhancedStreamOverlayProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggleExpanded = useCallback(() => {
    setIsExpanded(!isExpanded);
    onToggleDetails?.();
  }, [isExpanded, onToggleDetails]);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={cn(
        "absolute z-10 rounded backdrop-blur-sm transition-all duration-300",
        getPositionClasses(position),
        isExpanded && "min-w-64",
        className
      )}
      style={{
        backgroundColor: config.style.backgroundColor,
        color: config.style.textColor,
        fontSize: `${config.style.fontSize}px`,
        padding: `${config.style.padding}px`,
        borderRadius: `${config.style.borderRadius}px`,
        opacity: config.style.opacity,
      }}
    >
      {/* Basic Overlay */}
      <StreamOverlay
        stream={stream}
        config={config}
        position={position}
        isVisible={true}
        className="relative"
      />

      {/* Health Indicator */}
      {showHealthIndicator && (
        <div className="absolute -top-1 -right-1">
          <div
            className={cn(
              "w-3 h-3 rounded-full border-2 border-current",
              stream.status === "live" ? "bg-green-500" : "bg-red-500"
            )}
          />
        </div>
      )}

      {/* Audio Indicator */}
      {showAudioIndicator && (
        <div className="absolute -top-1 -left-1">
          <div className="w-4 h-4 bg-black/60 rounded-full flex items-center justify-center">
            {isAudioMuted ? (
              <VolumeX className="w-2.5 h-2.5 text-red-400" />
            ) : (
              <Volume2 className="w-2.5 h-2.5 text-green-400" />
            )}
          </div>
        </div>
      )}

      {/* Expand Button */}
      {showTechnicalDetails && (
        <button
          onClick={handleToggleExpanded}
          className="absolute -bottom-1 -right-1 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center hover:bg-primary-700 transition-colors"
        >
          <Monitor className="w-2.5 h-2.5 text-white" />
        </button>
      )}

      {/* Expanded Technical Details */}
      {isExpanded && showTechnicalDetails && (
        <div className="mt-2 pt-2 border-t border-current/20 text-xs space-y-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="opacity-60">Type:</span>
              <span className="ml-1 uppercase">{stream.type}</span>
            </div>
            <div>
              <span className="opacity-60">Source:</span>
              <span className="ml-1 truncate">
                {stream.url.split("/").pop()}
              </span>
            </div>
          </div>

          {stream.metadata?.quality && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="opacity-60">Codec:</span>
                <span className="ml-1">
                  {stream.metadata.quality.codec ?? "H.264"}
                </span>
              </div>
              <div>
                <span className="opacity-60">Profile:</span>
                <span className="ml-1">
                  {stream.metadata.quality.profile ?? "Main"}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Helper function to get position classes (moved outside component for reuse)
function getPositionClasses(position: OverlayPosition): string {
  const classes = {
    "top-left": "top-2 left-2",
    "top-right": "top-2 right-2",
    "bottom-left": "bottom-2 left-2",
    "bottom-right": "bottom-2 right-2",
    center: "top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2",
  };
  return classes[position] ?? classes["bottom-left"];
}

export { getPositionClasses };
