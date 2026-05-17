/**
 * Cloudflare Pages Function for Chat Moderation API
 * Handles POST /api/chat/moderation - Chat moderation actions
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { authenticate, requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  CHAT_ROOM: DurableObjectNamespace;
}

interface ChatModerationRequest {
  action: ChatModerationActionType;
  targetType: "user" | "message" | "room";
  targetId: string;
  reason?: string;
  duration?: number; // minutes for timeouts
  roomId?: string;
  metadata?: Record<string, unknown>;
}

type ChatModerationActionType =
  | "message.delete"
  | "user.timeout"
  | "user.ban"
  | "user.unban"
  | "user.kick"
  | "user.warn"
  | "user.mute"
  | "user.unmute"
  | "room.slowmode.enable"
  | "room.slowmode.disable";

interface ModerationAction {
  id: string;
  type: ChatModerationActionType;
  targetType: "user" | "message" | "room";
  targetId: string;
  moderatorId: string;
  moderatorUsername: string;
  reason?: string;
  duration?: number;
  timestamp: string;
  expiresAt?: string;
  metadata?: Record<string, unknown>;
}

// Helper functions
async function generateModerationId(): Promise<string> {
  return `mod_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

async function logModerationAction(
  cache: KVNamespace,
  action: ModerationAction
): Promise<void> {
  // Store individual action
  await cache.put(`moderation:action:${action.id}`, JSON.stringify(action));

  // Add to moderation log
  const logKey = "moderation:log";
  const existingLog = await cache.get(logKey);
  const log = existingLog ? JSON.parse(existingLog) : [];
  
  log.unshift(action);
  
  // Keep only last 1000 actions
  if (log.length > 1000) {
    log.splice(1000);
  }
  
  await cache.put(logKey, JSON.stringify(log));

  // Update user moderation profile
  if (action.targetType === "user") {
    await updateUserModerationProfile(cache, action);
  }
}

async function updateUserModerationProfile(
  cache: KVNamespace,
  action: ModerationAction
): Promise<void> {
  const profileKey = `moderation:profile:${action.targetId}`;
  const existingProfile = await cache.get(profileKey);
  const profile = existingProfile ? JSON.parse(existingProfile) : {
    userId: action.targetId,
    warnings: 0,
    timeouts: [],
    bans: [],
    moderationScore: 100,
    lastModerated: null,
    notes: []
  };

  profile.lastModerated = action.timestamp;

  switch (action.type) {
    case "user.warn":
      profile.warnings += 1;
      profile.moderationScore = Math.max(0, profile.moderationScore - 5);
      break;
    case "user.timeout":
      profile.timeouts.push({
        id: action.id,
        moderatorId: action.moderatorId,
        reason: action.reason ?? "No reason provided",
        duration: action.duration ?? 0,
        timestamp: action.timestamp,
        expiresAt: action.expiresAt
      });
      profile.moderationScore = Math.max(0, profile.moderationScore - 10);
      break;
    case "user.ban":
      profile.bans.push({
        id: action.id,
        moderatorId: action.moderatorId,
        reason: action.reason ?? "No reason provided",
        timestamp: action.timestamp,
        isPermanent: !action.expiresAt,
        expiresAt: action.expiresAt,
        isActive: true
      });
      profile.moderationScore = Math.max(0, profile.moderationScore - 25);
      break;
  }

  await cache.put(profileKey, JSON.stringify(profile));
}

async function deleteMessage(
  env: Env,
  messageId: string,
  roomId: string,
  moderatorId: string,
  reason?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    // Get the Durable Object for the chat room
    const roomObjectId = env.CHAT_ROOM.idFromName(roomId);
    const roomObject = env.CHAT_ROOM.get(roomObjectId);

    // Send moderation command to the room
    const response = await roomObject.fetch("https://chat-room/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_message",
        messageId,
        moderatorId,
        reason
      })
    });

    if (response.ok) {
      return { success: true };
    } else {
      const error = await response.text();
      return { success: false, message: error };
    }
  } catch (error) {
    console.error("Error deleting message:", error);
    return { success: false, message: "Failed to delete message" };
  }
}

async function moderateUser(
  env: Env,
  action: ChatModerationActionType,
  userId: string,
  roomId: string,
  moderatorId: string,
  duration?: number,
  reason?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    // Get the Durable Object for the chat room
    const roomObjectId = env.CHAT_ROOM.idFromName(roomId);
    const roomObject = env.CHAT_ROOM.get(roomObjectId);

    // Send moderation command to the room
    const response = await roomObject.fetch("https://chat-room/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        userId,
        moderatorId,
        duration,
        reason
      })
    });

    if (response.ok) {
      return { success: true };
    } else {
      const error = await response.text();
      return { success: false, message: error };
    }
  } catch (error) {
    console.error("Error moderating user:", error);
    return { success: false, message: "Failed to moderate user" };
  }
}

async function updateRoomSettings(
  env: Env,
  roomId: string,
  settings: Record<string, unknown>,
  moderatorId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    // Get the Durable Object for the chat room
    const roomObjectId = env.CHAT_ROOM.idFromName(roomId);
    const roomObject = env.CHAT_ROOM.get(roomObjectId);

    // Send settings update to the room
    const response = await roomObject.fetch("https://chat-room/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings,
        moderatorId
      })
    });

    if (response.ok) {
      return { success: true };
    } else {
      const error = await response.text();
      return { success: false, message: error };
    }
  } catch (error) {
    console.error("Error updating room settings:", error);
    return { success: false, message: "Failed to update room settings" };
  }
}

// POST /api/chat/moderation - Perform chat moderation actions
export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("chat.moderate")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const { user } = authResult.auth;
    const body = (await context.request.json()) as ChatModerationRequest;

    // Validate request
    if (!body.action || !body.targetType || !body.targetId) {
      return createErrorResponse(
        "Missing required fields: action, targetType, targetId",
        null,
        400
      );
    }

    const roomId = body.roomId ?? "main";
    let result: { success: boolean; message?: string } = { success: false };

    // Create moderation action record
    const moderationAction: ModerationAction = {
      id: await generateModerationId(),
      type: body.action,
      targetType: body.targetType,
      targetId: body.targetId,
      moderatorId: user.id,
      moderatorUsername: user.username,
      reason: body.reason,
      duration: body.duration,
      timestamp: new Date().toISOString(),
      expiresAt: body.duration
        ? new Date(Date.now() + body.duration * 60 * 1000).toISOString()
        : undefined,
      metadata: body.metadata
    };

    // Execute the moderation action
    switch (body.action) {
      case "message.delete":
        result = await deleteMessage(
          context.env,
          body.targetId,
          roomId,
          user.id,
          body.reason
        );
        break;

      case "user.timeout":
      case "user.ban":
      case "user.unban":
      case "user.kick":
      case "user.warn":
      case "user.mute":
      case "user.unmute":
        result = await moderateUser(
          context.env,
          body.action,
          body.targetId,
          roomId,
          user.id,
          body.duration,
          body.reason
        );
        break;

      case "room.slowmode.enable":
        result = await updateRoomSettings(
          context.env,
          roomId,
          { slowMode: { enabled: true, delay: body.duration ?? 30 } },
          user.id
        );
        break;

      case "room.slowmode.disable":
        result = await updateRoomSettings(
          context.env,
          roomId,
          { slowMode: { enabled: false, delay: 0 } },
          user.id
        );
        break;

      default:
        return createErrorResponse("Unknown moderation action", null, 400);
    }

    if (result.success) {
      // Log the moderation action
      await logModerationAction(context.env.CACHE, moderationAction);

      // Log analytics event
      try {
        await context.env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["chat_moderation", body.action, body.targetType],
          doubles: [Date.now()],
          indexes: ["moderation", "chat"],
        });
      } catch (analyticsError) {
        console.warn("Failed to log analytics:", analyticsError);
      }

      return createSuccessResponse(
        {
          action: moderationAction,
          result: result.message ?? "Action completed successfully"
        },
        `Moderation action completed: ${body.action}`
      );
    } else {
      return createErrorResponse(
        result.message ?? "Moderation action failed",
        null,
        500
      );
    }
  } catch (error) {
    console.error("Error in chat moderation:", error);
    return createErrorResponse(
      "Internal server error",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}
