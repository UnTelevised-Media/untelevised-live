/**
 * Cloudflare Pages Function for Chat Messages API
 * Handles GET /api/chat/messages, POST /api/chat/messages
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName?: string;
  avatar?: string;
  role?: string;
  content: string;
  timestamp: string;
  type: "message" | "system" | "emote";
  metadata?: {
    emotes?: string[];
    mentions?: string[];
    isModerated?: boolean;
  };
}

interface SendMessageRequest {
  content: string;
  type?: "message" | "emote";
  roomId?: string;
}

// Helper function to create JSON responses
function createResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function createSuccessResponse(data: any) {
  return createResponse({
    success: true,
    ...data,
    timestamp: new Date(),
  });
}

function createErrorResponse(error: string, details?: any, status = 500) {
  return createResponse(
    {
      success: false,
      error,
      details,
      timestamp: new Date(),
    },
    status
  );
}

// Generate a unique message ID
function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Extract timestamp from message ID for polling
function extractTimestampFromMessageId(messageId: string): number | null {
  try {
    const parts = messageId.split("_");
    if (parts.length >= 2 && parts[0] === "msg" && parts[1]) {
      const timestamp = parseInt(parts[1]);
      return isNaN(timestamp) ? null : timestamp;
    }
    return null;
  } catch {
    return null;
  }
}

// Validate message content
function isValidMessage(content: string): boolean {
  if (!content || content.trim().length === 0) {
    return false;
  }

  if (content.length > 500) {
    return false;
  }

  // Basic content filtering (can be expanded)
  const bannedWords = ["spam", "scam"]; // Minimal list for demo
  const lowerContent = content.toLowerCase();

  return !bannedWords.some((word) => lowerContent.includes(word));
}

// Get user info from session token
async function getUserFromToken(
  kv: KVNamespace,
  authHeader?: string
): Promise<{
  id: string;
  username: string;
  displayName?: string;
  avatar?: string;
  role: string;
} | null> {
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);

  try {
    // Check if it's a guest token
    if (token.startsWith("gst_")) {
      // Handle guest tokens
      const guestId = await kv.get(`session:${token}`);
      if (!guestId) {
        return null;
      }

      const guestData = await kv.get(`guest:${guestId}`);
      if (!guestData) {
        return null;
      }

      const guest = JSON.parse(guestData);
      return {
        id: guest.id,
        username: guest.displayName,
        displayName: guest.displayName,
        role: "viewer", // Guests are always viewers
      };
    }

    // Handle regular user tokens
    const userId = await kv.get(`session:${token}`);
    if (!userId) {
      return null;
    }

    // Try to get user data from user:${userId} first (for regular users)
    let userData = await kv.get(`user:${userId}`);

    // If not found, try guest:${userId} for backward compatibility
    if (!userData) {
      userData = await kv.get(`guest:${userId}`);
    }

    if (!userData) {
      return null;
    }

    const user = JSON.parse(userData);
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName ?? user.username,
      avatar: user.avatar,
      role: user.role ?? "viewer",
    };
  } catch (error) {
    console.error("Error getting user from token:", error);
    return null;
  }
}

// Get recent messages from KV storage
async function getRecentMessages(
  kv: KVNamespace,
  roomId: string,
  limit: number
): Promise<ChatMessage[]> {
  try {
    const messagesKey = `chat:${roomId}:messages`;
    const messagesData = await kv.get(messagesKey);

    if (!messagesData) {
      return [];
    }

    const messages: ChatMessage[] = JSON.parse(messagesData);
    return messages.slice(-limit); // Get last N messages, oldest first (for proper chat display)
  } catch (error) {
    console.error("Error fetching messages:", error);
    return [];
  }
}

// Save message to KV storage
async function saveMessage(
  kv: KVNamespace,
  roomId: string,
  message: ChatMessage
): Promise<void> {
  try {
    const messagesKey = `chat:${roomId}:messages`;
    const messagesData = await kv.get(messagesKey);

    let messages: ChatMessage[] = [];
    if (messagesData) {
      messages = JSON.parse(messagesData);
    }

    messages.push(message);

    // Keep only last 1000 messages
    if (messages.length > 1000) {
      messages = messages.slice(-1000);
    }

    await kv.put(messagesKey, JSON.stringify(messages));
  } catch (error) {
    console.error("Error saving message:", error);
    throw error;
  }
}

// Update chat session when user is active
async function updateChatSession(
  kv: KVNamespace,
  roomId: string,
  sessionData: {
    userId: string;
    username: string;
    isAuthenticated: boolean;
  }
): Promise<void> {
  const chatSessionsKey = `chat:${roomId}:sessions`;
  const now = new Date().toISOString();

  try {
    // Get current chat sessions
    const sessionsData = await kv.get(chatSessionsKey);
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
    await kv.put(chatSessionsKey, JSON.stringify(sessions), {
      expirationTtl: 600, // 10 minutes
    });
  } catch (error) {
    console.error("Error updating chat session:", error);
    // Don't throw error here to avoid breaking message sending
  }
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const url = new URL(request.url);
  const roomId = url.searchParams.get("roomId") ?? "main";
  const limit = parseInt(url.searchParams.get("limit") ?? "50");
  const after = url.searchParams.get("after"); // For polling new messages

  try {
    let messages = await getRecentMessages(
      env.CACHE,
      roomId,
      Math.min(limit, 100)
    );

    // If 'after' parameter is provided, filter messages newer than the specified message ID
    if (after && after.trim() !== "") {
      const afterTimestamp = extractTimestampFromMessageId(after);
      if (afterTimestamp) {
        messages = messages.filter((msg) => {
          const msgTimestamp = extractTimestampFromMessageId(msg.id);
          return msgTimestamp && msgTimestamp > afterTimestamp;
        });
      }
    }

    // Transform messages to match frontend expectations
    const transformedMessages = messages.map((msg) => ({
      id: msg.id,
      content: msg.content,
      user: {
        id: msg.userId,
        username: msg.username,
        displayName: msg.displayName ?? msg.username,
      },
      username: msg.username,
      displayName: msg.displayName ?? msg.username,
      avatar: msg.avatar,
      role: msg.role,
      timestamp: msg.timestamp,
      createdAt: msg.timestamp,
      roomId: roomId,
      type: msg.type,
      metadata: msg.metadata,
    }));

    return createSuccessResponse({
      messages: transformedMessages,
      roomId,
      count: transformedMessages.length,
    });
  } catch (error) {
    console.error("Error fetching chat messages:", error);
    return createErrorResponse("Failed to fetch chat messages");
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as SendMessageRequest;
    const { content, type = "message", roomId = "main" } = body;

    // Get user from authorization header
    const authHeader = request.headers.get("Authorization");
    const user = await getUserFromToken(env.CACHE, authHeader ?? undefined);

    if (!user) {
      return createErrorResponse("Authentication required", null, 401);
    }

    // Validate message content
    if (!isValidMessage(content)) {
      return createErrorResponse("Invalid message content", null, 400);
    }

    // Create message
    const message: ChatMessage = {
      id: generateMessageId(),
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      role: user.role,
      content: content.trim(),
      timestamp: new Date().toISOString(),
      type,
      metadata: {
        emotes: [], // TODO: Parse emotes
        mentions: [], // TODO: Parse mentions
        isModerated: false,
      },
    };

    // Save message
    await saveMessage(env.CACHE, roomId, message);

    // Update chat session to track active chatters
    await updateChatSession(env.CACHE, roomId, {
      userId: user.id,
      username: user.username,
      isAuthenticated: user.role !== "viewer" || !user.id.startsWith("guest_"),
    });

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["chat_message_sent", roomId, user.id],
        doubles: [Date.now(), content.length],
        indexes: ["chat"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    // Transform message to match frontend expectations
    const transformedMessage = {
      id: message.id,
      content: message.content,
      user: {
        id: message.userId,
        username: message.username,
        displayName: message.username,
      },
      timestamp: message.timestamp,
      createdAt: message.timestamp,
      roomId: roomId,
      type: message.type,
      metadata: message.metadata,
    };

    return createSuccessResponse({
      message: transformedMessage,
      success: true,
    });
  } catch (error) {
    console.error("Error sending chat message:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Failed to send message");
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
