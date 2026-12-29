/**
 * Shared video upload utility used by all three media library uploaders.
 *
 * Files ≤ MULTIPART_THRESHOLD are POSTed as a single multipart/form-data
 * request (existing behaviour).  Files above that threshold are uploaded
 * using R2 multipart upload via /api/admin/upload-multipart so that no
 * single request body exceeds Cloudflare's 100 MB limit.
 */

import { getTokenHeader } from "@/lib/auth-api";

export const CHUNK_SIZE = 50 * 1024 * 1024;         // 50 MB per part
export const MULTIPART_THRESHOLD = 95 * 1024 * 1024; // switch at 95 MB

export type ProgressCallback = (pct: number) => void;

// ── Duration extraction ────────────────────────────────────────────────────────

export function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    let settled = false;

    const done = (val: number) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      video.src = "";
      resolve(val);
    };

    video.onloadedmetadata = () => done(isFinite(video.duration) ? video.duration : 0);
    video.onerror = () => done(0);
    video.preload = "metadata";
    video.src = url;

    // Some encoders place the moov atom at the end of the file; the browser
    // may need to scan the whole blob, which can take several seconds for
    // large files.  Fall back to 0 after 8 s rather than blocking the upload.
    setTimeout(() => done(0), 8000);
  });
}

// ── Simple upload (< MULTIPART_THRESHOLD) ─────────────────────────────────────

async function uploadSimple(
  file: File,
  duration: number,
  endpoint: string,
  onProgress: ProgressCallback,
): Promise<void> {
  const form = new FormData();
  form.append("file", file);
  form.append("durationSeconds", String(Math.round(duration)));

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`HTTP ${xhr.status}: ${xhr.responseText}`));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.open("POST", endpoint);
    for (const [name, value] of Object.entries(getTokenHeader())) { xhr.setRequestHeader(name, value); }
    xhr.send(form);
  });
}

// ── Multipart upload (≥ MULTIPART_THRESHOLD) ──────────────────────────────────

async function uploadPart(
  key: string,
  uploadId: string,
  partNumber: number,
  chunk: Blob,
  library: string,
  onProgress: ProgressCallback,
): Promise<{ partNumber: number; etag: string }> {
  const params = new URLSearchParams({ uploadId, key, partNumber: String(partNumber), library });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as { partNumber: number; etag: string });
        } catch {
          reject(new Error("Invalid part response"));
        }
      } else {
        reject(new Error(`Part ${partNumber} failed: HTTP ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error(`Part ${partNumber} network error`));
    xhr.open("PUT", `/api/admin/upload-multipart?${params}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    for (const [name, value] of Object.entries(getTokenHeader())) { xhr.setRequestHeader(name, value); }
    xhr.send(chunk);
  });
}

async function uploadMultipart(
  file: File,
  duration: number,
  library: string,
  onProgress: ProgressCallback,
): Promise<void> {
  const libParam = `?action=initiate&library=${library}`;

  // 1. Initiate
  const initRes = await fetch(`/api/admin/upload-multipart${libParam}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getTokenHeader() },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type || "video/mp4",
      durationSeconds: Math.round(duration),
    }),
  });
  if (!initRes.ok) throw new Error(`Initiate failed: HTTP ${initRes.status}`);
  const { uploadId, key } = await initRes.json() as { uploadId: string; key: string };

  // 2. Upload parts
  const parts: { partNumber: number; etag: string }[] = [];
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  let uploadedBytes = 0;

  try {
    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const chunk = file.slice(start, start + CHUNK_SIZE);
      const chunkSize = chunk.size;

      const part = await uploadPart(key, uploadId, i + 1, chunk, library, (partPct) => {
        const bytesThisPart = (partPct / 100) * chunkSize;
        onProgress(Math.round(((uploadedBytes + bytesThisPart) / file.size) * 100));
      });

      parts.push(part);
      uploadedBytes += chunkSize;
      onProgress(Math.round((uploadedBytes / file.size) * 100));
    }
  } catch (err) {
    // Abort to free orphaned R2 storage
    await fetch(
      `/api/admin/upload-multipart?uploadId=${encodeURIComponent(uploadId)}&key=${encodeURIComponent(key)}&library=${library}`,
      { method: "DELETE", headers: getTokenHeader() },
    ).catch(() => {/* best-effort */});
    throw err;
  }

  // 3. Complete
  const completeRes = await fetch(`/api/admin/upload-multipart?action=complete&library=${library}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getTokenHeader() },
    body: JSON.stringify({ uploadId, key, parts }),
  });
  if (!completeRes.ok) throw new Error(`Complete failed: HTTP ${completeRes.status}`);
}

// ── Public API ─────────────────────────────────────────────────────────────────

export async function uploadVideoFile(
  file: File,
  opts: {
    simpleEndpoint: string;
    library: string;
    onProgress: ProgressCallback;
  },
): Promise<void> {
  const duration = await getVideoDuration(file);

  if (file.size > MULTIPART_THRESHOLD) {
    await uploadMultipart(file, duration, opts.library, opts.onProgress);
  } else {
    await uploadSimple(file, duration, opts.simpleEndpoint, opts.onProgress);
  }
}
