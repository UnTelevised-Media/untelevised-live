/**
 * Public sync-state endpoint for the file-URL stream intake player.
 * GET /api/stream-intake/state → { isActive, videoStartedAt }
 * All viewers hit this to compute their seek-to position.
 */

interface Env {
  CACHE: KVNamespace;
}

const KV_KEY = "stream_intake_sync";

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

export async function onRequestGet(context: { env: Env }) {
  const raw = await context.env.CACHE.get(KV_KEY);
  if (!raw) return json({ isActive: false });

  const state = JSON.parse(raw) as { isActive: boolean; videoStartedAt: number };
  if (!state.isActive) return json({ isActive: false });

  return json({ isActive: true, videoStartedAt: state.videoStartedAt });
}
