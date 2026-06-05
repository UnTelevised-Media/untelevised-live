/**
 * GET  /api/moderation/reports        – list message reports
 * PUT  /api/moderation/reports/:id    – review a report (dismiss / action taken)
 */

import { requirePermission } from "../../lib/auth-middleware";
import { getPendingReports, updateReportStatus, softDeleteMessage } from "../../lib/db";

interface Env { DB: D1Database; JWT_SECRET: string; "UNTELEVISED-LIVE"?: AnalyticsEngineDataset }

function json(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await requirePermission("chat.moderate")(context.request, context.env);
  if (!auth.success) return auth.response;

  const url = new URL(context.request.url);
  const status = url.searchParams.get("status") ?? "pending";
  const limit  = Math.min(parseInt(url.searchParams.get("limit") ?? "50"), 200);

  try {
    let reports;
    if (status === "all") {
      const r = await context.env.DB.prepare(
        "SELECT * FROM message_reports ORDER BY created_at DESC LIMIT ?"
      ).bind(limit).all<Record<string, unknown>>();
      reports = r.results;
    } else {
      const r = await context.env.DB.prepare(
        "SELECT * FROM message_reports WHERE status = ? ORDER BY created_at DESC LIMIT ?"
      ).bind(status, limit).all<Record<string, unknown>>();
      reports = r.results;
    }
    const totalPending = await context.env.DB.prepare(
      "SELECT COUNT(*) as c FROM message_reports WHERE status = 'pending'"
    ).first<{ c: number }>();

    return json({ success: true, reports, total: reports.length, pendingCount: totalPending?.c ?? 0 });
  } catch (error) {
    console.error("reports fetch error:", error);
    return json({ success: false, error: "Failed to fetch reports" }, 500);
  }
}

export async function onRequestPut(context: { request: Request; env: Env; params: { id: string } }) {
  const auth = await requirePermission("chat.moderate")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const reportId = context.params.id;
    const body = await context.request.json() as { action: "dismiss" | "delete_message" | "action_taken" };

    if (!["dismiss", "delete_message", "action_taken"].includes(body.action)) {
      return json({ success: false, error: "Invalid action" }, 400);
    }

    const report = await context.env.DB.prepare(
      "SELECT * FROM message_reports WHERE id = ?"
    ).bind(reportId).first<{ message_id: string; status: string }>();

    if (!report) return json({ success: false, error: "Report not found" }, 404);
    if (report.status !== "pending") return json({ success: false, error: "Report already reviewed" }, 409);

    const newStatus = body.action === "dismiss" ? "dismissed" : "actioned";
    await updateReportStatus(context.env.DB, reportId, newStatus, auth.auth.user.id);

    if (body.action === "delete_message") {
      await softDeleteMessage(context.env.DB, report.message_id, auth.auth.user.id);
    }

    return json({ success: true, id: reportId, status: newStatus });
  } catch (error) {
    console.error("report review error:", error);
    return json({ success: false, error: "Failed to review report" }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 200, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" } });
}
