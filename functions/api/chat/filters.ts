/**
 * GET    /api/chat/filters       – list filters
 * POST   /api/chat/filters       – create filter
 * PUT    /api/chat/filters/:id   – update filter
 * DELETE /api/chat/filters/:id   – delete filter
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { authenticate, requirePermission } from "../../lib/auth-middleware";
import { getAllFilters, getFilterById, insertFilter, updateFilter, deleteFilter } from "../../lib/db";

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function generateId() { return `filter_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`; }

function validatePattern(type: string, pattern: string): { valid: boolean; error?: string } {
  if (!pattern?.trim()) return { valid: false, error: "Pattern cannot be empty" };
  if (type === "regex") { try { new RegExp(pattern); return { valid: true }; } catch { return { valid: false, error: "Invalid regex pattern" }; } }
  if (type === "word" && pattern.length < 2) return { valid: false, error: "Word pattern must be at least 2 characters" };
  return { valid: true };
}

function normaliseFilter(f: any) {
  return {
    id: f.id,
    type: f.type,
    pattern: f.pattern,
    action: f.action,
    severity: f.severity,
    isActive: f.is_active === 1 || f.is_active === true,
    duration: f.duration ?? null,
    reason: f.reason ?? "",
    createdBy: f.created_by ?? null,
    createdAt: f.created_at,
    updatedAt: f.updated_at,
  };
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await requirePermission("chat.filter.manage")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const raw = await getAllFilters(context.env.DB) as any[];
    const filters = raw.map(normaliseFilter);
    // Return the array directly as `data` so the frontend can read result.data as ChatFilter[]
    return createSuccessResponse(filters);
  } catch (error) {
    return createErrorResponse("Failed to fetch chat filters");
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const auth = await requirePermission("chat.filter.manage")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const body = await context.request.json() as { type?: string; pattern?: string; action?: string; severity?: string; isActive?: boolean; duration?: number; reason?: string };
    if (!body.type || !body.pattern || !body.action) return createErrorResponse("Missing required fields: type, pattern, action", null, 400);
    const severity = body.severity ?? "low";

    const pv = validatePattern(body.type, body.pattern);
    if (!pv.valid) return createErrorResponse(pv.error ?? "Invalid pattern", null, 400);

    const existing = await getAllFilters(context.env.DB) as any[];
    const dupe = existing.find(f => f.pattern.toLowerCase() === body.pattern!.toLowerCase() && f.type === body.type);
    if (dupe) return createErrorResponse("A filter with this pattern already exists", { existingFilterId: dupe.id }, 409);

    const id = generateId();
    await insertFilter(context.env.DB, { id, type: body.type, pattern: body.pattern.trim(), action: body.action, severity, is_active: body.isActive !== false ? 1 : 0, duration: body.duration, reason: body.reason, created_by: auth.auth.user.id });

    try { await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["chat_filter_created", body.type, body.action], doubles: [Date.now()], indexes: ["moderation", "filters"] }); } catch { /* non-fatal */ }

    return createSuccessResponse(normaliseFilter({ id, type: body.type, pattern: body.pattern.trim(), action: body.action, severity, is_active: body.isActive !== false ? 1 : 0, duration: body.duration ?? null, reason: body.reason ?? "", created_by: auth.auth.user.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }), "Chat filter created successfully");
  } catch (error) {
    return createErrorResponse("Failed to create chat filter");
  }
}

export async function onRequestPut(context: { request: Request; env: Env; params: { id: string } }) {
  const auth = await requirePermission("chat.filter.manage")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const filterId = context.params.id;
    const existing = await getFilterById(context.env.DB, filterId) as any;
    if (!existing) return createErrorResponse("Filter not found", null, 404);

    const body = await context.request.json() as Record<string, unknown>;
    const updates: Record<string, unknown> = {};
    if (body.pattern !== undefined) {
      const pv = validatePattern(existing.type, body.pattern as string);
      if (!pv.valid) return createErrorResponse(pv.error ?? "Invalid pattern", null, 400);
      updates.pattern = (body.pattern as string).trim();
    }
    if (body.action !== undefined) updates.action = body.action;
    if (body.severity !== undefined) updates.severity = body.severity;
    if (body.isActive !== undefined) updates.is_active = body.isActive ? 1 : 0;
    if (body.duration !== undefined) updates.duration = body.duration;
    if (body.reason !== undefined) updates.reason = body.reason;

    await updateFilter(context.env.DB, filterId, updates);

    try { await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["chat_filter_updated"], doubles: [Date.now()], indexes: ["moderation", "filters"] }); } catch { /* non-fatal */ }

    return createSuccessResponse({ id: filterId, ...updates }, "Chat filter updated successfully");
  } catch (error) {
    return createErrorResponse("Failed to update chat filter");
  }
}

export async function onRequestDelete(context: { request: Request; env: Env; params: { id: string } }) {
  const auth = await requirePermission("chat.filter.manage")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const filterId = context.params.id;
    const existing = await getFilterById(context.env.DB, filterId);
    if (!existing) return createErrorResponse("Filter not found", null, 404);

    await deleteFilter(context.env.DB, filterId);

    try { await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["chat_filter_deleted"], doubles: [Date.now()], indexes: ["moderation", "filters"] }); } catch { /* non-fatal */ }

    return createSuccessResponse({ id: filterId }, "Chat filter deleted successfully");
  } catch (error) {
    return createErrorResponse("Failed to delete chat filter");
  }
}
