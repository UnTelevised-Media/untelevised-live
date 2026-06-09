/**
 * Cloudflare Pages Function — Admin Music Videos API
 * POST   /api/admin/music-videos  → upload a video file to music-videos/{filename}
 * DELETE /api/admin/music-videos?key=music-videos/foo.mp4 → delete a video
 */

import { parseMusicVideoFilename, isSupportedVideoFile } from "../../../src/lib/music-video-parser";

interface Env {
  STORAGE: R2Bucket;
  R2_PUBLIC_URL: string;
}

const MAX_SIZE = 500 * 1024 * 1024; // 500 MB
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const formData = await context.request.formData();
    const file = formData.get("file") as File | null;

    if (!file) { return json({ error: "No file provided" }, 400); }
    if (file.size > MAX_SIZE) {
      return json({ error: `File exceeds ${MAX_SIZE / 1024 / 1024} MB limit` }, 400);
    }
    if (!VIDEO_TYPES.includes(file.type) && !isSupportedVideoFile(file.name)) {
      return json({ error: "Unsupported file type. Use .mp4, .webm, .mov, or .m4v" }, 400);
    }

    // Sanitise filename: strip path separators, keep the rest intact so the
    // metadata parser can read Artist - Title format from the key.
    const safeName = file.name.replace(/[/\\]/g, "_");
    const key = `Music Videos/${safeName}`;

    const durationSeconds = parseInt(formData.get("durationSeconds") as string ?? "0", 10) || 0;

    const buffer = await file.arrayBuffer();
    await context.env.STORAGE.put(key, buffer, {
      httpMetadata: { contentType: file.type || "video/mp4" },
      customMetadata: { durationSeconds: String(durationSeconds) },
    });

    const publicBase = context.env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";
    const publicUrl = `${publicBase}/${key.split("/").map(encodeURIComponent).join("/")}`;
    const metadata = parseMusicVideoFilename(key);

    return json({ key, publicUrl, metadata }, 201);
  } catch (err) {
    console.error("Music video upload error:", err);
    return json({ error: err instanceof Error ? err.message : "Upload failed" }, 500);
  }
}

export async function onRequestDelete(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const key = url.searchParams.get("key");
    if (!key) { return json({ error: "Missing key" }, 400); }
    if (!key.startsWith("Music Videos/")) {
      return json({ error: "Key must be under Music Videos/" }, 400);
    }

    await context.env.STORAGE.delete(key);
    return json({ success: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Delete failed" }, 500);
  }
}
