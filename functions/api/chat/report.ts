/**
 * POST /api/chat/report – user-level message report (no mod permission required)
 */

import { verifyJWT } from "../../lib/jwt";
import { insertMessageReport, hasUserReportedMessage } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function jsonResp(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
function ok(data: object) { return jsonResp({ success: true, ...data }); }
function err(msg: string, status = 400) { return jsonResp({ success: false, error: msg }, status); }

function generateId() { return `rpt_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`; }

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  const authHeader = request.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return err("Authentication required", 401);
  const token = authHeader.substring(7);

  const payload = token.startsWith("gst_")
    ? null
    : await verifyJWT(token, env.JWT_SECRET);
  if (!payload) return err("Authentication required", 401);

  const body = await request.json() as {
    messageId?: string;
    messageContent?: string;
    messageAuthorId?: string;
    reason?: string;
    notes?: string;
  };

  const { messageId, messageContent, messageAuthorId, reason = "inappropriate", notes } = body;
  if (!messageId || !messageContent || !messageAuthorId) {
    return err("messageId, messageContent, and messageAuthorId are required");
  }

  const reporterId = payload.sub;
  const reporterUsername = payload.username as string;

  if (reporterId === messageAuthorId) return err("Cannot report your own message");

  const alreadyReported = await hasUserReportedMessage(env.DB, messageId, reporterId);
  if (alreadyReported) return err("You have already reported this message");

  await insertMessageReport(env.DB, {
    id: generateId(),
    message_id: messageId,
    message_content: messageContent.slice(0, 500),
    message_author_id: messageAuthorId,
    reporter_id: reporterId,
    reporter_username: reporterUsername,
    reason,
    notes: notes?.slice(0, 200) ?? null,
    status: "pending",
    reviewed_by: null,
    reviewed_at: null,
  });

  try {
    await env["UNTELEVISED-LIVE"].writeDataPoint({
      blobs: ["message_report", messageId, reporterId],
      doubles: [Date.now()],
      indexes: ["moderation", "reports"],
    });
  } catch { /* non-fatal */ }

  return ok({ reported: true });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
