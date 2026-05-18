"use client";

import { useState, useCallback } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Stream, LayoutCell, OverlayConfig } from "@/types";
import { StreamPlayer } from "../video/StreamPlayer";
import { cn } from "@/lib/utils";
import { Eye, Play, Pause, Volume2, VolumeX, Settings } from "lucide-react";

interface StreamWallCellProps {
  cell: LayoutCell;
  stream?: Stream;
  isActive?: boolean;
  isDraggable?: boolean;
  showOverlay?: boolean;
  overlayConfig?: OverlayConfig;
  onClick?: () => void;
  onStreamAssign?: (streamId: string) => void;
  onStreamRemove?: () => void;
  onVolumeChange?: (volume: number) => void;
  onMuteToggle?: () => void;
}

const StreamWallCell = ({
  cell,
  stream,
  isActive = false,
  isDraggable = true,
  showOverlay = true,
  overlayConfig,
  onClick,
  onStreamAssign: _onStreamAssign,
  onStreamRemove: _onStreamRemove,
  onVolumeChange,
  onMuteToggle,
}: StreamWallCellProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);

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

  const handlePlayPause = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsPlaying(!isPlaying);
    },
    [isPlaying]
  );

  const handleMuteToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const newMuted = !isMuted;
      setIsMuted(newMuted);
      onMuteToggle?.();
    },
    [isMuted, onMuteToggle]
  );

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const newVolume = parseFloat(e.target.value);
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
      onVolumeChange?.(newVolume);
    },
    [onVolumeChange]
  );

  const renderOverlay = () => {
    if (!showOverlay || !overlayConfig || !stream) {
      return null;
    }

    const overlayStyle = overlayConfig.style;
    const position = overlayConfig.position;

    const positionClasses = {
      "top-left": "top-2 left-2",
      "top-right": "top-2 right-2",
      "bottom-left": "bottom-2 left-2",
      "bottom-right": "bottom-2 right-2",
      center: "top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2",
    };

    return (
      <div
        className={cn(
          "absolute z-10 rounded backdrop-blur-sm",
          positionClasses[position]
        )}
        style={{
          backgroundColor: overlayStyle.backgroundColor,
          color: overlayStyle.textColor,
          fontSize: `${overlayStyle.fontSize}px`,
          padding: `${overlayStyle.padding}px`,
          borderRadius: `${overlayStyle.borderRadius}px`,
          opacity: overlayStyle.opacity,
        }}
      >
        <div className="space-y-1">
          {overlayConfig.showTitle && (
            <div className="font-semibold truncate max-w-32">
              {stream.title}
            </div>
          )}

          {overlayConfig.showStreamerName && stream.metadata?.streamerName && (
            <div className="text-xs opacity-80 truncate">
              {stream.metadata.streamerName}
            </div>
          )}

          <div className="flex items-center space-x-2 text-xs">
            {overlayConfig.showStatus && (
              <div className="flex items-center space-x-1">
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    stream.status === "live" ? "bg-green-500" : "bg-red-500"
                  )}
                />
                <span className="capitalize">{stream.status}</span>
              </div>
            )}

            {overlayConfig.showViewerCount &&
              stream.viewerCount !== undefined && (
                <div className="flex items-center space-x-1">
                  <Eye className="w-3 h-3" />
                  <span>{stream.viewerCount.toLocaleString()}</span>
                </div>
              )}
          </div>

          {stream.metadata?.quality && (
            <div className="text-xs opacity-70">
              {stream.metadata.quality.resolution} •{" "}
              {Math.round(stream.metadata.quality.bitrate / 1000)}k
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderControls = () => {
    if (!isHovered) {
      return null;
    }

    return (
      <div className="absolute bottom-2 left-2 right-2 z-20">
        <div className="bg-black/60 rounded-lg p-2 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <button
                onClick={handlePlayPause}
                className="p-1 hover:bg-white/20 rounded transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 text-white" />
                ) : (
                  <Play className="w-4 h-4 text-white" />
                )}
              </button>

              <button
                onClick={handleMuteToggle}
                className="p-1 hover:bg-white/20 rounded transition-colors"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-white" />
                ) : (
                  <Volume2 className="w-4 h-4 text-white" />
                )}
              </button>

              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <button className="p-1 hover:bg-white/20 rounded transition-colors">
              <Settings className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderEmptyCell = () => (
    <div className="w-full h-full bg-slate-900 border-2 border-dashed border-slate-700 rounded-lg flex items-center justify-center">
      <div className="text-center text-slate-400">
        <div className="w-12 h-12 mx-auto mb-2 bg-slate-800 rounded-lg flex items-center justify-center">
          <Play className="w-6 h-6" />
        </div>
        <p className="text-sm">Drop stream here</p>
        <p className="text-xs opacity-70">Cell {cell.id}</p>
      </div>
    </div>
  );

  const renderStreamContent = () => {
    if (!stream) {
      return renderEmptyCell();
    }

    return (
      <div className="w-full h-full relative">
        <StreamPlayer
          stream={stream}
          autoplay={true}
          muted={isMuted}
          controls={false}
          showHealthIndicator={false}
          className="w-full h-full"
        />

        {renderOverlay()}
        {renderControls()}

        {/* Stream status indicator */}
        <div className="absolute top-2 right-2 z-10">
          <div
            className={cn(
              "w-3 h-3 rounded-full",
              stream.status === "live" ? "bg-green-500" : "bg-red-500"
            )}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "relative w-full h-full rounded-lg overflow-hidden transition-all duration-200",
        "border-2",
        isActive ? "border-untele/50" : "border-transparent",
        isDragging && "opacity-50 scale-95",
        "hover:border-untele/40",
        isDraggable && "cursor-grab active:cursor-grabbing"
      )}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {renderStreamContent()}

      {/* Cell identifier for debugging */}
      {process.env.NODE_ENV === "development" && (
        <div className="absolute top-1 left-1 bg-black/60 text-white text-xs px-1 rounded z-30">
          {cell.id}
        </div>
      )}
    </div>
  );
};

export default StreamWallCell;
