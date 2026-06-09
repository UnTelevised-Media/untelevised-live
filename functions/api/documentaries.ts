/**
 * Cloudflare Pages Function — Documentaries API
 * GET /api/documentaries → list R2 Documentaries/ objects with parsed metadata
 */

interface Env {
  STORAGE: R2Bucket;
  R2_PUBLIC_URL: string;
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

function isSupportedVideoFile(key: string): boolean {
  return /\.(mp4|webm|mov|m4v)$/i.test(key);
}

function parseVideoFilename(key: string): { title: string; releaseYear?: number } {
  const filename = (key.split("/").pop() ?? key).replace(/\.(mp4|webm|mov|m4v)$/i, "");
  const yearMatch = filename.match(/\[(\d{4})\]/);
  const releaseYear = yearMatch ? parseInt(yearMatch[1]!, 10) : undefined;
  const title = filename.replace(/\s*\[\d{4}\]\s*/g, "").trim() || filename;
  return { title, releaseYear };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const publicBase = context.env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";

    const listResult = await context.env.STORAGE.list({
      prefix: "Documentaries/",
      limit: 1000,
    });

    const documentaries = listResult.objects
      .filter((obj) => isSupportedVideoFile(obj.key))
      .map((obj) => ({
        key: obj.key,
        publicUrl: `${publicBase}/${obj.key.split("/").map(encodeURIComponent).join("/")}`,
        metadata: parseVideoFilename(obj.key),
        size: obj.size,
      }));

    return json({ documentaries });
  } catch (error) {
    console.error("Documentaries listing error:", error);
    return json(
      { error: error instanceof Error ? error.message : "Failed to list documentaries" },
      500
    );
  }
}
