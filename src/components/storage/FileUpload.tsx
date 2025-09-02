"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { apiClient } from "@/lib/api-client";
import { isSuccessResponse, isErrorResponse } from "@/lib/validation/utils";
import { cn } from "@/lib/utils";
import {
  Upload,
  File,
  Image,
  Video,
  Music,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface UploadedFile {
  key: string;
  url: string;
  size: number;
  type: string;
  originalName: string;
  uploadedAt: Date;
}

interface FileUploadProps {
  onUploadComplete?: (files: UploadedFile[]) => void;
  onUploadError?: (error: string) => void;
  acceptedTypes?: string[];
  maxFiles?: number;
  maxSize?: number;
  folder?: string;
  className?: string;
}

export const FileUpload = ({
  onUploadComplete,
  onUploadError,
  acceptedTypes = ["image/*", "video/*", "audio/*"],
  maxFiles = 10,
  maxSize = 100 * 1024 * 1024, // 100MB
  folder = "uploads",
  className,
}: FileUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>(
    {}
  );
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) {
        return;
      }

      setUploading(true);
      setErrors([]);
      const newProgress: Record<string, number> = {};

      // Initialize progress for each file
      acceptedFiles.forEach((file) => {
        newProgress[file.name] = 0;
      });
      setUploadProgress(newProgress);

      const uploadPromises = acceptedFiles.map(async (file) => {
        try {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("folder", folder);
          formData.append("type", getFileType(file.type));

          // Simulate progress updates (in a real implementation, you'd use XMLHttpRequest or a library that supports progress)
          const progressInterval = setInterval(() => {
            setUploadProgress((prev) => ({
              ...prev,
              [file.name]: Math.min(
                (prev[file.name] ?? 0) + Math.random() * 30,
                90
              ),
            }));
          }, 200);

          const response = await fetch("/api/storage/upload", {
            method: "POST",
            body: formData,
            headers: {
              Authorization: `Bearer ${localStorage.getItem("authToken")}`,
            },
          });

          clearInterval(progressInterval);

          if (!response.ok) {
            const errorData: unknown = await response.json();
            if (isErrorResponse(errorData)) {
              throw new Error(errorData.error ?? "Upload failed");
            }
            throw new Error("Upload failed");
          }

          const result: unknown = await response.json();

          // Complete progress
          setUploadProgress((prev) => ({
            ...prev,
            [file.name]: 100,
          }));

          if (isSuccessResponse(result) && result.data) {
            return result.data;
          }
          return null;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Upload failed";
          setErrors((prev) => [...prev, `${file.name}: ${errorMessage}`]);
          onUploadError?.(errorMessage);
          return null;
        }
      });

      try {
        const results = await Promise.all(uploadPromises);
        const successfulUploads = results.filter(Boolean) as UploadedFile[];

        setUploadedFiles((prev) => [...prev, ...successfulUploads]);
        onUploadComplete?.(successfulUploads);
      } catch (error) {
        console.error("Upload error:", error);
      } finally {
        setUploading(false);
        // Clear progress after a delay
        setTimeout(() => setUploadProgress({}), 2000);
      }
    },
    [folder, onUploadComplete, onUploadError]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop,
      accept: acceptedTypes.reduce(
        (acc, type) => {
          acc[type] = [];
          return acc;
        },
        {} as Record<string, string[]>
      ),
      maxFiles,
      maxSize,
      disabled: uploading,
    });

  const removeUploadedFile = (key: string) => {
    setUploadedFiles((prev) => prev.filter((file) => file.key !== key));
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) {
      return Image;
    }
    if (type.startsWith("video/")) {
      return Video;
    }
    if (type.startsWith("audio/")) {
      return Music;
    }
    return File;
  };

  const getFileType = (mimeType: string): string => {
    if (mimeType.startsWith("image/")) {
      return "image";
    }
    if (mimeType.startsWith("video/")) {
      return "video";
    }
    if (mimeType.startsWith("audio/")) {
      return "audio";
    }
    return "general";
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

  return (
    <div className={cn("space-y-4", className)}>
      {/* Upload area */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
          isDragActive
            ? "border-primary-500 bg-primary-500/10"
            : "border-dark-600 hover:border-primary-500",
          uploading && "cursor-not-allowed opacity-50"
        )}
      >
        <input {...getInputProps()} />

        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />

        {isDragActive ? (
          <p className="text-primary-400 font-medium">Drop files here...</p>
        ) : (
          <div>
            <p className="text-white font-medium mb-2">
              Drag & drop files here, or click to select
            </p>
            <p className="text-gray-400 text-sm">
              Supports: {acceptedTypes.join(", ")} • Max {maxFiles} files •{" "}
              {formatFileSize(maxSize)} each
            </p>
          </div>
        )}
      </div>

      {/* File rejections */}
      {fileRejections.length > 0 && (
        <div className="space-y-2">
          {fileRejections.map(({ file, errors }) => (
            <div
              key={file.name}
              className="flex items-center space-x-2 p-3 bg-red-900/20 border border-red-700 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-red-400 font-medium">{file.name}</p>
                <p className="text-red-300 text-sm">{errors[0]?.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload errors */}
      {errors.length > 0 && (
        <div className="space-y-2">
          {errors.map((error, index) => (
            <div
              key={index}
              className="flex items-center space-x-2 p-3 bg-red-900/20 border border-red-700 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          ))}
        </div>
      )}

      {/* Upload progress */}
      {Object.keys(uploadProgress).length > 0 && (
        <div className="space-y-3">
          <h3 className="text-white font-medium">Uploading...</h3>
          {Object.entries(uploadProgress).map(([filename, progress]) => (
            <div key={filename} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-300 text-sm truncate">
                  {filename}
                </span>
                <span className="text-gray-400 text-sm">
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="w-full bg-dark-600 rounded-full h-2">
                <div
                  className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded files */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-white font-medium">Uploaded Files</h3>
          <div className="space-y-2">
            {uploadedFiles.map((file) => {
              const FileIcon = getFileIcon(file.type);
              return (
                <div
                  key={file.key}
                  className="flex items-center space-x-3 p-3 bg-dark-700 rounded-lg"
                >
                  <FileIcon className="w-5 h-5 text-primary-400 flex-shrink-0" />

                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">
                      {file.originalName}
                    </p>
                    <div className="flex items-center space-x-2 text-sm text-gray-400">
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span>{file.type}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <button
                      onClick={() => removeUploadedFile(file.key)}
                      className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
