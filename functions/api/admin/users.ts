/**
 * GET /api/admin/users – list all users (admin only)
 */

import { requirePermission } from "../../lib/auth-middleware";
import { getAllUsers } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function ok(data: object) {
  return new Response(JSON.stringify({ success: true, ...data, timestamp: new Date().toISOString() }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
function err(error: string, details?: unknown, status = 400) {
  return new Response(JSON.stringify({ success: false, error, details, timestamp: new Date().toISOString() }), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await requirePermission("user.role.assign")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const users = await getAllUsers(context.env.DB);
    const sanitized = users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      displayName: u.display_name,
      role: u.role,
      permissions: JSON.parse(u.permissions),
      avatar: u.avatar,
      isGuest: u.is_guest === 1,
      createdAt: u.created_at,
      lastActiveAt: u.last_active_at,
    }));

    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["admin_users_viewed", auth.auth.user.id], doubles: [Date.now()], indexes: ["admin"] });
    } catch { /* non-fatal */ }

    return ok({ users: sanitized, count: sanitized.length, message: "Users retrieved successfully" });
  } catch (error) {
    console.error("Error getting users:", error);
    return err("Failed to retrieve users", error instanceof Error ? error.message : "Unknown error", 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
