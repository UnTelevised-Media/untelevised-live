"use client";

import { useState, useCallback, useRef } from "react";
import { LayoutTemplate, LayoutCell, OverlayPosition } from "@/types";
import { cn } from "@/lib/utils";
import {
  Grid3X3,
  RotateCcw,
  Settings,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Monitor,
  Save,
  X,
} from "lucide-react";

interface LayoutEditorProps {
  layout: LayoutTemplate;
  isCreating: boolean;
  onLayoutChange: (updates: Partial<LayoutTemplate>) => void;
  onGridSizeChange: (rows: number, cols: number) => void;
  onCellUpdate: (cellId: string, updates: Partial<LayoutCell>) => void;
  onSave: () => void;
  onCancel: () => void;
  className?: string;
}

export const LayoutEditor = ({
  layout,
  isCreating,
  onLayoutChange,
  onGridSizeChange,
  onCellUpdate,
  onSave,
  onCancel,
  className,
}: LayoutEditorProps) => {
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const selectedCell = selectedCellId
    ? layout.cells.find((c) => c.id === selectedCellId)
    : null;

  const handleNameChange = useCallback(
    (name: string) => {
      onLayoutChange({ name });
    },
    [onLayoutChange]
  );

  const handleGridResize = useCallback(
    (dimension: "rows" | "cols", delta: number) => {
      const newRows =
        dimension === "rows" ? Math.max(1, layout.rows + delta) : layout.rows;
      const newCols =
        dimension === "cols" ? Math.max(1, layout.cols + delta) : layout.cols;

      if (newRows <= 6 && newCols <= 6) {
        // Reasonable limits
        onGridSizeChange(newRows, newCols);
      }
    },
    [layout.rows, layout.cols, onGridSizeChange]
  );

  const handleCellClick = useCallback(
    (cellId: string) => {
      setSelectedCellId(selectedCellId === cellId ? null : cellId);
    },
    [selectedCellId]
  );

  const handleCellResize = useCallback(
    (cellId: string, dimension: "width" | "height", delta: number) => {
      const cell = layout.cells.find((c) => c.id === cellId);
      if (!cell) {
        return;
      }

      const newValue = Math.max(1, cell[dimension] + delta);

      // Check bounds
      if (dimension === "width" && cell.x + newValue > layout.cols) {
        return;
      }
      if (dimension === "height" && cell.y + newValue > layout.rows) {
        return;
      }

      onCellUpdate(cellId, { [dimension]: newValue });
    },
    [layout.cells, layout.cols, layout.rows, onCellUpdate]
  );

  const handleCellMove = useCallback(
    (cellId: string, direction: "up" | "down" | "left" | "right") => {
      const cell = layout.cells.find((c) => c.id === cellId);
      if (!cell) {
        return;
      }

      let newX = cell.x;
      let newY = cell.y;

      switch (direction) {
        case "left":
          newX = Math.max(0, cell.x - 1);
          break;
        case "right":
          newX = Math.min(layout.cols - cell.width, cell.x + 1);
          break;
        case "up":
          newY = Math.max(0, cell.y - 1);
          break;
        case "down":
          newY = Math.min(layout.rows - cell.height, cell.y + 1);
          break;
      }

      if (newX !== cell.x ?? newY !== cell.y) {
        onCellUpdate(cellId, { x: newX, y: newY });
      }
    },
    [layout.cells, layout.cols, layout.rows, onCellUpdate]
  );

  const handleOverlayPositionChange = useCallback(
    (cellId: string, position: OverlayPosition) => {
      onCellUpdate(cellId, { overlayPosition: position });
    },
    [onCellUpdate]
  );

  const resetLayout = useCallback(() => {
    if (
      window.confirm(
        "Reset layout to default grid? This will remove all customizations."
      )
    ) {
      onGridSizeChange(layout.rows, layout.cols);
    }
  }, [layout.rows, layout.cols, onGridSizeChange]);

  const getCellStyle = useCallback((cell: LayoutCell) => {
    return {
      gridColumn: `${cell.x + 1} / span ${cell.width}`,
      gridRow: `${cell.y + 1} / span ${cell.height}`,
    };
  }, []);

  return (
    <div className={cn("bg-dark-800 rounded-lg p-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Grid3X3 className="w-6 h-6 text-primary-500" />
          <h4 className="text-lg font-semibold text-white">
            {isCreating ? "Create New Layout" : "Edit Layout"}
          </h4>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={cn(
              "p-2 rounded transition-colors",
              showGrid
                ? "bg-primary-600 text-white"
                : "bg-dark-700 text-gray-400 hover:text-white"
            )}
            title="Toggle Grid"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>

          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={cn(
              "p-2 rounded transition-colors",
              previewMode
                ? "bg-primary-600 text-white"
                : "bg-dark-700 text-gray-400 hover:text-white"
            )}
            title="Preview Mode"
          >
            {previewMode ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={onCancel}
            className="p-2 text-gray-400 hover:text-white transition-colors"
            title="Cancel"
          >
            <X className="w-4 h-4" />
          </button>

          <button
            onClick={onSave}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Layout Canvas */}
        <div className="lg:col-span-2">
          <div className="bg-dark-900 rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h5 className="font-medium text-white">Layout Canvas</h5>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <span>
                  {layout.rows}×{layout.cols}
                </span>
                <span>•</span>
                <span>{layout.cells.length} cells</span>
              </div>
            </div>

            {/* Grid Canvas */}
            <div
              ref={gridRef}
              className={cn(
                "relative aspect-video border-2 border-dashed border-dark-600 rounded-lg p-2",
                "grid gap-1",
                showGrid && "bg-dark-800"
              )}
              style={{
                gridTemplateColumns: `repeat(${layout.cols}, 1fr)`,
                gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
              }}
            >
              {layout.cells.map((cell) => (
                <div
                  key={cell.id}
                  className={cn(
                    "relative border-2 rounded cursor-pointer transition-all",
                    "flex items-center justify-center",
                    selectedCellId === cell.id
                      ? "border-primary-500 bg-primary-600/20"
                      : "border-dark-500 bg-dark-700/50 hover:border-primary-400",
                    previewMode && "bg-dark-600"
                  )}
                  style={getCellStyle(cell)}
                  onClick={() => handleCellClick(cell.id)}
                >
                  {!previewMode && (
                    <>
                      <Monitor className="w-6 h-6 text-gray-400" />

                      {/* Cell ID */}
                      <div className="absolute top-1 left-1 text-xs text-gray-400 bg-dark-800 px-1 rounded">
                        {cell.id.split("-").pop()}
                      </div>

                      {/* Overlay Position Indicator */}
                      <div
                        className={cn(
                          "absolute w-2 h-2 bg-primary-500 rounded-full",
                          cell.overlayPosition === "top-left" && "top-1 left-1",
                          cell.overlayPosition === "top-right" &&
                            "top-1 right-1",
                          cell.overlayPosition === "bottom-left" &&
                            "bottom-1 left-1",
                          cell.overlayPosition === "bottom-right" &&
                            "bottom-1 right-1",
                          cell.overlayPosition === "center" &&
                            "top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
                        )}
                      />
                    </>
                  )}

                  {previewMode && (
                    <div className="w-full h-full bg-gradient-to-br from-primary-600/30 to-primary-800/30 rounded flex items-center justify-center">
                      <Monitor className="w-8 h-8 text-primary-400" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Controls Panel */}
        <div className="space-y-6">
          {/* Basic Settings */}
          <div className="bg-dark-700 rounded-lg p-4">
            <h5 className="font-medium text-white mb-4">Basic Settings</h5>

            <div className="space-y-4">
              {/* Layout Name */}
              <div>
                <label className="block text-sm text-gray-300 mb-1">
                  Layout Name
                </label>
                <input
                  type="text"
                  value={layout.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3 py-2 bg-dark-800 border border-dark-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter layout name"
                />
              </div>

              {/* Grid Size */}
              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Grid Size
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleGridResize("cols", -1)}
                        disabled={layout.cols <= 1}
                        className="p-1 bg-dark-800 rounded disabled:opacity-50"
                      >
                        <Minus className="w-3 h-3 text-gray-400" />
                      </button>
                      <span className="flex-1 text-center text-sm text-white">
                        {layout.cols} cols
                      </span>
                      <button
                        onClick={() => handleGridResize("cols", 1)}
                        disabled={layout.cols >= 6}
                        className="p-1 bg-dark-800 rounded disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3 text-gray-400" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleGridResize("rows", -1)}
                        disabled={layout.rows <= 1}
                        className="p-1 bg-dark-800 rounded disabled:opacity-50"
                      >
                        <Minus className="w-3 h-3 text-gray-400" />
                      </button>
                      <span className="flex-1 text-center text-sm text-white">
                        {layout.rows} rows
                      </span>
                      <button
                        onClick={() => handleGridResize("rows", 1)}
                        disabled={layout.rows >= 6}
                        className="p-1 bg-dark-800 rounded disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3 text-gray-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reset Button */}
              <button
                onClick={resetLayout}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2 bg-dark-800 hover:bg-dark-600 rounded text-gray-300 hover:text-white transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset to Grid</span>
              </button>
            </div>
          </div>

          {/* Cell Controls */}
          {selectedCell && (
            <div className="bg-dark-700 rounded-lg p-4">
              <h5 className="font-medium text-white mb-4">
                Cell Controls ({selectedCell.id})
              </h5>

              <div className="space-y-4">
                {/* Position */}
                <div>
                  <label className="block text-sm text-gray-300 mb-2">
                    Position
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleCellMove(selectedCell.id, "left")}
                      disabled={selectedCell.x <= 0}
                      className="p-2 bg-dark-800 rounded disabled:opacity-50 text-gray-300 hover:text-white transition-colors"
                    >
                      ← Left
                    </button>
                    <button
                      onClick={() => handleCellMove(selectedCell.id, "right")}
                      disabled={
                        selectedCell.x + selectedCell.width >= layout.cols
                      }
                      className="p-2 bg-dark-800 rounded disabled:opacity-50 text-gray-300 hover:text-white transition-colors"
                    >
                      Right →
                    </button>
                    <button
                      onClick={() => handleCellMove(selectedCell.id, "up")}
                      disabled={selectedCell.y <= 0}
                      className="p-2 bg-dark-800 rounded disabled:opacity-50 text-gray-300 hover:text-white transition-colors"
                    >
                      ↑ Up
                    </button>
                    <button
                      onClick={() => handleCellMove(selectedCell.id, "down")}
                      disabled={
                        selectedCell.y + selectedCell.height >= layout.rows
                      }
                      className="p-2 bg-dark-800 rounded disabled:opacity-50 text-gray-300 hover:text-white transition-colors"
                    >
                      Down ↓
                    </button>
                  </div>
                </div>

                {/* Size */}
                <div>
                  <label className="block text-sm text-gray-300 mb-2">
                    Size
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() =>
                            handleCellResize(selectedCell.id, "width", -1)
                          }
                          disabled={selectedCell.width <= 1}
                          className="p-1 bg-dark-800 rounded disabled:opacity-50"
                        >
                          <Minus className="w-3 h-3 text-gray-400" />
                        </button>
                        <span className="flex-1 text-center text-sm text-white">
                          W: {selectedCell.width}
                        </span>
                        <button
                          onClick={() =>
                            handleCellResize(selectedCell.id, "width", 1)
                          }
                          disabled={
                            selectedCell.x + selectedCell.width >= layout.cols
                          }
                          className="p-1 bg-dark-800 rounded disabled:opacity-50"
                        >
                          <Plus className="w-3 h-3 text-gray-400" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() =>
                            handleCellResize(selectedCell.id, "height", -1)
                          }
                          disabled={selectedCell.height <= 1}
                          className="p-1 bg-dark-800 rounded disabled:opacity-50"
                        >
                          <Minus className="w-3 h-3 text-gray-400" />
                        </button>
                        <span className="flex-1 text-center text-sm text-white">
                          H: {selectedCell.height}
                        </span>
                        <button
                          onClick={() =>
                            handleCellResize(selectedCell.id, "height", 1)
                          }
                          disabled={
                            selectedCell.y + selectedCell.height >= layout.rows
                          }
                          className="p-1 bg-dark-800 rounded disabled:opacity-50"
                        >
                          <Plus className="w-3 h-3 text-gray-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Overlay Position */}
                <div>
                  <label className="block text-sm text-gray-300 mb-2">
                    Overlay Position
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { value: "top-left", label: "Top Left" },
                      { value: "top-right", label: "Top Right" },
                      { value: "bottom-left", label: "Bottom Left" },
                      { value: "bottom-right", label: "Bottom Right" },
                      { value: "center", label: "Center" },
                    ].map((position) => (
                      <button
                        key={position.value}
                        onClick={() =>
                          handleOverlayPositionChange(
                            selectedCell.id,
                            position.value as OverlayPosition
                          )
                        }
                        className={cn(
                          "p-2 text-xs rounded transition-colors",
                          selectedCell.overlayPosition === position.value
                            ? "bg-primary-600 text-white"
                            : "bg-dark-800 text-gray-300 hover:bg-dark-600"
                        )}
                      >
                        {position.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {!selectedCell && (
            <div className="bg-dark-700 rounded-lg p-4 text-center text-gray-400">
              <Settings className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">Select a cell to edit its properties</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
