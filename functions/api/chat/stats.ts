/**
 * Cloudflare Pages Function for Chat Statistics API
 * Handles GET /api/chat/stats - Real-time chat and viewer statistics
 * Updated to use KV storage instead of Durable Objects
 */

import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";

interface Env {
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

// Get statistics from KV storage (active chat sessions)
async function getChatRoomStats(env: Env, roomId: string) {
  try {
    // Get active chat sessions from KV
    const chatSessionsKey = `chat:${roomId}:sessions`;
    const sessionsData = await env.CACHE.get(chatSessionsKey);

    let activeChatters = 0;

    if (sessionsData) {
      const sessions = JSON.parse(sessionsData) as Array<{
        userId: string;
        username: string;
        lastActiveAt: string;
        isAuthenticated: boolean;
      }>;

      const now = Date.now();
      const sessionTimeout = 5 * 60 * 1000; // 5 minutes

      // Count active authenticated chatters (not guests)
      activeChatters = sessions.filter((session) => {
        const lastActive = new Date(session.lastActiveAt).getTime();
        const isActive = now - lastActive < sessionTimeout;
        const isAuthenticatedUser =
          session.isAuthenticated &&
          session.userId &&
          session.userId !== "unknown" &&
          !session.userId.startsWith("guest_");

        return isActive && isAuthenticatedUser;
      }).length;

      // Clean up expired sessions
      const activeSessions = sessions.filter((session) => {
        const lastActive = new Date(session.lastActiveAt).getTime();
        return now - lastActive < sessionTimeout;
      });

      if (activeSessions.length !== sessions.length) {
        await env.CACHE.put(chatSessionsKey, JSON.stringify(activeSessions), {
          expirationTtl: 300, // 5 minutes
        });
      }
    }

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

// Update or create a chat session
async function updateChatSession(
  env: Env,
  roomId: string,
  sessionData: {
    userId: string;
    username: string;
    isAuthenticated: boolean;
  }
) {
  const chatSessionsKey = `chat:${roomId}:sessions`;
  const now = new Date().toISOString();

  try {
    // Get current chat sessions
    const sessionsData = await env.CACHE.get(chatSessionsKey);
    let sessions: Array<{
      userId: string;
      username: string;
      lastActiveAt: string;
      isAuthenticated: boolean;
    }> = sessionsData ? JSON.parse(sessionsData) : [];

    // Find existing session
    const existingIndex = sessions.findIndex(
      (s) => s.userId === sessionData.userId
    );

    const sessionEntry = {
      userId: sessionData.userId,
      username: sessionData.username,
      lastActiveAt: now,
      isAuthenticated: sessionData.isAuthenticated,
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
    await env.CACHE.put(chatSessionsKey, JSON.stringify(sessions), {
      expirationTtl: 600, // 10 minutes
    });
  } catch (error) {
    console.error("Error updating chat session:", error);
    throw error;
  }
}

// PUT /api/chat/stats - Update chat session (when user sends a message or is active in chat)
export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as {
      userId: string;
      username: string;
      roomId?: string;
      isAuthenticated?: boolean;
    };

    const { userId, username, roomId = "main", isAuthenticated = false } = body;

    if (!userId || !username) {
      return createErrorResponse(
        "User ID and username are required",
        null,
        400
      );
    }

    // Update chat session
    await updateChatSession(env, roomId, {
      userId,
      username,
      isAuthenticated,
    });

    return createSuccessResponse({ message: "Chat session updated" });
  } catch (error) {
    console.error("Error updating chat session:", error);
    return createErrorResponse("Failed to update chat session", null, 500);
  }
}
