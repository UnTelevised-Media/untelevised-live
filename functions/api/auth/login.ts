/**
 * POST /api/auth/login
 */

import { signJWT } from "../../lib/jwt";
import { getUserByUsername, updateUser } from "../../lib/db";
import { getUserPermissions } from "../../lib/auth-middleware";

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function ok(data: object) {
  return new Response(JSON.stringify({ success: true, ...data, timestamp: new Date().toISOString() }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

function err(error: string, details?: unknown, status = 400) {
  return new Response(JSON.stringify({ success: false, error, details, timestamp: new Date().toISOString() }), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`${password}untelevised_salt_2024`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = await request.json() as { username?: string; password?: string };
    const { username, password } = body;

    if (!username || !password || username.length < 3 || username.length > 30 || password.length < 6) {
      return err("Invalid login request.", null, 400);
    }

    const user = await getUserByUsername(env.DB, username);
    if (!user) return err("Invalid username or password", null, 401);

    const hash = await hashPassword(password);
    if (hash !== user.password_hash) return err("Invalid username or password", null, 401);

    const now = new Date().toISOString();
    await updateUser(env.DB, user.id, { last_active_at: now });

    // Always derive permissions from role — never trust the stored column,
    // which can be stale if the role was changed after the account was created.
    const permissions: string[] = getUserPermissions(user.role);
    const token = await signJWT(
      { sub: user.id, username: user.username, displayName: user.display_name, role: user.role, permissions, isGuest: false, email: user.email ?? undefined, avatar: user.avatar ?? undefined },
      env.JWT_SECRET,
      30 * 24 * 60 * 60
    );

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["user_login", user.id, user.role], doubles: [Date.now()], indexes: ["auth"] });
    } catch { /* analytics non-fatal */ }

    return ok({
      user: { id: user.id, username: user.username, email: user.email, displayName: user.display_name, role: user.role, permissions, isGuest: false, avatar: user.avatar, createdAt: user.created_at, lastActiveAt: now },
      sessionToken: token,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      message: "Login successful",
    });
  } catch (error) {
    console.error("Login error:", error);
    if (error instanceof SyntaxError) return err("Invalid JSON in request body", null, 400);
    return err("Login failed", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
