/**
 * GET /api/moderation/logs – filtered moderation log from D1
 */

import { requirePermission } from "../../lib/auth-middleware";
import { getModerationLogFiltered } from "../../lib/db";

interface Env { DB: D1Database; JWT_SECRET: string }

function json(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

function sinceFromTimeRange(range: string): string {
  const d = new Date();
  if (range === "week")  d.setDate(d.getDate() - 7);
  else if (range === "month") d.setMonth(d.getMonth() - 1);
  else d.setHours(0, 0, 0, 0); // today
  return d.toISOString();
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await requirePermission("moderation.log.view")(context.request, context.env);
  if (!auth.success) return auth.response;

  const url = new URL(context.request.url);
  const type     = url.searchParams.get("type") ?? "all";
  const range    = url.searchParams.get("timeRange") ?? "today";
  const search   = url.searchParams.get("search") ?? undefined;
  const limit    = Math.min(parseInt(url.searchParams.get("limit") ?? "50"), 200);
  const offset   = parseInt(url.searchParams.get("offset") ?? "0");
  const since    = sinceFromTimeRange(range);

  try {
    const { entries, total } = await getModerationLogFiltered(context.env.DB, { type, since, search, limit, offset });

    const logs = entries.map(e => ({
      id: e.id,
      type: e.type,
      action: { type: e.type },          // legacy shape some components expect
      targetType: e.target_type,
      targetId: e.target_id,
      targetUsername: e.target_username,
      moderatorId: e.moderator_id,
      moderatorUsername: e.moderator_username,
      reason: e.reason,
      duration: e.duration,
      expiresAt: e.expires_at,
      timestamp: e.created_at,
      metadata: JSON.parse(e.metadata ?? "{}"),
    }));

    return json({ success: true, data: logs, total, limit, offset });
  } catch (error) {
    console.error("moderation logs error:", error);
    return json({ success: false, error: "Failed to fetch logs" }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 200, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } });
}
