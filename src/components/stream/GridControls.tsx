"use client";

import { useState } from "react";
import { GridLayout } from "@/types";
import { cn, calculateGridDimensions } from "@/lib/utils";
import { Grid3X3, Grid2X2, Settings, Maximize, Minimize } from "lucide-react";

interface GridControlsProps {
  layout: GridLayout;
  onLayoutChange: (layout: GridLayout) => void;
  className?: string;
}

const GridControls = ({
  layout,
  onLayoutChange,
  className,
}: GridControlsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const presetLayouts = [
    { name: "1x1", rows: 1, cols: 1, icon: Minimize },
    { name: "2x2", rows: 2, cols: 2, icon: Grid2X2 },
    { name: "3x3", rows: 3, cols: 3, icon: Grid3X3 },
    { name: "2x3", rows: 2, cols: 3, icon: Grid3X3 },
    { name: "4x4", rows: 4, cols: 4, icon: Maximize },
  ];

  const handleLayoutChange = (rows: number, cols: number) => {
    const cells = [];

    // Preserve existing stream assignments where possible
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const index = y * cols + x;
        const existingCell = layout.cells[index];

        cells.push({
          id: `cell-${x}-${y}`,
          x,
          y,
          width: 1,
          height: 1,
          streamId: existingCell?.streamId,
          isActive: existingCell?.isActive ?? false,
          overlayPosition: existingCell?.overlayPosition ?? "bottom-right",
        });
      }
    }

    const newLayout: GridLayout = {
      id: `layout-${Date.now()}`,
      name: `${rows}x${cols} Grid`,
      rows,
      cols,
      cells,
    };

    onLayoutChange(newLayout);
    setIsExpanded(false);
  };

  const handleAutoLayout = () => {
    // Auto-arrange based on active streams
    const activeStreams = layout.cells.filter(
      (cell) => cell.streamId && cell.isActive
    );
    const { rows, cols } = calculateGridDimensions(activeStreams.length);
    handleLayoutChange(rows, cols);
  };

  return (
    <div className={cn("relative", className)}>
      {/* Main control button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-2 bg-black/70 hover:bg-black/90 rounded-lg transition-colors backdrop-blur-sm"
        title="Grid Controls"
      >
        <Grid2X2 className="w-5 h-5 text-white" />
      </button>

      {/* Expanded controls */}
      {isExpanded && (
        <div className="absolute top-12 right-0 bg-slate-900 rounded-lg shadow-xl border border-slate-700 p-4 min-w-64 z-50">
          <div className="space-y-4">
            {/* Current layout info */}
            <div className="text-center">
              <h3 className="text-sm font-medium text-white mb-1">
                Current Layout
              </h3>
              <p className="text-xs text-slate-400">{layout.name}</p>
              <p className="text-xs text-slate-500">
                {layout.cells.filter((c) => c.streamId).length} /{" "}
                {layout.cells.length} cells used
              </p>
            </div>

            {/* Preset layouts */}
            <div>
              <h4 className="text-xs font-medium text-slate-300 mb-2">
                Quick Layouts
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {presetLayouts.map((preset) => {
                  const Icon = preset.icon;
                  const isActive =
                    layout.rows === preset.rows && layout.cols === preset.cols;

                  return (
                    <button
                      key={preset.name}
                      onClick={() =>
                        handleLayoutChange(preset.rows, preset.cols)
                      }
                      className={cn(
                        "p-2 rounded-lg border transition-colors text-center",
                        isActive
                          ? "bg-untele border-untele/50 text-white"
                          : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                      )}
                    >
                      <Icon className="w-4 h-4 mx-auto mb-1" />
                      <span className="text-xs">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto layout */}
            <div>
              <button
                onClick={handleAutoLayout}
                className="w-full p-2 bg-untele hover:bg-red-700 text-white transition-colors font-black uppercase tracking-widest text-xs"
              >
                Auto Arrange
              </button>
            </div>

            {/* Advanced settings */}
            <div className="border-t border-slate-700 pt-3">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="flex items-center justify-between w-full p-2 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <span className="text-sm text-white">Advanced Settings</span>
                <Settings className="w-4 h-4 text-slate-400" />
              </button>

              {showSettings && (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-300">Sync Layout</span>
                    <input
                      type="checkbox"
                      className="w-4 h-4 text-untele bg-slate-800 border-slate-700 rounded focus:ring-untele/40"
                      defaultChecked
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-300">Auto Switch</span>
                    <input
                      type="checkbox"
                      className="w-4 h-4 text-untele bg-slate-800 border-slate-700 rounded focus:ring-untele/40"
                      defaultChecked
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-300">
                      Show Grid Lines
                    </span>
                    <input
                      type="checkbox"
                      className="w-4 h-4 text-untele bg-slate-800 border-slate-700 rounded focus:ring-untele/40"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Close button */}
            <div className="border-t border-slate-700 pt-3">
              <button
                onClick={() => setIsExpanded(false)}
                className="w-full p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backdrop */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsExpanded(false)}
        />
      )}
    </div>
  );
};

export default GridControls;
