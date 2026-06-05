/**
 * Cloudflare Pages Function — Admin RMTV Controls
 * POST /api/admin/rmtv?action=start  → shuffle playlist, write KV, begin session
 * POST /api/admin/rmtv?action=skip   → advance to next video
 * POST /api/admin/rmtv?action=stop   → end music video mode
 * DELETE /api/admin/rmtv?key=...     → remove video from R2 + playlist
 */

import { isSupportedVideoFile, parseMusicVideoFilename } from "../../../src/lib/music-video-parser";
import type { RmtvKvState } from "../rmtv/state";

interface Env {
  CACHE: KVNamespace;
  STORAGE: R2Bucket;
  R2_PUBLIC_URL?: string;
}

const KV_KEY = "rmtv_state";
const PUBLIC_BASE = "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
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

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const action = url.searchParams.get("action");
  const base = context.env.R2_PUBLIC_URL ?? PUBLIC_BASE;

  if (action === "start") {
    const result = await context.env.STORAGE.list({ prefix: "Music Videos/", limit: 1000 });
    const playlist = result.objects
      .filter((o) => isSupportedVideoFile(o.key))
      .map((o) => o.key);

    if (playlist.length === 0) {
      return json({ error: "No videos found under Music Videos/" }, 404);
    }

    const shuffled = shuffle(playlist);
    const state: RmtvKvState = {
      isActive: true,
      playlist: shuffled,
      currentIndex: 0,
      videoStartedAt: Date.now(),
    };
    await context.env.CACHE.put(KV_KEY, JSON.stringify(state));

    const key = shuffled[0]!;
    return json({
      isActive: true,
      currentKey: key,
      publicUrl: keyToUrl(key, base),
      metadata: parseMusicVideoFilename(key),
      videoStartedAt: state.videoStartedAt,
      currentIndex: 0,
      total: shuffled.length,
    }, 201);
  }

  if (action === "skip") {
    const raw = await context.env.CACHE.get(KV_KEY);
    if (!raw) { return json({ error: "No active session" }, 404); }
    const state: RmtvKvState = JSON.parse(raw);
    const nextIndex = (state.currentIndex + 1) % state.playlist.length;
    const updated: RmtvKvState = { ...state, currentIndex: nextIndex, videoStartedAt: Date.now() };
    await context.env.CACHE.put(KV_KEY, JSON.stringify(updated));
    const key = updated.playlist[nextIndex]!;
    return json({
      isActive: true,
      currentIndex: nextIndex,
      currentKey: key,
      publicUrl: keyToUrl(key, base),
      metadata: parseMusicVideoFilename(key),
      videoStartedAt: updated.videoStartedAt,
      total: updated.playlist.length,
    });
  }

  if (action === "stop") {
    const raw = await context.env.CACHE.get(KV_KEY);
    const prev: Partial<RmtvKvState> = raw ? JSON.parse(raw) : {};
    const stopped: RmtvKvState = {
      isActive: false,
      playlist: prev.playlist ?? [],
      currentIndex: prev.currentIndex ?? 0,
      videoStartedAt: prev.videoStartedAt ?? 0,
    };
    await context.env.CACHE.put(KV_KEY, JSON.stringify(stopped));
    return json({ isActive: false });
  }

  return json({ error: "Unknown action. Use action=start|skip|stop" }, 400);
}

export async function onRequestDelete(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const key = url.searchParams.get("key");
  if (!key || !key.startsWith("Music Videos/")) {
    return json({ error: "key must start with Music Videos/" }, 400);
  }

  // Remove from R2
  await context.env.STORAGE.delete(key);

  // Remove from active playlist if present
  const raw = await context.env.CACHE.get(KV_KEY);
  if (raw) {
    const state: RmtvKvState = JSON.parse(raw);
    const idx = state.playlist.indexOf(key);
    if (idx !== -1) {
      const newPlaylist = state.playlist.filter((k) => k !== key);
      let newIndex = state.currentIndex;
      if (newIndex >= newPlaylist.length) { newIndex = 0; }
      else if (idx < state.currentIndex) { newIndex = state.currentIndex - 1; }
      const updated: RmtvKvState = {
        ...state,
        playlist: newPlaylist,
        currentIndex: newIndex,
        videoStartedAt: idx === state.currentIndex ? Date.now() : state.videoStartedAt,
        isActive: newPlaylist.length > 0 && state.isActive,
      };
      await context.env.CACHE.put(KV_KEY, JSON.stringify(updated));
    }
  }

  return json({ success: true, key });
}
