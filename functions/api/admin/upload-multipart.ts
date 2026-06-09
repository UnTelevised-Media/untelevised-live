/**
 * Cloudflare Pages Function — Shared multipart upload handler
 *
 * Used for files too large to POST in a single request (Cloudflare caps
 * request bodies at 100 MB). The client splits the file into ≤50 MB chunks
 * and drives a three-phase protocol:
 *
 *   POST ?action=initiate&library=X  { filename, contentType, durationSeconds }
 *     → { uploadId, key }
 *
 *   PUT  ?uploadId=U&key=K&partNumber=N&library=X   (body = raw chunk bytes)
 *     → { partNumber, etag }
 *
 *   POST ?action=complete&library=X  { uploadId, key, parts: [{partNumber,etag}] }
 *     → { key, publicUrl }
 *
 *   DELETE ?uploadId=U&key=K&library=X  (abort — releases orphaned R2 storage)
 *     → { success: true }
 */

interface Env {
  STORAGE: R2Bucket;
  R2_PUBLIC_URL: string;
}

const LIBRARY_PREFIXES: Record<string, string> = {
  "music-videos": "Music Videos/",
  documentaries: "Documentaries/",
  trouble: "Trouble/",
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

function getPrefix(url: URL): string | null {
  return LIBRARY_PREFIXES[url.searchParams.get("library") ?? ""] ?? null;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

// ── Initiate & Complete ────────────────────────────────────────────────────────

export async function onRequestPost(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const action = url.searchParams.get("action");
  const prefix = getPrefix(url);
  if (!prefix) return json({ error: "Invalid or missing library param" }, 400);

  if (action === "initiate") {
    try {
      const { filename, contentType, durationSeconds } = await context.request.json() as {
        filename: string;
        contentType?: string;
        durationSeconds?: number;
      };
      if (!filename) return json({ error: "filename required" }, 400);

      const safeName = filename.replace(/[/\\]/g, "_");
      const key = `${prefix}${safeName}`;

      const mp = await context.env.STORAGE.createMultipartUpload(key, {
        httpMetadata: { contentType: contentType || "video/mp4" },
        customMetadata: { durationSeconds: String(durationSeconds ?? 0) },
      });

      return json({ uploadId: mp.uploadId, key });
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : "Initiate failed" }, 500);
    }
  }

  if (action === "complete") {
    try {
      const { uploadId, key, parts } = await context.request.json() as {
        uploadId: string;
        key: string;
        parts: { partNumber: number; etag: string }[];
      };
      if (!key.startsWith(prefix)) return json({ error: "Key prefix mismatch" }, 400);

      const mp = context.env.STORAGE.resumeMultipartUpload(key, uploadId);
      await mp.complete(parts);

      const publicBase = context.env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";
      const publicUrl = `${publicBase}/${key.split("/").map(encodeURIComponent).join("/")}`;

      return json({ key, publicUrl }, 201);
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : "Complete failed" }, 500);
    }
  }

  return json({ error: "Unknown action" }, 400);
}

// ── Upload part ───────────────────────────────────────────────────────────────

export async function onRequestPut(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const uploadId = url.searchParams.get("uploadId");
  const key = url.searchParams.get("key");
  const partNumber = parseInt(url.searchParams.get("partNumber") ?? "1", 10);
  const prefix = getPrefix(url);

  if (!prefix || !key || !uploadId) return json({ error: "Missing params" }, 400);
  if (!key.startsWith(prefix)) return json({ error: "Key prefix mismatch" }, 400);
  if (!context.request.body) return json({ error: "No body" }, 400);

  try {
    const mp = context.env.STORAGE.resumeMultipartUpload(key, uploadId);
    const part = await mp.uploadPart(partNumber, context.request.body);
    return json({ partNumber: part.partNumber, etag: part.etag });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Part upload failed" }, 500);
  }
}

// ── Abort ─────────────────────────────────────────────────────────────────────

export async function onRequestDelete(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const uploadId = url.searchParams.get("uploadId");
  const key = url.searchParams.get("key");
  const prefix = getPrefix(url);

  if (!prefix || !key || !uploadId) return json({ error: "Missing params" }, 400);
  if (!key.startsWith(prefix)) return json({ error: "Key prefix mismatch" }, 400);

  try {
    const mp = context.env.STORAGE.resumeMultipartUpload(key, uploadId);
    await mp.abort();
    return json({ success: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Abort failed" }, 500);
  }
}
