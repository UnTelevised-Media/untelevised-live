/**
 * Admin-only R2 file browser.
 * GET /api/admin/r2-browser             → all video files across known buckets
 * GET /api/admin/r2-browser?prefix=X/   → files under a specific prefix
 */

import { requirePermission } from "../../lib/auth-middleware";
import { parseMusicVideoFilename, isSupportedVideoFile } from "../../../src/lib/music-video-parser";
import { parseDocumentaryFilename } from "../../../src/lib/documentary-parser";

interface Env {
  STORAGE: R2Bucket;
  JWT_SECRET: string;
  R2_PUBLIC_URL: string;
}

export interface R2BrowserItem {
  key: string;
  publicUrl: string;
  size: number;
  bucket: string;
  title: string;
  subtitle: string;
}

// Known top-level R2 "buckets" (prefixes)
const BUCKETS = [
  { prefix: "Music Videos/",  label: "Music Videos"  },
  { prefix: "Documentaries/", label: "Documentaries" },
  { prefix: "Trouble/",       label: "Trouble"       },
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

function keyToUrl(base: string, key: string): string {
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

function getDisplayMeta(key: string): { title: string; subtitle: string } {
  if (key.startsWith("Music Videos/")) {
    const m = parseMusicVideoFilename(key);
    const title = m.title
      ? `${m.artist} — ${m.title}`
      : m.artist;
    const parts: string[] = [];
    if (m.album) parts.push(m.album);
    if (m.releaseYear) parts.push(String(m.releaseYear));
    return { title, subtitle: parts.join(" · ") };
  }
  if (key.startsWith("Documentaries/")) {
    const m = parseDocumentaryFilename(key);
    const parts: string[] = [];
    if (m.director) parts.push(`dir. ${m.director}`);
    if (m.year) parts.push(String(m.year));
    return { title: m.title, subtitle: parts.join(" · ") };
  }
  const base = (key.split("/").pop() ?? key).replace(/\.[^.]+$/, "");
  return { title: base, subtitle: "" };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  const auth = await requirePermission("video.mode.switch")(request, env);
  if (!auth.success) return (auth as unknown as { response: Response }).response;

  const url = new URL(request.url);
  const prefix = url.searchParams.get("prefix") ?? "";
  const publicBase = env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";

  const prefixesToFetch = prefix
    ? [prefix]
    : BUCKETS.map((b) => b.prefix);

  const items: R2BrowserItem[] = [];

  for (const p of prefixesToFetch) {
    const result = await env.STORAGE.list({ prefix: p, limit: 1000 });
    for (const obj of result.objects) {
      if (!isSupportedVideoFile(obj.key)) continue;
      const bucketLabel =
        BUCKETS.find((b) => obj.key.startsWith(b.prefix))?.label ?? "Files";
      const { title, subtitle } = getDisplayMeta(obj.key);
      items.push({
        key: obj.key,
        publicUrl: keyToUrl(publicBase, obj.key),
        size: obj.size,
        bucket: bucketLabel,
        title,
        subtitle,
      });
    }
  }

  return json({ items, total: items.length });
}
