"use client";

import { useState, useCallback, useRef } from "react";
import { LayoutTemplate, LayoutCell, OverlayPosition } from "@/types";
import { cn } from "@/lib/utils";
import {
  Layout,
  Plus,
  Trash2,
  Edit,
  Copy,
  Save,
  X,
  Check,
  Grid3X3,
  Monitor,
  Maximize,
  Move,
  RotateCcw,
  Eye,
  Download,
  Upload,
} from "lucide-react";

interface LayoutTemplateManagerProps {
  layouts: LayoutTemplate[];
  selectedLayoutId?: string;
  onLayoutSelect?: (layout: LayoutTemplate) => void;
  onLayoutCreate?: (
    layout: Omit<LayoutTemplate, "id">
  ) => Promise<LayoutTemplate>;
  onLayoutUpdate?: (
    id: string,
    updates: Partial<LayoutTemplate>
  ) => Promise<void>;
  onLayoutDelete?: (id: string) => Promise<void>;
  onLayoutDuplicate?: (layout: LayoutTemplate) => Promise<LayoutTemplate>;
  className?: string;
}

export const LayoutTemplateManager = ({
  layouts,
  selectedLayoutId,
  onLayoutSelect,
  onLayoutCreate,
  onLayoutUpdate,
  onLayoutDelete,
  onLayoutDuplicate,
  className,
}: LayoutTemplateManagerProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewLayout, setPreviewLayout] = useState<LayoutTemplate | null>(
    null
  );
  const [draggedCell, setDraggedCell] = useState<LayoutCell | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreateNew = useCallback(() => {
    setIsCreating(true);
    setEditingId(null);
    setPreviewLayout({
      id: "new",
      name: "New Layout",
      rows: 2,
      cols: 2,
      cells: [
        {
          id: "cell-0-0",
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          overlayPosition: "bottom-left",
        },
        {
          id: "cell-1-0",
          x: 1,
          y: 0,
          width: 1,
          height: 1,
          overlayPosition: "bottom-left",
        },
        {
          id: "cell-0-1",
          x: 0,
          y: 1,
          width: 1,
          height: 1,
          overlayPosition: "bottom-left",
        },
        {
          id: "cell-1-1",
          x: 1,
          y: 1,
          width: 1,
          height: 1,
          overlayPosition: "bottom-left",
        },
      ],
    });
  }, []);

  const handleEdit = useCallback((layout: LayoutTemplate) => {
    setEditingId(layout.id);
    setIsCreating(false);
    setPreviewLayout({ ...layout });
  }, []);

  const handleSave = useCallback(async () => {
    if (!previewLayout) {
      return;
    }

    try {
      if (isCreating) {
        const { id, ...layoutData } = previewLayout;
        const newLayout = await onLayoutCreate?.(layoutData);
        if (newLayout) {
          onLayoutSelect?.(newLayout);
        }
      } else if (editingId) {
        await onLayoutUpdate?.(editingId, previewLayout);
        onLayoutSelect?.(previewLayout);
      }

      setIsCreating(false);
      setEditingId(null);
      setPreviewLayout(null);
    } catch (error) {
      console.error("Failed to save layout:", error);
    }
  }, [
    previewLayout,
    isCreating,
    editingId,
    onLayoutCreate,
    onLayoutUpdate,
    onLayoutSelect,
  ]);

  const handleCancel = useCallback(() => {
    setIsCreating(false);
    setEditingId(null);
    setPreviewLayout(null);
  }, []);

  const handleDelete = useCallback(
    async (layoutId: string) => {
      if (
        window.confirm("Are you sure you want to delete this layout template?")
      ) {
        try {
          await onLayoutDelete?.(layoutId);
        } catch (error) {
          console.error("Failed to delete layout:", error);
        }
      }
    },
    [onLayoutDelete]
  );

  const handleDuplicate = useCallback(
    async (layout: LayoutTemplate) => {
      try {
        const duplicated = await onLayoutDuplicate?.(layout);
        if (duplicated) {
          onLayoutSelect?.(duplicated);
        }
      } catch (error) {
        console.error("Failed to duplicate layout:", error);
      }
    },
    [onLayoutDuplicate, onLayoutSelect]
  );

  const updatePreviewLayout = useCallback(
    (updates: Partial<LayoutTemplate>) => {
      if (!previewLayout) {
        return;
      }
      setPreviewLayout({ ...previewLayout, ...updates });
    },
    [previewLayout]
  );

  const handleGridSizeChange = useCallback(
    (rows: number, cols: number) => {
      if (!previewLayout) {
        return;
      }

      const newCells: LayoutCell[] = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          newCells.push({
            id: `cell-${x}-${y}`,
            x,
            y,
            width: 1,
            height: 1,
            overlayPosition: "bottom-left",
          });
        }
      }

      updatePreviewLayout({ rows, cols, cells: newCells });
    },
    [previewLayout, updatePreviewLayout]
  );

  const handleCellUpdate = useCallback(
    (cellId: string, updates: Partial<LayoutCell>) => {
      if (!previewLayout) {
        return;
      }

      const newCells = previewLayout.cells.map((cell) =>
        cell.id === cellId ? { ...cell, ...updates } : cell
      );
      updatePreviewLayout({ cells: newCells });
    },
    [previewLayout, updatePreviewLayout]
  );

  const exportLayout = useCallback((layout: LayoutTemplate) => {
    const dataStr = JSON.stringify(layout, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `layout-${layout.name.toLowerCase().replace(/\s+/g, "-")}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }, []);

  const importLayout = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const layoutData = JSON.parse(e.target?.result as string);
          setPreviewLayout({
            ...layoutData,
            id: "imported",
            name: `${layoutData.name} (Imported)`,
          });
          setIsCreating(true);
          setEditingId(null);
        } catch (error) {
          console.error("Failed to import layout:", error);
          alert("Invalid layout file");
        }
      };
      reader.readAsText(file);

      // Reset input
      event.target.value = "";
    },
    []
  );

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Layout className="w-6 h-6 text-primary-500" />
          <h3 className="text-lg font-semibold text-white">Layout Templates</h3>
        </div>

        <div className="flex items-center space-x-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={importLayout}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 bg-dark-700 hover:bg-dark-600 rounded-lg transition-colors"
            title="Import Layout"
          >
            <Upload className="w-4 h-4 text-gray-400" />
          </button>

          <button
            onClick={handleCreateNew}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Layout</span>
          </button>
        </div>
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {layouts.map((layout) => (
          <LayoutTemplateCard
            key={layout.id}
            layout={layout}
            isSelected={selectedLayoutId === layout.id}
            isEditing={editingId === layout.id}
            onSelect={() => onLayoutSelect?.(layout)}
            onEdit={() => handleEdit(layout)}
            onDelete={() => handleDelete(layout.id)}
            onDuplicate={() => handleDuplicate(layout)}
            onExport={() => exportLayout(layout)}
          />
        ))}
      </div>

      {/* Layout Editor */}
      {(isCreating ?? editingId) && previewLayout && (
        <LayoutEditor
          layout={previewLayout}
          isCreating={isCreating}
          onLayoutChange={updatePreviewLayout}
          onGridSizeChange={handleGridSizeChange}
          onCellUpdate={handleCellUpdate}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
};

interface LayoutTemplateCardProps {
  layout: LayoutTemplate;
  isSelected: boolean;
  isEditing: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onExport: () => void;
}

const LayoutTemplateCard = ({
  layout,
  isSelected,
  isEditing,
  onSelect,
  onEdit,
  onDelete,
  onDuplicate,
  onExport,
}: LayoutTemplateCardProps) => {
  return (
    <div
      className={cn(
        "bg-dark-800 rounded-lg border transition-colors cursor-pointer",
        isSelected
          ? "border-primary-500 bg-primary-600/10"
          : "border-dark-600 hover:border-dark-500",
        isEditing && "ring-2 ring-primary-500"
      )}
      onClick={onSelect}
    >
      <div className="p-4">
        {/* Preview */}
        <div className="aspect-video bg-dark-900 rounded-lg mb-3 p-2">
          <LayoutPreview layout={layout} />
        </div>

        {/* Info */}
        <div className="mb-3">
          <h4 className="font-medium text-white mb-1">{layout.name}</h4>
          <p className="text-sm text-gray-400">
            {layout.rows}×{layout.cols} • {layout.cells.length} cells
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Edit"
            >
              <Edit className="w-4 h-4" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Duplicate"
            >
              <Copy className="w-4 h-4" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onExport();
              }}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Export"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1 text-gray-400 hover:text-red-400 transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface LayoutPreviewProps {
  layout: LayoutTemplate;
  className?: string;
}

const LayoutPreview = ({ layout, className }: LayoutPreviewProps) => {
  return (
    <div
      className={cn("w-full h-full grid gap-1", className)}
      style={{
        gridTemplateColumns: `repeat(${layout.cols}, 1fr)`,
        gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
      }}
    >
      {layout.cells.map((cell) => (
        <div
          key={cell.id}
          className="bg-primary-500/30 border border-primary-500/50 rounded-sm flex items-center justify-center"
          style={{
            gridColumn: `${cell.x + 1} / span ${cell.width}`,
            gridRow: `${cell.y + 1} / span ${cell.height}`,
          }}
        >
          <Monitor className="w-3 h-3 text-primary-400" />
        </div>
      ))}
    </div>
  );
};

// Import the detailed LayoutEditor component
import { LayoutEditor } from "./LayoutEditor";
