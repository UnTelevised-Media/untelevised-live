/**
 * POST /api/auth/register
 */

import { signJWT } from "../../lib/jwt";
import { getUserByUsername, getUserByEmail, insertUser, getUserCount } from "../../lib/db";

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface RegisterRequest {
  username: string;
  email?: string;
  password: string;
  displayName?: string;
}

function ok(data: object) {
  return new Response(JSON.stringify({ success: true, ...data, timestamp: new Date().toISOString() }), {
    status: 201,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

function err(error: string, details?: unknown, status = 400) {
  return new Response(JSON.stringify({ success: false, error, details, timestamp: new Date().toISOString() }), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

function generateId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`${password}untelevised_salt_2024`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

const ROLE_PERMISSIONS: Record<string, string[]> = {
  viewer: ["chat.send", "stream.view", "reaction.add"],
  admin: [
    "chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode",
    "chat.filter.manage","stream.view","stream.create","stream.manage","stream.suggest",
    "stream.vote","user.ban","user.kick","user.timeout","user.role.assign",
    "user.profile.moderate","user.history.view","moderation.log.view",
    "moderation.appeals.manage","admin.access","video.mode.switch","video.layout.manage",
    "video.streams.assign","layout.create","announcement.manage","settings.manage","reaction.add",
  ],
};

function validateRequest(body: unknown): body is RegisterRequest {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  if (typeof b.username !== "string" || b.username.length < 3 || b.username.length > 30 || !/^[a-zA-Z0-9_-]+$/.test(b.username)) return false;
  if (typeof b.password !== "string" || b.password.length < 6 || b.password.length > 128) return false;
  if (b.email !== undefined && (typeof b.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email))) return false;
  if (b.displayName !== undefined && (typeof b.displayName !== "string" || b.displayName.length > 50)) return false;
  return true;
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = await request.json();
    if (!validateRequest(body)) {
      return err("Invalid registration data. Username must be 3-30 alphanumeric characters, password must be 6-128 characters.", null, 400);
    }

    const { username, email, password, displayName } = body;

    if (await getUserByUsername(env.DB, username)) {
      return err("Username is already taken", { field: "username" }, 409);
    }
    if (email && await getUserByEmail(env.DB, email)) {
      return err("Email is already registered", { field: "email" }, 409);
    }

    const count = await getUserCount(env.DB);
    const role = count === 0 ? "admin" : "viewer";
    const now = new Date().toISOString();
    const userId = generateId();

    await insertUser(env.DB, {
      id: userId,
      username,
      email: email ?? null,
      display_name: displayName ?? username,
      role,
      permissions: JSON.stringify(ROLE_PERMISSIONS[role] ?? ROLE_PERMISSIONS.viewer),
      password_hash: await hashPassword(password),
      avatar: null,
      is_guest: 0,
      created_at: now,
      last_active_at: now,
    });

    const permissions = ROLE_PERMISSIONS[role] ?? ROLE_PERMISSIONS.viewer ?? [];
    const token = await signJWT(
      { sub: userId, username, displayName: displayName ?? username, role, permissions, isGuest: false, email },
      env.JWT_SECRET,
      30 * 24 * 60 * 60
    );

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["user_registered", userId], doubles: [Date.now()], indexes: ["auth"] });
    } catch { /* analytics non-fatal */ }

    return ok({
      user: { id: userId, username, email, displayName: displayName ?? username, role, permissions, isGuest: false, createdAt: now, lastActiveAt: now },
      sessionToken: token,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      message: "Registration successful",
    });
  } catch (error) {
    console.error("Registration error:", error);
    if (error instanceof SyntaxError) return err("Invalid JSON in request body", null, 400);
    return err("Registration failed", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
