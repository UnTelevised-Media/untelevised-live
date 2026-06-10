/**
 * Cloudflare Pages Function — Documentaries API
 * GET /api/documentaries → list R2 Documentaries/ objects with parsed metadata
 * Returns title, director, and year parsed from "Title [Director] (YYYY)" filenames.
 */

import { parseDocumentaryFilename, isSupportedDocumentaryFile } from "../../src/lib/documentary-parser";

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
      .filter((obj) => isSupportedDocumentaryFile(obj.key))
      .map((obj) => ({
        key: obj.key,
        publicUrl: `${publicBase}/${obj.key.split("/").map(encodeURIComponent).join("/")}`,
        metadata: parseDocumentaryFilename(obj.key),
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
