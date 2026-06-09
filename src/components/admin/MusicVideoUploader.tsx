"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Upload, Trash2, Music, Loader2, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MusicVideoItem } from "@/types";

interface UploadEntry {
  id: string;
  filename: string;
  status: "pending" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
}

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const cleanup = () => URL.revokeObjectURL(url);
    video.onloadedmetadata = () => { cleanup(); resolve(isFinite(video.duration) ? video.duration : 0); };
    video.onerror = () => { cleanup(); resolve(0); };
    video.preload = "metadata";
    video.src = url;
  });
}

export function MusicVideoUploader() {
  const [videos, setVideos] = useState<MusicVideoItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [uploads, setUploads] = useState<UploadEntry[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchVideos = useCallback(async () => {
    try {
      const res = await fetch("/api/music-videos");
      if (!res.ok) { return; }
      const data = (await res.json()) as { videos: MusicVideoItem[] };
      setVideos(data.videos);
    } catch {
      // ignore
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => { fetchVideos(); }, [fetchVideos]);

  const uploadFile = useCallback(async (file: File) => {
    const id = `${Date.now()}-${Math.random()}`;
    setUploads((prev) => [
      ...prev,
      { id, filename: file.name, status: "uploading", progress: 0 },
    ]);

    try {
      const duration = await getVideoDuration(file);
      const form = new FormData();
      form.append("file", file);
      form.append("durationSeconds", String(Math.round(duration)));

      const xhr = new XMLHttpRequest();
      await new Promise<void>((resolve, reject) => {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUploads((prev) =>
              prev.map((u) => (u.id === id ? { ...u, progress: pct } : u))
            );
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) { resolve(); }
          else { reject(new Error(`HTTP ${xhr.status}: ${xhr.responseText}`)); }
        };
        xhr.onerror = () => reject(new Error("Network error"));
        xhr.open("POST", "/api/admin/music-videos");
        xhr.send(form);
      });

      setUploads((prev) =>
        prev.map((u) => (u.id === id ? { ...u, status: "done", progress: 100 } : u))
      );
      await fetchVideos();
    } catch (err) {
      setUploads((prev) =>
        prev.map((u) =>
          u.id === id
            ? { ...u, status: "error", error: err instanceof Error ? err.message : "Upload failed" }
            : u
        )
      );
    }
  }, [fetchVideos]);

  const handleFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) =>
      /\.(mp4|webm|mov|m4v)$/i.test(f.name)
    );
    arr.forEach(uploadFile);
  }, [uploadFile]);

  const handleDelete = async (key: string) => {
    if (!confirm(`Delete ${key.replace("music-videos/", "")}?`)) { return; }
    try {
      await fetch(`/api/admin/music-videos?key=${encodeURIComponent(key)}`, { method: "DELETE" });
      setVideos((prev) => prev.filter((v) => v.key !== key));
    } catch {
      alert("Delete failed");
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-slate-800 border border-slate-700 flex items-center justify-center">
          <Music className="w-4 h-4 text-slate-300" />
        </div>
        <div>
          <h3 className="text-base font-black uppercase tracking-widest text-white">
            Music Video Library
          </h3>
          <p className="text-xs text-slate-500">
            Files must be named{" "}
            <code className="text-orange-400">Artist - Title.mp4</code> — the
            filename is the metadata source
          </p>
        </div>
        <span className="ml-auto text-xs text-slate-500">
          {videos.length} video{videos.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-lg px-6 py-10 text-center cursor-pointer transition-colors",
          isDragging
            ? "border-orange-500 bg-orange-500/5"
            : "border-slate-700 hover:border-slate-500 hover:bg-slate-900/50"
        )}
      >
        <Upload className="w-8 h-8 mx-auto mb-3 text-slate-500" />
        <p className="text-sm font-semibold text-slate-300">
          Drop videos here or click to browse
        </p>
        <p className="text-xs text-slate-600 mt-1">
          .mp4 · .webm · .mov · .m4v — up to 500 MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".mp4,.webm,.mov,.m4v,video/mp4,video/webm,video/quicktime"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
      </div>

      {/* Upload queue */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Uploads
          </p>
          {uploads.map((u) => (
            <div key={u.id} className="bg-slate-900 rounded-lg px-3 py-2.5 flex items-center gap-3">
              {u.status === "uploading" && (
                <Loader2 className="w-4 h-4 text-orange-400 animate-spin shrink-0" />
              )}
              {u.status === "done" && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              {u.status === "error" && (
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-300 truncate">{u.filename}</p>
                {u.status === "uploading" && (
                  <div className="mt-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 transition-all duration-200"
                      style={{ width: `${u.progress}%` }}
                    />
                  </div>
                )}
                {u.status === "error" && (
                  <p className="text-xs text-red-400 mt-0.5">{u.error}</p>
                )}
              </div>
              <button
                onClick={() => setUploads((prev) => prev.filter((x) => x.id !== u.id))}
                className="text-slate-600 hover:text-slate-400 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Video list */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          In Library
        </p>
        {listLoading ? (
          <div className="flex items-center gap-2 py-4 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Loading…</span>
          </div>
        ) : videos.length === 0 ? (
          <p className="text-sm text-slate-600 py-4 text-center">
            No videos yet. Upload your first music video above.
          </p>
        ) : (
          videos.map((v) => (
            <div
              key={v.key}
              className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 group"
            >
              <Music className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {v.metadata.title}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {v.metadata.artist}
                  {v.metadata.featuring && (
                    <span className="text-slate-500"> ft. {v.metadata.featuring}</span>
                  )}
                  {v.metadata.releaseYear && (
                    <span className="text-slate-600"> · {v.metadata.releaseYear}</span>
                  )}
                </p>
              </div>
              <span className="text-[10px] text-slate-600 font-mono shrink-0 hidden group-hover:inline">
                {v.key.replace("music-videos/", "")}
              </span>
              <button
                onClick={() => handleDelete(v.key)}
                className="shrink-0 p-1 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
