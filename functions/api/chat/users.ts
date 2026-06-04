/**
 * Cloudflare Pages Function for Chat Users API
 * Handles GET /api/chat/users, POST /api/chat/users
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  CHAT_ROOM: DurableObjectNamespace;
}

interface ChatUser {
  id: string;
  displayName: string;
  role: "viewer" | "moderator" | "admin";
  isGuest: boolean;
  joinedAt: string;
  lastActive: string;
  status: "online" | "away" | "offline";
  permissions: string[];
  isMuted: boolean;
  mutedUntil?: string;
}

interface UserAction {
  action: "mute" | "unmute" | "kick" | "ban" | "unban" | "promote" | "demote";
  userId: string;
  duration?: number; // minutes
  reason?: string;
}

// Helper functions
function createSuccessResponse(data: any, message?: string) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
}

function createErrorResponse(message: string, details?: any, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: { "Content-Type": "application/json" },
    }
  );
}

async function getChatUsers(
  cache: KVNamespace,
  roomId: string
): Promise<ChatUser[]> {
  const usersData = await cache.get(`chat:users:${roomId}`);

  if (!usersData) {
    return [];
  }

  const users = JSON.parse(usersData);

  // Filter out offline users older than 1 hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const activeUsers = users.filter(
    (user: ChatUser) =>
      user.status !== "offline" || user.lastActive > oneHourAgo
  );

  return activeUsers;
}

async function saveChatUsers(
  cache: KVNamespace,
  roomId: string,
  users: ChatUser[]
): Promise<void> {
  // 2-hour TTL — longer than the 1-hour inactivity filter so stale data auto-expires
  await cache.put(`chat:users:${roomId}`, JSON.stringify(users), { expirationTtl: 7200 });
}

async function addUserToRoom(
  cache: KVNamespace,
  roomId: string,
  user: Omit<ChatUser, "joinedAt" | "lastActive" | "status">
): Promise<ChatUser> {
  const users = await getChatUsers(cache, roomId);

  // Check if user already exists
  const existingUserIndex = users.findIndex((u) => u.id === user.id);

  const chatUser: ChatUser = {
    ...user,
    joinedAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    status: "online",
  };

  if (existingUserIndex >= 0) {
    // Update existing user
    users[existingUserIndex] = chatUser;
  } else {
    // Add new user
    users.push(chatUser);
  }

  await saveChatUsers(cache, roomId, users);
  return chatUser;
}

async function updateUserStatus(
  cache: KVNamespace,
  roomId: string,
  userId: string,
  status: ChatUser["status"]
): Promise<void> {
  const users = await getChatUsers(cache, roomId);
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex >= 0) {
    const user = users[userIndex];
    if (user) {
      user.status = status;
      user.lastActive = new Date().toISOString();
      await saveChatUsers(cache, roomId, users);
    }
  }
}

async function performUserAction(
  cache: KVNamespace,
  roomId: string,
  action: UserAction
): Promise<{ success: boolean; message: string }> {
  const users = await getChatUsers(cache, roomId);
  const userIndex = users.findIndex((u) => u.id === action.userId);

  if (userIndex === -1) {
    return { success: false, message: "User not found" };
  }

  const user = users[userIndex];
  if (!user) {
    return { success: false, message: "User not found" };
  }

  switch (action.action) {
    case "mute":
      user.isMuted = true;
      if (action.duration) {
        user.mutedUntil = new Date(
          Date.now() + action.duration * 60 * 1000
        ).toISOString();
      }
      break;

    case "unmute":
      user.isMuted = false;
      user.mutedUntil = undefined;
      break;

    case "kick":
      user.status = "offline";
      break;

    case "ban":
      // In a real implementation, this would add to a ban list
      user.status = "offline";
      break;

    case "promote":
      if (user.role === "viewer") {
        user.role = "moderator";
        user.permissions = [
          ...user.permissions,
          "chat.moderate",
          "chat.timeout",
        ];
      }
      break;

    case "demote":
      if (user.role === "moderator") {
        user.role = "viewer";
        user.permissions = user.permissions.filter(
          (p) => !p.startsWith("chat.moderate")
        );
      }
      break;

    default:
      return { success: false, message: "Unknown action" };
  }

  users[userIndex] = user;
  await saveChatUsers(cache, roomId, users);

  return { success: true, message: `User ${action.action} successful` };
}

// GET /api/chat/users - Get users in chat room
export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";

    const users = await getChatUsers(context.env.CACHE, roomId);

    // Group users by status
    const usersByStatus = {
      online: users.filter((u) => u.status === "online"),
      away: users.filter((u) => u.status === "away"),
      offline: users.filter((u) => u.status === "offline"),
    };

    return createSuccessResponse({
      users,
      usersByStatus,
      totalUsers: users.length,
      onlineCount: usersByStatus.online.length,
    });
  } catch (error) {
    console.error("Error fetching chat users:", error);
    return createErrorResponse("Failed to fetch chat users");
  }
}

// POST /api/chat/users - Add user to room or perform user action
export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";

    const body = (await context.request.json()) as Record<string, unknown>;

    if (body.action) {
      // Perform user action (mute, kick, etc.)
      const action = body as unknown as UserAction;

      if (!action.userId || !action.action) {
        return createErrorResponse(
          "User ID and action are required",
          null,
          400
        );
      }

      const result = await performUserAction(context.env.CACHE, roomId, action);

      if (!result.success) {
        return createErrorResponse(result.message, null, 400);
      }

      // Log analytics event
      try {
        await context.env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["chat_user_action", action.action, action.userId],
          doubles: [Date.now()],
          indexes: ["chat", "moderation"],
        });
      } catch (analyticsError) {
        console.warn("Failed to log analytics:", analyticsError);
      }

      return createSuccessResponse(
        { action: action.action, userId: action.userId },
        result.message
      );
    } else {
      // Add user to room
      const userToAdd = body as Omit<
        ChatUser,
        "joinedAt" | "lastActive" | "status"
      >;

      if (!userToAdd.id || !userToAdd.displayName) {
        return createErrorResponse(
          "User ID and display name are required",
          null,
          400
        );
      }

      const chatUser = await addUserToRoom(
        context.env.CACHE,
        roomId,
        userToAdd
      );

      // Log analytics event
      try {
        await context.env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["chat_user_joined", roomId, chatUser.id],
          doubles: [Date.now()],
          indexes: ["chat", "users"],
        });
      } catch (analyticsError) {
        console.warn("Failed to log analytics:", analyticsError);
      }

      return createSuccessResponse(chatUser, "User added to chat room");
    }
  } catch (error) {
    console.error("Error handling chat users request:", error);
    return createErrorResponse(
      "Failed to handle chat users request",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
