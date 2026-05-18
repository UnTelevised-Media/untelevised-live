"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  closestCenter,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy } from "@dnd-kit/sortable";
import {
  GridLayout,
  GridCell,
  Stream,
  LayoutTemplate,
  OverlayConfig,
  CompositeSettings,
  StreamWallConfig,
} from "@/types";
import { useStream } from "@/stores/stream-store";
import StreamCell from "./StreamCell";
import StreamWallCell from "./StreamWallCell";
import GridControls from "./GridControls";
import { calculateGridDimensions, cn } from "@/lib/utils";
import { Radio } from "lucide-react";

interface StreamGridProps {
  className?: string;
  layout?: GridLayout | LayoutTemplate;
  maxStreams?: number;
  allowResize?: boolean;
  allowDragDrop?: boolean;
  onLayoutChange?: (layout: GridLayout | LayoutTemplate) => void;
  onStreamSelect?: (streamId: string) => void;
  mode?: "grid" | "stream-wall";
  streamWallConfig?: StreamWallConfig;
  showOverlays?: boolean;
  overlayConfig?: OverlayConfig;
  compositeSettings?: CompositeSettings;
  onCompositeUpdate?: (compositeUrl: string) => void;
  onStreamAssign?: (cellId: string, streamId: string) => void;
  onStreamRemove?: (cellId: string) => void;
}

