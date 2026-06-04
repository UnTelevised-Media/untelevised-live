/**
 * GET /api/auth/username?username=x  – availability check
 * PUT /api/auth/username              – change username
 */

import { authenticate } from "../../lib/auth-middleware";
import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { getUserByUsername, updateUser } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

const RESERVED = new Set(["admin","administrator","mod","moderator","system","bot","api","support","help","guest","anonymous","user","username","null","undefined","root","test","demo","example","sample"]);

function validateUsername(username: string): { valid: boolean; error?: string } {
  const t = username.trim();
  if (t.length < 3) return { valid: false, error: "Username must be at least 3 characters long" };
  if (t.length > 20) return { valid: false, error: "Username must be no more than 20 characters long" };
  if (!/^[a-zA-Z0-9_]+$/.test(t)) return { valid: false, error: "Username can only contain letters, numbers, and underscores" };
  if (t.startsWith("_") || t.endsWith("_")) return { valid: false, error: "Username cannot start or end with an underscore" };
  if (RESERVED.has(t.toLowerCase())) return { valid: false, error: "This username is reserved" };
  return { valid: true };
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await authenticate(context.request, context.env);
  const currentUserId = auth.success ? auth.auth.user.id : undefined;

  const url = new URL(context.request.url);
  const username = url.searchParams.get("username");
  if (!username) return createErrorResponse("Username parameter is required", null, 400);

  const validation = validateUsername(username);
  if (!validation.valid) return createSuccessResponse({ available: false, reason: validation.error });

  const existing = await getUserByUsername(context.env.DB, username);
  const available = !existing || existing.id === currentUserId;

  return createSuccessResponse({ available, username: username.trim(), reason: available ? "Username is available" : "Username is already taken" });
}

export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const auth = await authenticate(request, env);
  if (!auth.success) return auth.response;

  try {
    const { newUsername } = await request.json() as { newUsername?: string };
    if (!newUsername) return createErrorResponse("New username is required", null, 400);

    const validation = validateUsername(newUsername);
    if (!validation.valid) return createErrorResponse(validation.error!, null, 400);

    const existing = await getUserByUsername(env.DB, newUsername);
    if (existing && existing.id !== auth.auth.user.id) return createErrorResponse("Username is already taken", null, 409);

    await updateUser(env.DB, auth.auth.user.id, { username: newUsername, last_active_at: new Date().toISOString() });

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["username_changed", auth.auth.user.id, newUsername], doubles: [Date.now()], indexes: ["auth", "username"] });
    } catch { /* non-fatal */ }

    return createSuccessResponse({ user: { id: auth.auth.user.id, username: newUsername }, message: "Username updated successfully" });
  } catch (error) {
    console.error("Username change error:", error);
    return createErrorResponse("Failed to update username", null, 500);
  }
}
