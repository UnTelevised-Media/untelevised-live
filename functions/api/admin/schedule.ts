/**
 * Cloudflare Pages Function — Admin Schedule API
 * GET    /api/admin/schedule        → list all slots
 * POST   /api/admin/schedule        → create a slot
 * PATCH  /api/admin/schedule        → update a slot (id in body)
 * DELETE /api/admin/schedule?id=… → delete a slot
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  NEXT_PUBLIC_SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}

// ─── Supabase REST helpers ────────────────────────────────────────────────────

function sbHeaders(env: Env, extra?: Record<string, string>) {
  return {
    "apikey":        env.SUPABASE_SERVICE_ROLE_KEY,
    "Authorization": `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type":  "application/json",
    ...extra,
  };
}

const TABLE = "schedule_slots";

function sbUrl(env: Env, query = "") {
  return `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${TABLE}${query}`;
}

import { BROADCAST_TYPE_VALUES } from "../../../src/lib/schedule/values";

// ─── Validation ───────────────────────────────────────────────────────────────

function validateSlotFields(data: Record<string, unknown>): string | null {
  const { title, broadcast_type, day_of_week, start_hour, end_hour } = data;
  if (typeof title !== "string" || title.trim().length === 0) { return "title is required"; }
  if (!BROADCAST_TYPE_VALUES.includes(broadcast_type as typeof BROADCAST_TYPE_VALUES[number])) { return "invalid broadcast_type"; }
  if (typeof day_of_week !== "number" || day_of_week < 0 || day_of_week > 6) { return "day_of_week must be 0–6"; }
  if (typeof start_hour !== "number" || start_hour < 0 || start_hour > 23) { return "start_hour must be 0–23"; }
  if (typeof end_hour !== "number" || end_hour < 1 || end_hour > 24) { return "end_hour must be 1–24"; }
  if (end_hour <= start_hour) { return "end_hour must be after start_hour"; }
  return null;
}

// ─── Response helpers ─────────────────────────────────────────────────────────

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

function err(message: string, status = 400) {
  return json({ error: message }, status);
}

// ─── Handlers ─────────────────────────────────────────────────────────────────

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const res = await fetch(
    sbUrl(context.env, `?select=*&order=day_of_week.asc,start_hour.asc`),
    { headers: sbHeaders(context.env) }
  );
  if (!res.ok) { return err(await res.text(), 500); }
  const slots: unknown = await res.json();
  return json({ slots });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  let body: Record<string, unknown>;
  try {
    body = (await context.request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON");
  }

  const validationError = validateSlotFields(body);
  if (validationError) { return err(validationError); }

  const res = await fetch(sbUrl(context.env), {
    method:  "POST",
    headers: sbHeaders(context.env, { "Prefer": "return=representation" }),
    body:    JSON.stringify(body),
  });
  if (!res.ok) { return err(await res.text(), 500); }
  const rows: unknown[] = (await res.json()) as unknown[];
  return json({ slot: rows[0] }, 201);
}

export async function onRequestPatch(context: { request: Request; env: Env }) {
  let body: Record<string, unknown>;
  try {
    body = (await context.request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON");
  }

  const { id, ...fields } = body;
  if (!id || typeof id !== "string") { return err("Missing id"); }

  // Validate only the fields that are present
  if (
    fields.broadcast_type !== undefined &&
    !BROADCAST_TYPE_VALUES.includes(fields.broadcast_type as typeof BROADCAST_TYPE_VALUES[number])
  ) {
    return err("invalid broadcast_type");
  }
  if (
    fields.start_hour !== undefined && fields.end_hour !== undefined &&
    typeof fields.start_hour === "number" && typeof fields.end_hour === "number" &&
    fields.end_hour <= fields.start_hour
  ) {
    return err("end_hour must be after start_hour");
  }

  const res = await fetch(sbUrl(context.env, `?id=eq.${encodeURIComponent(id)}`), {
    method:  "PATCH",
    headers: sbHeaders(context.env, { "Prefer": "return=representation" }),
    body:    JSON.stringify(fields),
  });
  if (!res.ok) { return err(await res.text(), 500); }
  const rows: unknown[] = (await res.json()) as unknown[];
  return json({ slot: rows[0] });
}

export async function onRequestDelete(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const id  = url.searchParams.get("id");
  if (!id) { return err("Missing id"); }

  const res = await fetch(sbUrl(context.env, `?id=eq.${encodeURIComponent(id)}`), {
    method:  "DELETE",
    headers: sbHeaders(context.env),
  });
  if (!res.ok) { return err(await res.text(), 500); }
  return json({ success: true });
}
