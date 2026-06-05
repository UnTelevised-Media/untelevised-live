/**
 * GET /api/moderation – dashboard stats from D1
 */

import { requirePermission } from "../lib/auth-middleware";
import { getModerationStats } from "../lib/db";

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE"?: AnalyticsEngineDataset;
}

function json(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await requirePermission("moderation.log.view")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const stats = await getModerationStats(context.env.DB);
    return json({ success: true, data: stats, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error("moderation stats error:", error);
    return json({ success: false, error: "Failed to fetch moderation stats" }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 200, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } });
}
