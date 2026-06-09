/**
 * Cloudflare Pages Function — Media Library Stats
 * GET /api/admin/media-stats → aggregated counts, sizes, and durations for all three libraries
 */

interface Env {
  STORAGE: R2Bucket;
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

function isVideoFile(key: string): boolean {
  return /\.(mp4|webm|mov|m4v)$/i.test(key);
}

function summarize(objects: R2Object[]) {
  const files = objects.filter((o) => isVideoFile(o.key));
  let totalSize = 0;
  let totalDuration = 0;
  let lastUploaded: Date | null = null;

  for (const obj of files) {
    totalSize += obj.size;
    const dur = parseInt(obj.customMetadata?.durationSeconds ?? "0", 10);
    if (dur > 0) totalDuration += dur;
    if (!lastUploaded || obj.uploaded > lastUploaded) lastUploaded = obj.uploaded;
  }

  return {
    count: files.length,
    totalSize,
    totalDuration,
    lastUploaded: lastUploaded?.toISOString() ?? null,
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const [mvResult, docResult, troubleResult] = await Promise.all([
      context.env.STORAGE.list({ prefix: "Music Videos/", limit: 1000, include: ["customMetadata"] }),
      context.env.STORAGE.list({ prefix: "Documentaries/", limit: 1000, include: ["customMetadata"] }),
      context.env.STORAGE.list({ prefix: "Trouble/", limit: 1000, include: ["customMetadata"] }),
    ]);

    const libraries = {
      "music-videos": summarize(mvResult.objects),
      documentaries: summarize(docResult.objects),
      trouble: summarize(troubleResult.objects),
    };

    return json({ libraries });
  } catch (error) {
    console.error("Media stats error:", error);
    return json({ error: error instanceof Error ? error.message : "Failed to load stats" }, 500);
  }
}
