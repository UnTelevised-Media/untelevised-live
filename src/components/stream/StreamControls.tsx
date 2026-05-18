"use client";

import { useState, useCallback } from "react";
import { useUser } from "@/stores/user-store";
import { useStream } from "@/stores/stream-store";
import { StreamManager } from "@/lib/stream-utils";
import { cn } from "@/lib/utils";
import {
  Plus,
  Volume2,
  VolumeX,
  Settings,
  Users,
  Eye,
  Radio,
  X,
} from "lucide-react";

interface StreamControlsProps {
  className?: string;
}

const StreamControls = ({ className }: StreamControlsProps) => {
  const { state } = useUser();
  const user = state.currentUser;
  const { state: streamState, getAllStreams } = useStream();

  const hasPermission = (_permission: string) => {
    if (!user) { return false; }
    return true;
  };

  const [showAddStream, setShowAddStream] = useState(false);
  const [globalMuted, setGlobalMuted] = useState(false);
  const [globalVolume, setGlobalVolume] = useState(0.7);

  const streams = getAllStreams();
  const liveStreams = streams.filter((s) => s.status === "live");
  const totalViewers = streams.reduce((sum, s) => sum + (s.viewerCount ?? 0), 0);
  const canManageStreams =
    hasPermission("stream.manage") ?? hasPermission("stream.create");

  const handleAddStream = useCallback(
    async (url: string, title?: string) => {
      try {
        const streamManager = StreamManager.getInstance();
        await streamManager.createStream({
          url,
          title,
          type: "hls",
          autoplay: true,
          muted: globalMuted,
        });
        setShowAddStream(false);
      } catch (error) {
        console.error("Failed to add stream:", error);
      }
    },
    [globalMuted]
  );

  const handleGlobalMute = useCallback(() => {
    setGlobalMuted(!globalMuted);
  }, [globalMuted]);

  const handleVolumeChange = useCallback((volume: number) => {
    setGlobalVolume(volume);
    setGlobalMuted(volume === 0);
  }, []);

  return (
    <div
      className={cn(
        "flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800",
        className
      )}
    >
      {/* Left � stream stats */}
      <div className="flex items-center gap-4">
        {/* Live count */}
        <div className="flex items-center gap-1.5">
          <div
            className={cn(
              "w-1.5 h-1.5 rounded-full",
              liveStreams.length > 0
                ? "bg-untele animate-pulse shadow-[0_0_6px_theme(colors.untele)]"
                : "bg-slate-700"
            )}
          />
          <Radio className="w-3.5 h-3.5 text-untele" />
          <span className="text-xs font-semibold text-white">
            {liveStreams.length} LIVE
          </span>
        </div>

        <div className="w-px h-3.5 bg-slate-800" />

        <div className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5 text-azure-400" />
          <span className="text-xs text-slate-300">
            {totalViewers.toLocaleString()}
          </span>
        </div>

        <div className="w-px h-3.5 bg-slate-800" />

        <div className="flex items-center gap-1">
          <Eye className="w-3.5 h-3.5 text-amethyst-400" />
          <span className="text-xs text-slate-300">
            {streams.filter((s) => s.id === streamState.activeStreamId).length > 0
              ? "Watching"
              : "Idle"}
          </span>
        </div>
      </div>

      {/* Center � audio controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleGlobalMute}
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 transition-colors"
          title={globalMuted ? "Unmute All" : "Mute All"}
        >
          {globalMuted ? (
            <VolumeX className="w-3.5 h-3.5 text-untele" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-slate-300" />
          )}
        </button>

        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={globalMuted ? 0 : globalVolume}
          onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
          className="w-20 h-0.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-untele"
        />

        <div className="flex items-center gap-1.5 ml-2">
          <div
            className={cn(
              "w-1.5 h-1.5 rounded-full",
              streamState.isLoading
                ? "bg-golden-400 animate-pulse"
                : liveStreams.length > 0
                  ? "bg-emerald-400 animate-pulse"
                  : "bg-slate-700"
            )}
          />
          <span className="text-[10px] text-slate-500 uppercase tracking-wide">
            {streamState.isLoading
              ? "Loading"
              : liveStreams.length > 0
                ? "Live"
                : "Offline"}
          </span>
        </div>
      </div>

      {/* Right � actions */}
      <div className="flex items-center gap-2">
        {canManageStreams && (
          <button
            onClick={() => setShowAddStream(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-untele hover:bg-red-700 text-white text-xs font-black uppercase tracking-widest transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Stream
          </button>
        )}

        <button
          className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg transition-colors"
          title="Settings"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {showAddStream && (
        <AddStreamModal
          onAdd={handleAddStream}
          onClose={() => setShowAddStream(false)}
        />
      )}
    </div>
  );
};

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
    if (isValidUrl) { onAdd(url, title || undefined); }
  };

  const quickStreams = [
    { name: "Main HLS Stream", url: "https://live.untelevised.live/hls.m3u8" },
    { name: "Secondary Stream", url: "https://live2.untelevised.live/hls.m3u8" },
    { name: "Test Stream", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8" },
  ];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-slate-950 border border-slate-800  p-6 max-w-md w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">Add Stream</h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-200 transition-colors rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              Stream URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://example.com/stream.m3u8"
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Stream title"
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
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
                  className="w-full text-left px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-slate-700 rounded-lg text-sm text-slate-300 hover:text-white transition-all"
                >
                  {stream.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValidUrl}
              className="px-4 py-2 bg-untele hover:bg-red-700 disabled:bg-slate-900 disabled:text-slate-600 disabled:border-slate-700 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-widest transition-all"
            >
              Add Stream
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StreamControls;
