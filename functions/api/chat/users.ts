/**
 * GET /api/chat/users – active users derived from recent D1 messages
 * POST /api/chat/users – (unused, kept for backward compat)
 */

import { getActiveChatUsers } from "../../lib/db";

interface Env {
  DB: D1Database;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function jsonResp(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
function ok(data: object) { return jsonResp({ success: true, ...data }); }
function err(msg: string, status = 500) { return jsonResp({ success: false, error: msg }, status); }

const ROLE_ORDER: Record<string, number> = { owner: 0, admin: 1, moderator: 2, streamer: 3, curator: 4, trusted: 5, viewer: 6 };

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";
    const windowMinutes = parseInt(url.searchParams.get("window") ?? "60");

    const raw = await getActiveChatUsers(context.env.DB, roomId, windowMinutes);

    const users = raw
      .map(u => ({
        id: u.user_id,
        username: u.username,
        displayName: u.display_name ?? u.username,
        avatar: u.avatar,
        role: u.role ?? "viewer",
        lastActiveAt: u.last_message_at,
      }))
      .sort((a, b) => (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99));

    return ok({ users, total: users.length });
  } catch (error) {
    console.error("Error fetching chat users:", error);
    return err("Failed to fetch chat users");
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
