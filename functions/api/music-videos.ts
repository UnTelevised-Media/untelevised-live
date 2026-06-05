/**
 * Cloudflare Pages Function — Music Videos API
 * GET /api/music-videos → list R2 music-videos/ objects with parsed metadata
 */

import { parseMusicVideoFilename, isSupportedVideoFile } from "../../src/lib/music-video-parser";

interface Env {
  STORAGE: R2Bucket;
  R2_PUBLIC_URL: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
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

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const publicBase = context.env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";

    const listResult = await context.env.STORAGE.list({
      prefix: "Music Videos/",
      limit: 1000,
    });

    const videos = listResult.objects
      .filter((obj) => isSupportedVideoFile(obj.key))
      .map((obj) => ({
        key: obj.key,
        // Encode each path segment so spaces become %20 in the URL
        publicUrl: `${publicBase}/${obj.key.split("/").map(encodeURIComponent).join("/")}`,
        metadata: parseMusicVideoFilename(obj.key),
      }));

    try {
      context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["music_videos_listed"],
        doubles: [Date.now(), videos.length],
        indexes: ["rmtv", "list"],
      });
    } catch {
      // analytics failure is non-fatal
    }

    return json({ videos });
  } catch (error) {
    console.error("Music videos listing error:", error);
    return json(
      { error: error instanceof Error ? error.message : "Failed to list music videos" },
      500
    );
  }
}