const StreamGrid = ({
  className,
  layout: initialLayout,
  maxStreams = 4,
  allowResize = true,
  allowDragDrop = true,
  onLayoutChange,
  onStreamSelect,
  mode = "grid",
  streamWallConfig: _streamWallConfig,
  showOverlays = false,
  overlayConfig,
  compositeSettings,
  onCompositeUpdate,
  onStreamAssign,
  onStreamRemove,
}: StreamGridProps) => {
  const { getAllStreams, getStream } = useStream();

  const convertToGridLayout = (
    layout: GridLayout | LayoutTemplate
  ): GridLayout => {
    if (
      "cells" in layout &&
      layout.cells.length > 0 &&
      layout.cells[0] &&
      "isActive" in layout.cells[0]
    ) {
      return layout as GridLayout;
    }
    const template = layout as LayoutTemplate;
    return {
      id: template.id,
      name: template.name,
      rows: template.rows,
      cols: template.cols,
      cells: template.cells.map((cell) => ({
        ...cell,
        streamId: cell.streamId ?? undefined,
        isActive: false,
      })),
    };
  };

  const [layout, setLayout] = useState<GridLayout>(
    initialLayout
      ? convertToGridLayout(initialLayout)
      : createDefaultLayout(maxStreams)
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draggedStream, setDraggedStream] = useState<Stream | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [, setCompositeUrl] = useState<string | null>(null);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setContainerSize({ width, height });
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    if (mode === "stream-wall" && compositeSettings) {
      const generateComposite = async () => {
        try {
          const activeStreams = layout.cells
            .filter((cell) => cell.streamId)
            .map((cell) => ({
              cellId: cell.id,
              streamId: cell.streamId!,
              position: { x: cell.x, y: cell.y, width: cell.width, height: cell.height },
            }));
          if (activeStreams.length > 0) {
            const compositeId = `composite_${Date.now()}`;
            const newCompositeUrl = `/api/composite/${compositeId}/stream.m3u8`;
            setCompositeUrl(newCompositeUrl);
            onCompositeUpdate?.(newCompositeUrl);
          } else {
            setCompositeUrl(null);
          }
        } catch (error) {
          console.error("Failed to generate composite video:", error);
        }
      };
      generateComposite();
    }
  }, [mode, layout, compositeSettings, onCompositeUpdate]);

  useEffect(() => {
    const streams = getAllStreams();
    const activeStreams = streams.filter((s) => s.status === "live");
    if (activeStreams.length !== layout.cells.length) {
      const { rows, cols } = calculateGridDimensions(
        Math.min(activeStreams.length, maxStreams)
      );
      const newLayout = createGridLayout(rows, cols, activeStreams);
      setLayout(newLayout);
      onLayoutChange?.(newLayout);
    }
  }, [getAllStreams, layout.cells.length, maxStreams, onLayoutChange]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      if (!allowDragDrop) { return; }
      setActiveId(event.active.id as string);
      const cell = layout.cells.find((c) => c.id === event.active.id);
      if (cell?.streamId) {
        const stream = getStream(cell.streamId);
        setDraggedStream(stream ?? null);
      }
    },
    [allowDragDrop, layout.cells, getStream]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!allowDragDrop) { return; }
      const { active, over } = event;
      if (over && active.id !== over.id) {
        const activeCell = layout.cells.find((c) => c.id === active.id);
        const overCell = layout.cells.find((c) => c.id === over.id);
        if (activeCell && overCell) {
          const newCells = layout.cells.map((cell) => {
            if (cell.id === activeCell.id) { return { ...cell, streamId: overCell.streamId }; }
            if (cell.id === overCell.id) { return { ...cell, streamId: activeCell.streamId }; }
            return cell;
          });
          const newLayout = { ...layout, cells: newCells };
          setLayout(newLayout);
          onLayoutChange?.(newLayout);
        }
      }
      setActiveId(null);
      setDraggedStream(null);
    },
    [allowDragDrop, layout, onLayoutChange]
  );

  const handleCellClick = useCallback(
    (cellId: string) => {
      const cell = layout.cells.find((c) => c.id === cellId);
      if (cell?.streamId) { onStreamSelect?.(cell.streamId); }
    },
    [layout.cells, onStreamSelect]
  );

  const handleStreamAssignment = useCallback(
    (cellId: string, streamId: string | null) => {
      const newCells = layout.cells.map((cell) =>
        cell.id === cellId ? { ...cell, streamId: streamId ?? undefined } : cell
      );
      const newLayout: GridLayout = { ...layout, cells: newCells };
      setLayout(newLayout);
      onLayoutChange?.(newLayout);
    },
    [layout, onLayoutChange]
  );

  const getCellStyle = (cell: GridCell) => {
    const cellWidth = containerSize.width / layout.cols;
    const cellHeight = containerSize.height / layout.rows;
    return {
      position: "absolute" as const,
      left: cell.x * cellWidth,
      top: cell.y * cellHeight,
      width: cell.width * cellWidth,
      height: cell.height * cellHeight,
      padding: "2px",
    };
  };

  return (
    <div className={cn("relative w-full h-full min-h-[400px]", className)}>
      <div
        ref={containerRef}
        className="relative w-full h-full bg-black rounded-lg overflow-hidden"
        style={{ aspectRatio: "16/9" }}
      >
        <DndContext
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={layout.cells.map((c) => c.id)}
            strategy={rectSortingStrategy}
          >
            {layout.cells.map((cell) => (
              <div key={cell.id} style={getCellStyle(cell)}>
                {mode === "stream-wall" ? (
                  <StreamWallCell
                    cell={cell}
                    stream={cell.streamId ? getStream(cell.streamId) : undefined}
                    isActive={cell.id === activeId}
                    isDraggable={allowDragDrop}
                    showOverlay={showOverlays}
                    overlayConfig={overlayConfig}
                    onClick={() => handleCellClick(cell.id)}
                    onStreamAssign={(streamId: string) => {
                      handleStreamAssignment(cell.id, streamId);
                      onStreamAssign?.(cell.id, streamId);
                    }}
                    onStreamRemove={() => {
                      handleStreamAssignment(cell.id, null);
                      onStreamRemove?.(cell.id);
                    }}
                  />
                ) : (
                  <StreamCell
                    cell={cell}
                    stream={cell.streamId ? getStream(cell.streamId) : undefined}
                    isActive={cell.id === activeId}
                    isDraggable={allowDragDrop}
                    onClick={() => handleCellClick(cell.id)}
                    onStreamAssign={(streamId: string | null) =>
                      handleStreamAssignment(cell.id, streamId ?? "")
                    }
                  />
                )}
              </div>
            ))}
          </SortableContext>

          <DragOverlay>
            {draggedStream && (
              <div className="w-64 h-36 bg-slate-950 border border-untele/40 rounded-lg shadow-[0_0_20px_theme(colors.untele/20%)] opacity-90">
                <div className="p-3">
                  <h3 className="text-sm font-semibold text-white truncate">
                    {draggedStream.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {draggedStream.type.toUpperCase()}
                  </p>
                </div>
              </div>
            )}
          </DragOverlay>
        </DndContext>

        {/* Cell borders */}
        <div className="absolute inset-0 pointer-events-none">
          {layout.cells.map((cell) => (
            <div
              key={`overlay-${cell.id}`}
              style={getCellStyle(cell)}
              className="border border-slate-800/40 rounded"
            />
          ))}
        </div>
      </div>

      {allowResize && (
        <GridControls
          layout={layout}
          onLayoutChange={(newLayout: GridLayout) => {
            setLayout(newLayout);
            onLayoutChange?.(newLayout);
          }}
          className="absolute top-3 right-3"
        />
      )}

      {mode === "stream-wall" && (
        <div className="absolute top-3 left-3">
          <div className="glass-dark flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border border-untele/30">
            <Radio className="w-3 h-3 text-untele" />
            <span className="text-untele tracking-wide uppercase">Stream Wall</span>
            <div className="w-1.5 h-1.5 bg-untele rounded-full animate-pulse shadow-[0_0_6px_theme(colors.untele)]" />
          </div>
        </div>
      )}
    </div>
  );
};

function createDefaultLayout(maxStreams: number): GridLayout {
  const { rows, cols } = calculateGridDimensions(maxStreams);
  return createGridLayout(rows, cols);
}

function createGridLayout(
  rows: number,
  cols: number,
  streams: Stream[] = []
): GridLayout {
  const cells: GridCell[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const index = y * cols + x;
      const stream = streams[index];
      cells.push({
        id: `cell-${x}-${y}`,
        x,
        y,
        width: 1,
        height: 1,
        streamId: stream?.id,
        isActive: !!stream && stream.status === "live",
        overlayPosition: "bottom-right",
      });
    }
  }
  return {
    id: `layout-${Date.now()}`,
    name: `${rows}x${cols} Grid`,
    rows,
    cols,
    cells,
  };
}

export default StreamGrid;
