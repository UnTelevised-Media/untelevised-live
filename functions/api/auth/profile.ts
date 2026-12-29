/**
 * GET /api/auth/profile  – get current user profile
 * PUT /api/auth/profile  – update display name / email
 */

import { authenticate, requireAdmin, getUserPermissions } from "../../lib/auth-middleware";
import { getUserById, updateUser, getUserByEmail } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function ok(data: object) {
  return new Response(JSON.stringify({ success: true, ...data, timestamp: new Date().toISOString() }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
function err(error: string, details?: unknown, status = 400) {
  return new Response(JSON.stringify({ success: false, error, details, timestamp: new Date().toISOString() }), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

const ROLE_RANK: Record<string, number> = { viewer: 1, trusted: 2, curator: 3, moderator: 4, streamer: 5, admin: 6, owner: 7 };

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await authenticate(context.request, context.env);
  if (!auth.success) return auth.response;

  // Always re-fetch from D1 so role is never stale from an old JWT
  const fresh = await getUserById(context.env.DB, auth.auth.user.id);
  if (!fresh) return err("User not found", null, 404);

  // Derive permissions from the current role — never trust the stored column
  const permissions = getUserPermissions(fresh.role);
  return ok({
    user: {
      id: fresh.id,
      username: fresh.username,
      email: fresh.email,
      displayName: fresh.display_name,
      role: fresh.role,
      permissions,
      isGuest: fresh.is_guest === 1,
      avatar: fresh.avatar,
      createdAt: fresh.created_at,
      lastActiveAt: fresh.last_active_at,
    },
  });
}

export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const auth = await authenticate(request, env);
  if (!auth.success) return auth.response;

  try {
    const body = await request.json() as Record<string, unknown>;
    const url = new URL(request.url);

    if (url.searchParams.get("action") === "update-role") {
      const adminAuth = await requireAdmin()(request, env);
      if (!adminAuth.success) return adminAuth.response;

      const { userId, role } = body as { userId: string; role: string };
      if (!userId || !role || !["viewer","trusted","curator","moderator","streamer","admin","owner"].includes(role)) {
        return err("Invalid role update request", null, 400);
      }

      const target = await getUserById(env.DB, userId);
      if (!target) return err("User not found", null, 404);

      const ownRank = ROLE_RANK[adminAuth.auth.user.role] ?? 0;
      if ((ROLE_RANK[target.role] ?? 0) > ownRank || (ROLE_RANK[role] ?? 0) > ownRank) {
        return err("You can't change or assign a role above your own", null, 403);
      }

      // Sync permissions column so the stored value matches the role
      const newPermissions = getUserPermissions(role);
      await updateUser(env.DB, userId, {
        role,
        permissions: JSON.stringify(newPermissions),
        last_active_at: new Date().toISOString(),
      });

      try {
        await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["user_role_updated", userId, role], doubles: [Date.now()], indexes: ["admin"] });
      } catch { /* non-fatal */ }

      return ok({ user: { id: target.id, username: target.username, role }, message: `User role updated to ${role}` });
    }

    // Profile update
    const updates: Record<string, unknown> = {};
    const { displayName, email } = body as { displayName?: string; email?: string };

    if (displayName !== undefined) {
      if (typeof displayName !== "string" || displayName.length > 50) return err("Invalid display name", null, 400);
      updates.display_name = displayName;
    }
    if (email !== undefined) {
      if (email !== null) {
        if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("Invalid email", null, 400);
        const existing = await getUserByEmail(env.DB, email);
        if (existing && existing.id !== auth.auth.user.id) return err("Email already in use", null, 409);
      }
      updates.email = email ?? null;
    }

    updates.last_active_at = new Date().toISOString();
    await updateUser(env.DB, auth.auth.user.id, updates);

    const updated = await getUserById(env.DB, auth.auth.user.id);
    return ok({ user: { id: updated!.id, username: updated!.username, email: updated!.email, displayName: updated!.display_name, role: updated!.role }, message: "Profile updated successfully" });
  } catch (error) {
    console.error("Profile update error:", error);
    if (error instanceof SyntaxError) return err("Invalid JSON", null, 400);
    return err("Profile update failed", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
