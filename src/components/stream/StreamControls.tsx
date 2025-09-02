"use client";

import { useState, useCallback } from "react";
import { useAuth } from "@/components/auth/SimpleAuthProvider";
import { useStream } from "@/stores/stream-store";
import { StreamManager } from "@/lib/stream-utils";
import { cn } from "@/lib/utils";
import {
  Plus,
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  Settings,
  Users,
  Eye,
  Wifi,
} from "lucide-react";

interface StreamControlsProps {
  className?: string;
}

export const StreamControls = ({ className }: StreamControlsProps) => {
  const { user } = useAuth();
  const { state: streamState, getAllStreams, setActiveStream } = useStream();

  // Basic permission check - allow all for authenticated users
  const hasPermission = (permission: string) => {
    if (!user) {
      return false;
    } // No permissions for unauthenticated users
    return true; // All permissions for authenticated users for now
  };
  const [showAddStream, setShowAddStream] = useState(false);
  const [globalMuted, setGlobalMuted] = useState(false);
  const [globalVolume, setGlobalVolume] = useState(0.7);

  const streams = getAllStreams();
  const liveStreams = streams.filter((s) => s.status === "live");
  const totalViewers = streams.reduce(
    (sum, s) => sum + (s.viewerCount ?? 0),
    0
  );

  const canManageStreams =
    hasPermission("stream.manage") ?? hasPermission("stream.create");

  const handleAddStream = useCallback(
    async (url: string, title?: string) => {
      try {
        const streamManager = StreamManager.getInstance();
        const stream = await streamManager.createStream({
          url,
          title,
          type: "hls", // Will be auto-detected
          autoplay: true,
          muted: globalMuted,
        });

        // Stream will be automatically added to the store via the manager
        setShowAddStream(false);
      } catch (error) {
        console.error("Failed to add stream:", error);
      }
    },
    [globalMuted]
  );

  const handleGlobalMute = useCallback(() => {
    setGlobalMuted(!globalMuted);
    // In a real implementation, this would mute all active video players
  }, [globalMuted]);

  const handleVolumeChange = useCallback((volume: number) => {
    setGlobalVolume(volume);
    setGlobalMuted(volume === 0);
    // In a real implementation, this would update all active video players
  }, []);

  return (
    <div
      className={cn(
        "flex items-center justify-between p-4 bg-dark-800 rounded-lg",
        className
      )}
    >
      {/* Left side - Stream info */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <Wifi className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-white">
              {liveStreams.length} Live
            </span>
          </div>
          <div className="w-px h-4 bg-dark-600" />
          <div className="flex items-center space-x-1">
            <Users className="w-4 h-4 text-blue-500" />
            <span className="text-sm text-gray-300">
              {totalViewers.toLocaleString()}
            </span>
          </div>
          <div className="w-px h-4 bg-dark-600" />
          <div className="flex items-center space-x-1">
            <Eye className="w-4 h-4 text-purple-500" />
            <span className="text-sm text-gray-300">
              {streams.filter((s) => s.id === streamState.activeStreamId)
                .length > 0
                ? "Watching"
                : "Idle"}
            </span>
          </div>
        </div>
      </div>

      {/* Center - Global controls */}
      <div className="flex items-center space-x-4">
        {/* Global audio controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleGlobalMute}
            className="p-2 rounded-lg bg-dark-700 hover:bg-dark-600 transition-colors"
            title={globalMuted ? "Unmute All" : "Mute All"}
          >
            {globalMuted ? (
              <VolumeX className="w-4 h-4 text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-white" />
            )}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={globalMuted ? 0 : globalVolume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-20 h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer slider"
          />
        </div>

        {/* Stream status indicator */}
        <div className="flex items-center space-x-1">
          {streamState.isLoading ? (
            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
          ) : liveStreams.length > 0 ? (
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          ) : (
            <div className="w-2 h-2 bg-gray-500 rounded-full" />
          )}
          <span className="text-xs text-gray-400">
            {streamState.isLoading
              ? "Loading..."
              : liveStreams.length > 0
                ? "Live"
                : "Offline"}
          </span>
        </div>
      </div>

      {/* Right side - Action buttons */}
      <div className="flex items-center space-x-2">
        {canManageStreams && (
          <button
            onClick={() => setShowAddStream(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">Add Stream</span>
          </button>
        )}

        <button
          className="p-2 bg-dark-700 hover:bg-dark-600 text-gray-300 rounded-lg transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Add Stream Modal */}
      {showAddStream && (
        <AddStreamModal
          onAdd={handleAddStream}
          onClose={() => setShowAddStream(false)}
        />
      )}
    </div>
  );
};

// Add Stream Modal Component
const AddStreamModal = ({
  onAdd,
  onClose,
}: {
  onAdd: (url: string, title?: string) => void;
  onClose: () => void;
}) => {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [isValidUrl, setIsValidUrl] = useState(false);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    try {
      new URL(value);
      setIsValidUrl(true);
    } catch {
      setIsValidUrl(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValidUrl) {
      onAdd(url, title ?? undefined);
    }
  };

  const quickStreams = [
    { name: "Main HLS Stream", url: "https://live.untelevised.live/hls.m3u8" },
    {
      name: "Secondary Stream",
      url: "https://live2.untelevised.live/hls.m3u8",
    },
    {
      name: "Test Stream",
      url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-dark-800 rounded-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-lg font-medium text-white mb-4">Add New Stream</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Stream URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://example.com/stream.m3u8"
              className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Title (Optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Stream title"
              className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Quick stream options */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Quick Add
            </label>
            <div className="space-y-1">
              {quickStreams.map((stream, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setUrl(stream.url);
                    setTitle(stream.name);
                    setIsValidUrl(true);
                  }}
                  className="w-full text-left p-2 bg-dark-700 hover:bg-dark-600 rounded text-sm text-gray-300 transition-colors"
                >
                  {stream.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValidUrl}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              Add Stream
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
