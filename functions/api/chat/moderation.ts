/**
 * POST /api/chat/moderation – perform a moderation action
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { requirePermission } from "../../lib/auth-middleware";
import { insertModerationAction, upsertModerationProfile, softDeleteMessage } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  CHAT_ROOM?: DurableObjectNamespace;
}

type ModerationActionType =
  | "message.delete" | "user.timeout" | "user.ban" | "user.unban"
  | "user.kick" | "user.warn" | "user.mute" | "user.unmute"
  | "room.slowmode.enable" | "room.slowmode.disable";

function generateId() { return `mod_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`; }

async function tryDurableObject(env: Env, roomId: string, path: string, body: object): Promise<{ success: boolean; message?: string }> {
  if (!env.CHAT_ROOM) return { success: true }; // DO not configured — proceed anyway
  try {
    const id = env.CHAT_ROOM.idFromName(roomId);
    const obj = env.CHAT_ROOM.get(id);
    const resp = await obj.fetch(`https://chat-room/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return resp.ok ? { success: true } : { success: false, message: await resp.text() };
  } catch (e) {
    console.error("Durable Object error:", e);
    return { success: true }; // non-fatal — action still logged to D1
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const auth = await requirePermission("chat.moderate")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const { user } = auth.auth;
    const body = await context.request.json() as {
      action: ModerationActionType;
      targetType: string;
      targetId: string;
      reason?: string;
      duration?: number;
      roomId?: string;
      metadata?: Record<string, unknown>;
    };

    if (!body.action || !body.targetType || !body.targetId) {
      return createErrorResponse("Missing required fields: action, targetType, targetId", null, 400);
    }

    const roomId = body.roomId ?? "main";
    const now = new Date().toISOString();
    const expiresAt = body.duration ? new Date(Date.now() + body.duration * 60 * 1000).toISOString() : undefined;

    const actionId = generateId();
    let doResult: { success: boolean; message?: string } = { success: true };

    switch (body.action) {
      case "message.delete":
        await softDeleteMessage(context.env.DB, body.targetId, user.id);
        doResult = await tryDurableObject(context.env, roomId, "moderate", { action: "delete_message", messageId: body.targetId, moderatorId: user.id, reason: body.reason });
        break;
      case "user.timeout":
      case "user.ban":
      case "user.unban":
      case "user.kick":
      case "user.warn":
      case "user.mute":
      case "user.unmute":
        doResult = await tryDurableObject(context.env, roomId, "moderate", { action: body.action, userId: body.targetId, moderatorId: user.id, duration: body.duration, reason: body.reason });
        break;
      case "room.slowmode.enable":
        doResult = await tryDurableObject(context.env, roomId, "settings", { settings: { slowMode: { enabled: true, delay: body.duration ?? 30 } }, moderatorId: user.id });
        break;
      case "room.slowmode.disable":
        doResult = await tryDurableObject(context.env, roomId, "settings", { settings: { slowMode: { enabled: false, delay: 0 } }, moderatorId: user.id });
        break;
    }

    // Always log the action to D1 regardless of DO result
    await insertModerationAction(context.env.DB, {
      id: actionId,
      type: body.action,
      target_type: body.targetType,
      target_id: body.targetId,
      moderator_id: user.id,
      moderator_username: user.username,
      reason: body.reason,
      duration: body.duration,
      expires_at: expiresAt,
      metadata: body.metadata ?? {},
    });

    // Update moderation profile for user-level actions
    if (body.targetType === "user") {
      const profileUpdates: Record<string, unknown> = { last_moderated_at: now };
      switch (body.action) {
        case "user.warn":
          // increment handled by SQL — fetch current and add
          break;
        case "user.ban":
          profileUpdates.is_banned = 1;
          if (expiresAt) profileUpdates.ban_expires_at = expiresAt;
          break;
        case "user.unban":
          profileUpdates.is_banned = 0;
          profileUpdates.ban_expires_at = null;
          break;
        case "user.mute":
          profileUpdates.is_muted = 1;
          if (expiresAt) profileUpdates.mute_expires_at = expiresAt;
          break;
        case "user.unmute":
          profileUpdates.is_muted = 0;
          profileUpdates.mute_expires_at = null;
          break;
      }
      await upsertModerationProfile(context.env.DB, body.targetId, profileUpdates);
    }

    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["chat_moderation", body.action, body.targetType], doubles: [Date.now()], indexes: ["moderation", "chat"] });
    } catch { /* non-fatal */ }

    return createSuccessResponse({ action: { id: actionId, type: body.action, targetId: body.targetId, moderatorId: user.id, reason: body.reason, timestamp: now, expiresAt }, result: doResult.message ?? "Action completed successfully" }, `Moderation action completed: ${body.action}`);
  } catch (error) {
    console.error("Moderation error:", error);
    return createErrorResponse("Internal server error", error instanceof Error ? error.message : "Unknown error", 500);
  }
}
