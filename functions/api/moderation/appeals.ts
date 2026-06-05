/**
 * GET /api/moderation/appeals         – list appeals
 * POST /api/moderation/appeals        – submit appeal
 * PUT /api/moderation/appeals/:id     – review appeal
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { authenticate, requirePermission } from "../../lib/auth-middleware";
import { getAllAppeals, getAppealById, insertAppeal, updateAppeal, insertModerationAction, upsertModerationProfile } from "../../lib/db";

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function generateId() { return `appeal_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`; }

export async function onRequestGet(context: { request: Request; env: Env }) {
  const url = new URL(context.request.url);
  const userId = url.searchParams.get("userId");

  if (userId) {
    const auth = await authenticate(context.request, context.env);
    if (!auth.success) return auth.response;
    if (auth.auth.user.id !== userId) return createErrorResponse("Unauthorized", null, 403);
    const appeals = await getAllAppeals(context.env.DB, undefined, userId);
    return createSuccessResponse({ appeals, count: appeals.length });
  }

  const auth = await requirePermission("moderation.appeals.manage")(context.request, context.env);
  if (!auth.success) return auth.response;

  const status = url.searchParams.get("status") ?? undefined;
  const rawAppeals = await getAllAppeals(context.env.DB, status) as any[];
  const pending = (await getAllAppeals(context.env.DB, "pending")).length;

  // Normalise snake_case DB columns to camelCase for the frontend
  const appeals = rawAppeals.map((a: any) => ({
    id: a.id,
    userId: a.user_id,
    username: a.username,
    banId: a.ban_id,
    reason: a.reason,
    banReason: a.reason,   // alias the frontend uses
    message: a.message,
    status: a.status,
    submittedAt: a.submitted_at,
    reviewedAt: a.reviewed_at ?? null,
    reviewedBy: a.reviewed_by ?? null,
    reviewerNotes: a.reviewer_notes ?? null,
    reviewNote: a.reviewer_notes ?? null,  // legacy alias
  }));

  return createSuccessResponse({ appeals, count: appeals.length, pendingCount: pending });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const auth = await authenticate(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const { user } = auth.auth;
    const body = await context.request.json() as { banId?: string; reason?: string; message?: string };
    if (!body.banId || !body.reason || !body.message) return createErrorResponse("Missing required fields: banId, reason, message", null, 400);

    // Check for existing pending appeal on this ban
    const allAppeals = await getAllAppeals(context.env.DB) as any[];
    const existing = allAppeals.find(a => a.ban_id === body.banId && a.status === "pending");
    if (existing) return createErrorResponse("You already have a pending appeal for this ban", { appealId: existing.id }, 409);

    const id = generateId();
    await insertAppeal(context.env.DB, { id, user_id: user.id, username: user.username, ban_id: body.banId, reason: body.reason, message: body.message.trim() });

    try { await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["moderation_appeal_submitted", user.id], doubles: [Date.now()], indexes: ["moderation", "appeals"] }); } catch { /* non-fatal */ }

    return createSuccessResponse({ id, userId: user.id, username: user.username, banId: body.banId, reason: body.reason, message: body.message, status: "pending" }, "Appeal submitted successfully");
  } catch (error) {
    console.error("Appeal submit error:", error);
    return createErrorResponse("Failed to submit appeal");
  }
}

export async function onRequestPut(context: { request: Request; env: Env; params: { id: string } }) {
  const auth = await requirePermission("moderation.appeals.manage")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const { user } = auth.auth;
    const appealId = context.params.id;
    // Accept both "reviewerNotes" (API standard) and legacy "reviewNote" from older clients
    const rawBody = await context.request.json() as { status?: string; reviewerNotes?: string; reviewNote?: string; action?: string };
    const body = { status: rawBody.status ?? rawBody.action, reviewerNotes: rawBody.reviewerNotes ?? rawBody.reviewNote };

    if (!body.status || !["approved", "denied"].includes(body.status)) {
      return createErrorResponse("Invalid status. Must be 'approved' or 'denied'", null, 400);
    }

    const appeal = await getAppealById(context.env.DB, appealId) as any;
    if (!appeal) return createErrorResponse("Appeal not found", null, 404);
    if (appeal.status !== "pending") return createErrorResponse("Appeal has already been reviewed", { currentStatus: appeal.status }, 409);

    const now = new Date().toISOString();
    await updateAppeal(context.env.DB, appealId, { status: body.status, reviewed_at: now, reviewed_by: user.id, reviewer_notes: body.reviewerNotes ?? null });

    if (body.status === "approved") {
      await upsertModerationProfile(context.env.DB, appeal.user_id, { is_banned: 0, ban_expires_at: null, last_moderated_at: now });
      await insertModerationAction(context.env.DB, {
        id: `unban_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        type: "user.unban",
        target_type: "user",
        target_id: appeal.user_id,
        moderator_id: user.id,
        moderator_username: user.username,
        reason: "Appeal approved",
      });
    }

    try { await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["moderation_appeal_reviewed", body.status, appeal.user_id], doubles: [Date.now()], indexes: ["moderation", "appeals"] }); } catch { /* non-fatal */ }

    return createSuccessResponse({ id: appealId, status: body.status, reviewedAt: now, reviewedBy: user.id }, `Appeal ${body.status} successfully`);
  } catch (error) {
    console.error("Appeal review error:", error);
    return createErrorResponse("Failed to review appeal");
  }
}
