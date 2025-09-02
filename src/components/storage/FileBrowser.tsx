"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import { isSuccessResponse, isErrorResponse } from "@/lib/validation/utils";
import {
  Folder,
  File,
  Image,
  Video,
  Music,
  Download,
  Trash2,
  Copy,
  Move,
  ExternalLink,
  MoreVertical,
  Search,
  Filter,
  Grid,
  List,
  RefreshCw,
} from "lucide-react";

interface StorageFile {
  key: string;
  size: number;
  lastModified: Date;
  etag: string;
  url: string;
  folder: string;
  filename: string;
  type: string;
}

interface FileBrowserProps {
  folder?: string;
  onFileSelect?: (file: StorageFile) => void;
  selectable?: boolean;
  className?: string;
}

export const FileBrowser = ({
  folder = "",
  onFileSelect,
  selectable = false,
  className,
}: FileBrowserProps) => {
  const { hasPermission } = useUser();
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const canRead = hasPermission("storage.read");
  const canDelete = hasPermission("storage.delete");
  const canManage = hasPermission("storage.manage");

  useEffect(() => {
    if (canRead) {
      fetchFiles();
    }
  }, [folder, canRead]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (folder) {
        params.set("folder", folder);
      }
      params.set("limit", "1000");

      const response = await fetch(`/api/storage/files?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });

      if (!response.ok) {
        const errorData: unknown = await response.json();
        if (isErrorResponse(errorData)) {
          throw new Error(errorData.error ?? "Failed to fetch files");
        }
        throw new Error("Failed to fetch files");
      }

      const result: unknown = await response.json();
      if (
        isSuccessResponse(result) &&
        result.data &&
        typeof result.data === "object" &&
        result.data !== null &&
        "files" in result.data
      ) {
        setFiles((result.data as { files: any[] }).files ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch files");
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (file: StorageFile) => {
    if (selectable) {
      onFileSelect?.(file);
    } else {
      // Open file in new tab
      window.open(file.url, "_blank");
    }
  };

  const handleFileAction = async (action: string, fileKey: string) => {
    try {
      switch (action) {
        case "delete":
          if (!canDelete) {
            return;
          }

          const deleteResponse = await fetch(
            `/api/storage/files/${encodeURIComponent(fileKey)}`,
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${localStorage.getItem("authToken")}`,
              },
            }
          );

          if (deleteResponse.ok) {
            setFiles((prev) => prev.filter((f) => f.key !== fileKey));
          }
          break;

        case "download":
          const downloadResponse = await fetch(
            `/api/storage/files/${encodeURIComponent(fileKey)}?download=true`,
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem("authToken")}`,
              },
            }
          );

          if (downloadResponse.ok) {
            const blob = await downloadResponse.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = fileKey.split("/").pop() ?? "download";
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
          }
          break;

        case "copy_url":
          const file = files.find((f) => f.key === fileKey);
          if (file) {
            await navigator.clipboard.writeText(file.url);
          }
          break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case "image":
        return Image;
      case "video":
        return Video;
      case "audio":
        return Music;
      default:
        return File;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) {
      return "0 Bytes";
    }
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const formatDate = (date: Date): string => {
    return `${new Date(date).toLocaleDateString()} ${new Date(
      date
    ).toLocaleTimeString()}`;
  };

  const filteredFiles = files.filter((file) => {
    const matchesSearch = file.filename
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" ?? file.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const fileTypes = Array.from(new Set(files.map((f) => f.type)));

  if (!canRead) {
    return (
      <div className="bg-dark-800 rounded-lg p-8 text-center">
        <File className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-medium text-white mb-2">Access Denied</h2>
        <p className="text-gray-400">
          You need storage read permissions to browse files.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("bg-dark-800 rounded-lg p-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-medium text-white">File Browser</h2>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchFiles}
            className="p-2 bg-dark-700 hover:bg-dark-600 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>

          <div className="flex bg-dark-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "p-2 rounded transition-colors",
                viewMode === "list"
                  ? "bg-primary-600 text-white"
                  : "text-gray-400 hover:text-white"
              )}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-2 rounded transition-colors",
                viewMode === "grid"
                  ? "bg-primary-600 text-white"
                  : "text-gray-400 hover:text-white"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 bg-dark-700 border border-dark-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="all">All Types</option>
          {fileTypes.map((type) => (
            <option key={type} value={type} className="capitalize">
              {type}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="loading-spinner w-8 h-8" />
          <span className="ml-3 text-gray-400">Loading files...</span>
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="text-center py-12">
          <File className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">
            No Files Found
          </h3>
          <p className="text-gray-400">
            {(searchQuery ?? typeFilter !== "all")
              ? "Try adjusting your search or filter criteria"
              : "Upload some files to get started"}
          </p>
        </div>
      ) : (
        <div
          className={cn(
            viewMode === "grid"
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              : "space-y-2"
          )}
        >
          {filteredFiles.map((file) => {
            const FileIcon = getFileIcon(file.type);

            if (viewMode === "grid") {
              return (
                <div
                  key={file.key}
                  className={cn(
                    "p-4 bg-dark-700 rounded-lg cursor-pointer transition-colors hover:bg-dark-600",
                    selectable && "hover:ring-2 hover:ring-primary-500"
                  )}
                  onClick={() => handleFileSelect(file)}
                >
                  <FileIcon className="w-8 h-8 text-primary-400 mx-auto mb-2" />
                  <p className="text-white text-sm font-medium text-center truncate mb-1">
                    {file.filename}
                  </p>
                  <p className="text-gray-400 text-xs text-center">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              );
            }

            return (
              <div
                key={file.key}
                className={cn(
                  "flex items-center space-x-4 p-3 bg-dark-700 rounded-lg transition-colors",
                  selectable ? "cursor-pointer hover:bg-dark-600" : ""
                )}
                onClick={selectable ? () => handleFileSelect(file) : undefined}
              >
                <FileIcon className="w-5 h-5 text-primary-400 flex-shrink-0" />

                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">
                    {file.filename}
                  </p>
                  <div className="flex items-center space-x-2 text-sm text-gray-400">
                    <span>{formatFileSize(file.size)}</span>
                    <span>•</span>
                    <span className="capitalize">{file.type}</span>
                    <span>•</span>
                    <span>{formatDate(file.lastModified)}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(file.url, "_blank");
                    }}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                    title="Open"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFileAction("download", file.key);
                    }}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFileAction("copy_url", file.key);
                    }}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                    title="Copy URL"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  {canDelete && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm("Are you sure you want to delete this file?")
                        ) {
                          handleFileAction("delete", file.key);
                        }
                      }}
                      className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
