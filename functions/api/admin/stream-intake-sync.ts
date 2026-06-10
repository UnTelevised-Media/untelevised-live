/**
 * Admin control endpoint for file-URL stream intake synchronized playback.
 * POST /api/admin/stream-intake-sync?action=play  → start sync session
 * POST /api/admin/stream-intake-sync?action=stop  → end sync session
 *
 * On play, stores { isActive: true, videoStartedAt: Date.now() } in KV.
 * All viewers compute seekTo = (Date.now() - videoStartedAt) / 1000 to join at the same position.
 */

import { requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  JWT_SECRET: string;
}

const KV_KEY = "stream_intake_sync";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
  const { request, env } = context;

  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) return (authResult as unknown as { response: Response }).response;

  const url = new URL(request.url);
  const action = url.searchParams.get("action");

  if (action === "play") {
    const state = { isActive: true, videoStartedAt: Date.now() };
    await env.CACHE.put(KV_KEY, JSON.stringify(state));
    return json({ isActive: true, videoStartedAt: state.videoStartedAt }, 201);
  }

  if (action === "stop") {
    const raw = await env.CACHE.get(KV_KEY);
    const prev = raw ? (JSON.parse(raw) as { videoStartedAt?: number }) : {};
    const state = { isActive: false, videoStartedAt: prev.videoStartedAt ?? 0 };
    await env.CACHE.put(KV_KEY, JSON.stringify(state));
    return json({ isActive: false });
  }

  return json({ error: "Unknown action. Use action=play|stop" }, 400);
}
