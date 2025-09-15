/**
 * Cloudflare Pages Function for Chat Statistics API
 * Handles GET /api/chat/stats - Real-time chat and viewer statistics
 */

import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";

interface Env {
  CHAT_ROOM: DurableObjectNamespace;
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface ChatStats {
  activeChatters: number;
  totalViewers: number;
  roomId: string;
  timestamp: string;
}

interface ViewerSession {
  userId: string;
  sessionId: string;
  joinedAt: string;
  lastActiveAt: string;
  isAuthenticated: boolean;
  userAgent?: string;
}

// GET /api/chat/stats - Get real-time chat and viewer statistics
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";

    // Get chat room statistics from Durable Object
    const chatStats = await getChatRoomStats(env, roomId);

    // Get viewer statistics from KV store
    const viewerStats = await getViewerStats(env);

    // Combine statistics
    const stats: ChatStats = {
      activeChatters: chatStats.activeChatters,
      totalViewers: viewerStats.totalViewers,
      roomId,
      timestamp: new Date().toISOString(),
    };

    return createSuccessResponse(stats);
  } catch (error) {
    console.error("Error getting chat stats:", error);
    return createErrorResponse("Failed to get chat statistics", null, 500);
  }
}

// Get statistics from the chat room Durable Object
async function getChatRoomStats(env: Env, roomId: string) {
  try {
    // Get the Durable Object instance
    const id = env.CHAT_ROOM.idFromName(roomId);
    const chatRoom = env.CHAT_ROOM.get(id);

    // Make a request to get users
    const response = await chatRoom.fetch("http://localhost/api/users");

    if (!response.ok) {
      throw new Error(`Failed to get chat users: ${response.status}`);
    }

    const data = (await response.json()) as { users: any[] };

    // Count authenticated users (active chatters)
    const activeChatters = data.users.filter(
      (user) => user.id && user.id !== "unknown" && !user.isGuest
    ).length;

    return { activeChatters };
  } catch (error) {
    console.error("Error getting chat room stats:", error);
    return { activeChatters: 0 };
  }
}

// Get viewer statistics from KV store and active sessions
async function getViewerStats(env: Env) {
  try {
    // Get active viewer sessions from KV
    const activeSessionsKey = "viewer:sessions:active";
    const sessionsData = await env.CACHE.get(activeSessionsKey);

    let totalViewers = 0;

    if (sessionsData) {
      const sessions = JSON.parse(sessionsData) as ViewerSession[];
      const now = Date.now();
      const sessionTimeout = 5 * 60 * 1000; // 5 minutes

      // Filter out expired sessions
      const activeSessions = sessions.filter((session) => {
        const lastActive = new Date(session.lastActiveAt).getTime();
        return now - lastActive < sessionTimeout;
      });

      // Update the active sessions in KV (cleanup expired ones)
      if (activeSessions.length !== sessions.length) {
        await env.CACHE.put(activeSessionsKey, JSON.stringify(activeSessions), {
          expirationTtl: 300, // 5 minutes
        });
      }

      totalViewers = activeSessions.length;
    }

    // Add some base viewers for demo purposes (anonymous viewers)
    const baseViewers = Math.max(Math.floor(Math.random() * 10) + 5, 1);
    totalViewers = Math.max(totalViewers + baseViewers, 1);

    return { totalViewers };
  } catch (error) {
    console.error("Error getting viewer stats:", error);
    return { totalViewers: 1 };
  }
}

// POST /api/chat/stats - Update viewer session (heartbeat)
export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as {
      userId?: string;
      sessionId: string;
      isAuthenticated?: boolean;
    };

    const { userId, sessionId, isAuthenticated = false } = body;

    if (!sessionId) {
      return createErrorResponse("Session ID is required", null, 400);
    }

    // Update viewer session
    await updateViewerSession(env, {
      userId: userId ?? "anonymous",
      sessionId,
      isAuthenticated,
      userAgent: request.headers.get("User-Agent") ?? undefined,
    });

    return createSuccessResponse({ message: "Session updated" });
  } catch (error) {
    console.error("Error updating viewer session:", error);
    return createErrorResponse("Failed to update session", null, 500);
  }
}

// Update or create a viewer session
async function updateViewerSession(
  env: Env,
  sessionData: {
    userId: string;
    sessionId: string;
    isAuthenticated: boolean;
    userAgent?: string;
  }
) {
  const activeSessionsKey = "viewer:sessions:active";
  const now = new Date().toISOString();

  try {
    // Get current sessions
    const sessionsData = await env.CACHE.get(activeSessionsKey);
    let sessions: ViewerSession[] = sessionsData
      ? JSON.parse(sessionsData)
      : [];

    // Find existing session
    const existingIndex = sessions.findIndex(
      (s) => s.sessionId === sessionData.sessionId
    );

    const sessionEntry: ViewerSession = {
      userId: sessionData.userId,
      sessionId: sessionData.sessionId,
      joinedAt:
        existingIndex >= 0 ? (sessions[existingIndex]?.joinedAt ?? now) : now,
      lastActiveAt: now,
      isAuthenticated: sessionData.isAuthenticated,
      userAgent: sessionData.userAgent,
    };

    if (existingIndex >= 0) {
      // Update existing session
      sessions[existingIndex] = sessionEntry;
    } else {
      // Add new session
      sessions.push(sessionEntry);
    }

    // Clean up old sessions (older than 10 minutes)
    const cutoff = Date.now() - 10 * 60 * 1000;
    sessions = sessions.filter((session) => {
      const lastActive = new Date(session.lastActiveAt).getTime();
      return lastActive > cutoff;
    });

    // Store updated sessions
    await env.CACHE.put(activeSessionsKey, JSON.stringify(sessions), {
      expirationTtl: 600, // 10 minutes
    });
  } catch (error) {
    console.error("Error updating viewer session:", error);
    throw error;
  }
}
