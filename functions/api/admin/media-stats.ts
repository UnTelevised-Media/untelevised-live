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
    // `include` is valid Cloudflare R2 API but absent from the workers-types typedef;
    // cast through unknown to suppress the excess-property error at compile time.
    const listOpts = (prefix: string) =>
      ({ prefix, limit: 1000, include: ["customMetadata"] } as unknown as R2ListOptions);

    const [mvResult, docResult, troubleResult] = await Promise.all([
      context.env.STORAGE.list(listOpts("Music Videos/")),
      context.env.STORAGE.list(listOpts("Documentaries/")),
      context.env.STORAGE.list(listOpts("Trouble/")),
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
