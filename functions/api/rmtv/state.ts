/**
 * Cloudflare Pages Function — RMTV Synced State (public)
 * GET  /api/rmtv/state        → current video + seek position for all clients
 * POST /api/rmtv/state        → advance from { fromIndex: N } (race-safe)
 */

import { parseMusicVideoFilename } from "../../../src/lib/music-video-parser";

export interface RmtvKvState {
  isActive: boolean;
  playlist: string[];     // R2 keys
  currentIndex: number;
  videoStartedAt: number; // ms unix timestamp
}

interface Env {
  CACHE: KVNamespace;
  R2_PUBLIC_URL?: string;
}

const KV_KEY = "rmtv_state";
const PUBLIC_BASE = "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

function keyToUrl(key: string, base: string) {
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet(context: { env: Env }) {
  const raw = await context.env.CACHE.get(KV_KEY);
  if (!raw) { return json({ isActive: false }); }

  const state: RmtvKvState = JSON.parse(raw);
  if (!state.isActive || !state.playlist.length) { return json({ isActive: false }); }

  const key = state.playlist[state.currentIndex % state.playlist.length] ?? state.playlist[0]!;
  const base = context.env.R2_PUBLIC_URL ?? PUBLIC_BASE;

  return json({
    isActive: true,
    currentKey: key,
    publicUrl: keyToUrl(key, base),
    metadata: parseMusicVideoFilename(key),
    videoStartedAt: state.videoStartedAt,
    currentIndex: state.currentIndex,
    total: state.playlist.length,
  });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  let body: { fromIndex: number };
  try { body = await context.request.json() as { fromIndex: number }; }
  catch { return json({ error: "Invalid JSON" }, 400); }

  const raw = await context.env.CACHE.get(KV_KEY);
  if (!raw) { return json({ error: "No active session" }, 404); }

  const state: RmtvKvState = JSON.parse(raw);
  if (!state.isActive) { return json({ isActive: false }); }

  // Only the first client to call for this index wins
  if (state.currentIndex !== body.fromIndex) {
    return json({ isActive: true, currentIndex: state.currentIndex, advanced: false });
  }

  const nextIndex = (state.currentIndex + 1) % state.playlist.length;
  const updated: RmtvKvState = { ...state, currentIndex: nextIndex, videoStartedAt: Date.now() };
  await context.env.CACHE.put(KV_KEY, JSON.stringify(updated));

  const key = updated.playlist[nextIndex]!;
  const base = context.env.R2_PUBLIC_URL ?? PUBLIC_BASE;

  return json({
    isActive: true,
    currentIndex: nextIndex,
    currentKey: key,
    publicUrl: keyToUrl(key, base),
    metadata: parseMusicVideoFilename(key),
    videoStartedAt: updated.videoStartedAt,
    total: updated.playlist.length,
    advanced: true,
  });
}
