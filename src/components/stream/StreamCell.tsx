"use client";

import { useState, useCallback, useRef } from "react";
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
  Maximize,
} from "lucide-react";

interface StreamCellProps {
  cell: GridCell;
  stream?: Stream;
  isActive?: boolean;
  isDraggable?: boolean;
  onClick?: () => void;
  onStreamAssign?: (streamId: string | null) => void;
}

export const StreamCell = ({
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
  const playerRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: cell.id,
    disabled: !isDraggable,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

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
      // Only allow loop for non-live streams
      if (stream?.status !== "live") {
        setIsLooping(!isLooping);
      }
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
          "relative w-full h-full bg-dark-800 border-2 border-dashed border-dark-600 rounded-lg",
          "flex items-center justify-center cursor-pointer transition-all duration-200",
          "hover:border-primary-500 hover:bg-dark-700",
          isActive && "border-primary-500 bg-dark-700",
          isDragging && "opacity-50"
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleAddStream}
        {...attributes}
        {...listeners}
      >
        <div className="text-center text-gray-400">
          <Plus className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm font-medium">Add Stream</p>
          <p className="text-xs opacity-75">Click to select</p>
        </div>

        {isDraggable && isHovered && (
          <div className="absolute top-2 right-2">
            <Move className="w-4 h-4 text-gray-400" />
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
        "border-2 border-transparent",
        isActive && "border-primary-500",
        isDragging && "opacity-50 scale-105",
        isHovered && "ring-2 ring-primary-500/50"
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

      {/* Cell controls overlay */}
      {isHovered && !isHidden && (
        <div className="absolute inset-0 bg-black/20 transition-opacity duration-200">
          {/* Top controls */}
          <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
            <div className="bg-black/70 rounded px-2 py-1">
              <h3 className="text-xs font-medium text-white truncate max-w-32">
                {stream.title}
              </h3>
              {stream.status === "live" && (
                <span className="text-xs text-red-400 font-medium">LIVE</span>
              )}
            </div>

            <div className="flex items-center space-x-1">
              {/* Hide/Show toggle */}
              <button
                onClick={handleHideStream}
                className="p-1 bg-black/70 hover:bg-black/90 rounded text-white transition-colors"
                title={isHidden ? "Show stream" : "Hide stream"}
              >
                {isHidden ? (
                  <Eye className="w-3 h-3" />
                ) : (
                  <EyeOff className="w-3 h-3" />
                )}
              </button>

              {/* Remove stream */}
              <button
                onClick={handleRemoveStream}
                className="p-1 bg-black/70 hover:bg-red-600 rounded text-white transition-colors"
                title="Remove stream"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Center play/pause control */}
          <div className="absolute inset-0 flex items-center justify-center">
            <button
              onClick={handlePlayPause}
              className="p-3 bg-black/70 hover:bg-black/90 rounded-full text-white transition-all duration-200 transform hover:scale-110"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6" />
              )}
            </button>
          </div>

          {/* Bottom controls */}
          <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end">
            {/* Volume controls */}
            <div className="flex items-center space-x-2 bg-black/70 rounded px-2 py-1">
              <button
                onClick={handleToggleMute}
                className="text-white hover:text-primary-400 transition-colors"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <VolumeX className="w-3 h-3" />
                ) : (
                  <Volume2 className="w-3 h-3" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-12 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                title="Volume"
              />
            </div>

            {/* Additional controls */}
            <div className="flex items-center space-x-1">
              {/* Loop toggle (only for non-live streams) */}
              {stream.status !== "live" && (
                <button
                  onClick={handleToggleLoop}
                  className={cn(
                    "p-1 rounded text-white transition-colors",
                    isLooping
                      ? "bg-primary-600 hover:bg-primary-700"
                      : "bg-black/70 hover:bg-black/90"
                  )}
                  title={isLooping ? "Disable loop" : "Enable loop"}
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}

              {/* Settings */}
              <button
                onClick={handleShowControls}
                className="p-1 bg-black/70 hover:bg-black/90 rounded text-white transition-colors"
                title="Stream settings"
              >
                <Settings className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden state overlay */}
      {isHidden && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
          <div className="text-center text-white">
            <EyeOff className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Stream Hidden</p>
            <button
              onClick={handleHideStream}
              className="mt-2 px-3 py-1 bg-primary-600 hover:bg-primary-700 rounded text-xs transition-colors"
            >
              Show
            </button>
          </div>
        </div>
      )}

      {/* Cell position indicator */}
      <div className="absolute top-1 left-1 bg-black/50 rounded px-1 text-xs text-white/70">
        {cell.x + 1},{cell.y + 1}
      </div>

      {/* Stream selector modal */}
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
}

// Simple stream selector component
const StreamSelector = ({
  onSelect,
  onClose,
}: {
  onSelect: (streamId: string) => void;
  onClose: () => void;
}) => {
  // This would typically fetch available streams from an API
  const availableStreams = [
    { id: "stream1", title: "Main Stream", type: "hls" },
    { id: "stream2", title: "Secondary Stream", type: "twitch" },
    { id: "stream3", title: "YouTube Stream", type: "youtube" },
  ];

  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="bg-dark-800 rounded-lg p-4 max-w-sm w-full mx-4">
        <h3 className="text-lg font-medium text-white mb-4">Select Stream</h3>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {availableStreams.map((stream) => (
            <button
              key={stream.id}
              onClick={() => onSelect(stream.id)}
              className="w-full text-left p-3 bg-dark-700 hover:bg-dark-600 rounded-lg transition-colors"
            >
              <h4 className="text-white font-medium">{stream.title}</h4>
              <p className="text-gray-400 text-sm">
                {stream.type.toUpperCase()}
              </p>
            </button>
          ))}
        </div>

        <div className="flex justify-end mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
