"use client";

import { useState, useCallback } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GridCell, Stream } from "@/types";
import { StreamPlayer } from "../video/StreamPlayer";
import { cn } from "@/lib/utils";
import {
  Plus,
  X,
  Move,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  Settings,
} from "lucide-react";

interface StreamCellProps {
  cell: GridCell;
  stream?: Stream;
  isActive?: boolean;
  isDraggable?: boolean;
  onClick?: () => void;
  onStreamAssign?: (streamId: string | null) => void;
}

const StreamCell = ({
  cell,
  stream,
  isActive = false,
  isDraggable = true,
  onClick,
  onStreamAssign,
}: StreamCellProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showStreamSelector, setShowStreamSelector] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: cell.id, disabled: !isDraggable });

  const style = { transform: CSS.Transform.toString(transform), transition };

  const handleRemoveStream = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onStreamAssign?.(null);
    },
    [onStreamAssign]
  );

  const handleToggleMute = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsMuted(!isMuted);
    },
    [isMuted]
  );

  const handleAddStream = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowStreamSelector(true);
  }, []);

  const handlePlayPause = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsPlaying(!isPlaying);
    },
    [isPlaying]
  );

  const handleToggleLoop = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (stream?.status !== "live") { setIsLooping(!isLooping); }
    },
    [isLooping, stream?.status]
  );

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const newVolume = parseFloat(e.target.value);
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    },
    []
  );

  const handleHideStream = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsHidden(!isHidden);
    },
    [isHidden]
  );

  const handleShowControls = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowControls(!showControls);
    },
    [showControls]
  );

  if (!stream) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          "relative w-full h-full bg-slate-950 border border-dashed border-slate-700 rounded-lg",
          "flex items-center justify-center cursor-pointer transition-all duration-200",
          "hover:border-untele/40 hover:bg-slate-900",
          isActive && "border-untele/40 bg-slate-900",
          isDragging && "opacity-50"
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleAddStream}
        {...attributes}
        {...listeners}
      >
        <div className="text-center text-slate-600 hover:text-slate-400 transition-colors">
          <div className="w-10 h-10 rounded-full border border-slate-700 flex items-center justify-center mx-auto mb-2 hover:border-untele/30 transition-colors">
            <Plus className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium">Add Stream</p>
          <p className="text-[10px] text-slate-700 mt-0.5">Click to select</p>
        </div>

        {isDraggable && isHovered && (
          <div className="absolute top-2 right-2">
            <Move className="w-3.5 h-3.5 text-slate-600" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative w-full h-full rounded-lg overflow-hidden transition-all duration-200",
        "border border-transparent",
        isActive && "border-untele/50 shadow-[0_0_12px_theme(colors.untele/20%)]",
        isDragging && "opacity-50 scale-105",
        isHovered && "border-slate-700"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      {...attributes}
    >
      <StreamPlayer
        stream={stream}
        autoplay={cell.isActive}
        muted={isMuted}
        controls={false}
        showHealthIndicator={false}
        className="w-full h-full"
      />

      {/* Hover controls */}
      {isHovered && !isHidden && (
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60">
          {/* Top bar */}
          <div className="absolute top-0 left-0 right-0 flex justify-between items-start p-2">
            <div className="glass-dark rounded px-2 py-1 max-w-[60%]">
              <p className="text-xs font-semibold text-white truncate">
                {stream.title}
              </p>
              {stream.status === "live" && (
                <span className="text-[10px] text-untele font-bold tracking-wide">
                  ? LIVE
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleHideStream}
                className="p-1 glass-dark rounded text-slate-300 hover:text-white transition-colors"
              >
                {isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              </button>
              <button
                onClick={handleRemoveStream}
                className="p-1 glass-dark rounded text-slate-300 hover:text-untele transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Center play/pause */}
          <div className="absolute inset-0 flex items-center justify-center">
            <button
              onClick={handlePlayPause}
              className="p-2.5 glass-dark rounded-full text-white transition-all hover:scale-110 border border-white/10"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
          </div>

          {/* Bottom bar */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between items-end p-2">
            <div className="flex items-center gap-1.5 glass-dark rounded px-2 py-1">
              <button
                onClick={handleToggleMute}
                className="text-white hover:text-untele transition-colors"
              >
                {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-12 h-0.5 bg-slate-700 rounded-full appearance-none cursor-pointer accent-untele"
              />
            </div>

            <div className="flex items-center gap-1">
              {stream.status !== "live" && (
                <button
                  onClick={handleToggleLoop}
                  className={cn(
                    "p-1 rounded text-white transition-all",
                    isLooping
                      ? "bg-untele/80 shadow-[0_0_6px_theme(colors.untele/50%)]"
                      : "glass-dark"
                  )}
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={handleShowControls}
                className="p-1 glass-dark rounded text-slate-300 hover:text-white transition-colors"
              >
                <Settings className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden overlay */}
      {isHidden && (
        <div className="absolute inset-0 bg-black/90 flex items-center justify-center">
          <div className="text-center">
            <EyeOff className="w-6 h-6 mx-auto mb-1.5 text-slate-600" />
            <p className="text-xs text-slate-500 mb-2">Hidden</p>
            <button
              onClick={handleHideStream}
              className="px-3 py-1 bg-untele/20 hover:bg-untele/30 border border-untele/30 text-untele rounded text-xs transition-all"
            >
              Show
            </button>
          </div>
        </div>
      )}

      {/* Cell coordinates */}
      <div className="absolute top-1 left-1 text-[9px] text-white/20 font-mono">
        {cell.x + 1},{cell.y + 1}
      </div>

      {showStreamSelector && (
        <StreamSelector
          onSelect={(streamId) => {
            onStreamAssign?.(streamId);
            setShowStreamSelector(false);
          }}
          onClose={() => setShowStreamSelector(false)}
        />
      )}
    </div>
  );
};

const StreamSelector = ({
  onSelect,
  onClose,
}: {
  onSelect: (streamId: string) => void;
  onClose: () => void;
}) => {
  const availableStreams = [
    { id: "stream1", title: "Main Stream", type: "hls" },
    { id: "stream2", title: "Secondary Stream", type: "twitch" },
    { id: "stream3", title: "YouTube Stream", type: "youtube" },
  ];

  return (
    <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 rounded-lg">
      <div className="bg-slate-950 border border-slate-800  p-4 max-w-xs w-full mx-3 shadow-2xl">
        <h3 className="text-sm font-semibold text-white mb-3">Select Stream</h3>
        <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-hide">
          {availableStreams.map((stream) => (
            <button
              key={stream.id}
              onClick={() => onSelect(stream.id)}
              className="w-full text-left px-3 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-untele/30 rounded-lg transition-all group"
            >
              <p className="text-sm text-white font-medium group-hover:text-white">
                {stream.title}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-wide">
                {stream.type}
              </p>
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="mt-3 w-full px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg text-sm transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default StreamCell;
