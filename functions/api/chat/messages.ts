/**
 * GET  /api/chat/messages  – fetch recent messages
 * POST /api/chat/messages  – send a message
 */

import { verifyJWT } from "../../lib/jwt";
import { getRecentMessages, insertMessage, getRecentlyDeletedIds } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

function jsonResp(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
function ok(data: object) { return jsonResp({ success: true, ...data, timestamp: new Date() }); }
function err(msg: string, details?: unknown, status = 500) { return jsonResp({ success: false, error: msg, details, timestamp: new Date() }, status); }

function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

async function getUserFromToken(kv: KVNamespace, jwtSecret: string, authHeader?: string) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.substring(7);

  if (token.startsWith("gst_")) {
    const guestId = await kv.get(`session:${token}`);
    if (!guestId) return null;
    const guestData = await kv.get(`guest:${guestId}`);
    if (!guestData) return null;
    const guest = JSON.parse(guestData);
    return { id: guest.id, username: guest.displayName, displayName: guest.displayName, avatar: null as string | null, role: "viewer" };
  }

  const payload = await verifyJWT(token, jwtSecret);
  if (!payload) return null;
  return { id: payload.sub, username: payload.username, displayName: payload.displayName, avatar: payload.avatar as string | null ?? null, role: payload.role };
}

function isValidMessage(content: string): boolean {
  return !!content && content.trim().length > 0 && content.length <= 500;
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") ?? "main";
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "50"), 100);
  const after = url.searchParams.get("after") ?? undefined;

  try {
    // 'after' is an ISO timestamp or message id — extract timestamp portion
    let afterTs: string | undefined;
    if (after) {
      const match = after.match(/^msg_(\d+)_/);
      afterTs = match ? new Date(parseInt(match[1]!)).toISOString() : after;
    }

    const [messages, deletedIds] = await Promise.all([
      getRecentMessages(env.DB, roomId, limit, afterTs),
      // When polling (after param present) also return recently deleted IDs so all
      // clients can mark them without waiting for a full reload
      afterTs ? getRecentlyDeletedIds(env.DB, roomId, afterTs) : Promise.resolve([]),
    ]);

    const transformed = messages.map(m => ({
      id: m.id,
      content: m.content,
      user: { id: m.user_id, username: m.username, displayName: m.display_name ?? m.username },
      username: m.username,
      displayName: m.display_name ?? m.username,
      avatar: m.avatar,
      role: m.role,
      timestamp: m.timestamp,
      createdAt: m.created_at,
      roomId: m.room_id,
      type: m.type,
      metadata: JSON.parse(m.metadata ?? "{}"),
      replyTo: m.reply_to ?? null,
      mentions: JSON.parse(m.mentions ?? "[]"),
    }));

    return ok({ messages: transformed, deletedIds, roomId, count: transformed.length });
  } catch (error) {
    console.error("Error fetching messages:", error);
    return err("Failed to fetch chat messages");
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = await request.json() as { content?: string; type?: string; roomId?: string; replyTo?: string; mentions?: string[] };
    const { content, type = "message", roomId = "main", replyTo, mentions = [] } = body;

    const user = await getUserFromToken(env.CACHE, env.JWT_SECRET, request.headers.get("Authorization") ?? undefined);
    if (!user) return err("Authentication required", null, 401);

    if (!isValidMessage(content ?? "")) return err("Invalid message content", null, 400);

    const now = new Date().toISOString();
    const message = {
      id: generateMessageId(),
      room_id: roomId,
      user_id: user.id,
      username: user.username,
      display_name: user.displayName,
      avatar: user.avatar,
      role: user.role,
      content: content!.trim(),
      type,
      metadata: JSON.stringify({ emotes: [], isModerated: false }),
      reply_to: replyTo ?? null,
      mentions: JSON.stringify(mentions),
      is_deleted: 0,
      deleted_by: null,
      timestamp: now,
      created_at: now,
    };

    await insertMessage(env.DB, message);

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["chat_message_sent", roomId, user.id], doubles: [Date.now(), content!.length], indexes: ["chat"] });
    } catch { /* non-fatal */ }

    return ok({
      message: { id: message.id, content: message.content, user: { id: user.id, username: user.username, displayName: user.displayName }, timestamp: now, createdAt: now, roomId, type, metadata: JSON.parse(message.metadata), replyTo: message.reply_to ?? null, mentions },
      success: true,
    });
  } catch (error) {
    console.error("Error sending message:", error);
    if (error instanceof SyntaxError) return err("Invalid JSON in request body", null, 400);
    return err("Failed to send message");
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" },
  });
}
