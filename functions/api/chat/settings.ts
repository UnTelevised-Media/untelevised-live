/**
 * Cloudflare Pages Function for Chat Settings API
 * Handles GET /api/chat/settings, PUT /api/chat/settings
 */

interface Env {
  DB: D1Database;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  CHAT_ROOM: DurableObjectNamespace;
}

interface ChatSettings {
  roomId: string;
  maxMessageLength: number;
  slowMode: boolean;
  slowModeDelay: number; // seconds
  moderationEnabled: boolean;
  allowEmotes: boolean;
  allowLinks: boolean;
  allowImages: boolean;
  bannedWords: string[];
  moderators: string[];
  mutedUsers: string[];
  roomTitle: string;
  roomDescription: string;
  isPublic: boolean;
  maxUsers: number;
  createdAt: string;
  updatedAt: string;
}

interface DbChatSettings {
  room_id: string;
  max_message_length: number;
  slow_mode: number;
  slow_mode_delay: number;
  moderation_enabled: number;
  allow_emotes: number;
  allow_links: number;
  allow_images: number;
  banned_words: string;
  moderators: string;
  muted_users: string;
  room_title: string;
  room_description: string;
  is_public: number;
  max_users: number;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
}

// Helper functions
function createSuccessResponse(data: any, message?: string) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  }), {
    headers: { "Content-Type": "application/json" },
  });
}

function createErrorResponse(message: string, details?: any, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: new Date().toISOString(),
  }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function rowToSettings(row: DbChatSettings): ChatSettings {
  return {
    roomId: row.room_id,
    maxMessageLength: row.max_message_length,
    slowMode: row.slow_mode === 1,
    slowModeDelay: row.slow_mode_delay,
    moderationEnabled: row.moderation_enabled === 1,
    allowEmotes: row.allow_emotes === 1,
    allowLinks: row.allow_links === 1,
    allowImages: row.allow_images === 1,
    bannedWords: JSON.parse(row.banned_words),
    moderators: JSON.parse(row.moderators),
    mutedUsers: JSON.parse(row.muted_users),
    roomTitle: row.room_title,
    roomDescription: row.room_description,
    isPublic: row.is_public === 1,
    maxUsers: row.max_users,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getDefaultChatSettings(roomId: string): ChatSettings {
  return {
    roomId,
    maxMessageLength: 500,
    slowMode: false,
    slowModeDelay: 5,
    moderationEnabled: true,
    allowEmotes: true,
    allowLinks: false,
    allowImages: false,
    bannedWords: ["spam", "scam", "hack"],
    moderators: [],
    mutedUsers: [],
    roomTitle: `Chat Room ${roomId}`,
    roomDescription: "Live chat for UnTelevised Live",
    isPublic: true,
    maxUsers: 1000,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

async function getChatSettings(db: D1Database, roomId: string): Promise<ChatSettings> {
  const row = await db
    .prepare("SELECT * FROM chat_room_settings WHERE room_id = ?")
    .bind(roomId)
    .first<DbChatSettings>();

  return row ? rowToSettings(row) : getDefaultChatSettings(roomId);
}

async function saveChatSettings(db: D1Database, settings: ChatSettings, updatedBy?: string): Promise<void> {
  await db.prepare(`
    INSERT INTO chat_room_settings
      (room_id, max_message_length, slow_mode, slow_mode_delay, moderation_enabled,
       allow_emotes, allow_links, allow_images, banned_words, moderators, muted_users,
       room_title, room_description, is_public, max_users, created_at, updated_at, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(room_id) DO UPDATE SET
      max_message_length = excluded.max_message_length,
      slow_mode          = excluded.slow_mode,
      slow_mode_delay    = excluded.slow_mode_delay,
      moderation_enabled = excluded.moderation_enabled,
      allow_emotes       = excluded.allow_emotes,
      allow_links        = excluded.allow_links,
      allow_images       = excluded.allow_images,
      banned_words       = excluded.banned_words,
      moderators         = excluded.moderators,
      muted_users        = excluded.muted_users,
      room_title         = excluded.room_title,
      room_description   = excluded.room_description,
      is_public          = excluded.is_public,
      max_users          = excluded.max_users,
      updated_at         = excluded.updated_at,
      updated_by         = excluded.updated_by
  `).bind(
    settings.roomId,
    settings.maxMessageLength,
    settings.slowMode ? 1 : 0,
    settings.slowModeDelay,
    settings.moderationEnabled ? 1 : 0,
    settings.allowEmotes ? 1 : 0,
    settings.allowLinks ? 1 : 0,
    settings.allowImages ? 1 : 0,
    JSON.stringify(settings.bannedWords),
    JSON.stringify(settings.moderators),
    JSON.stringify(settings.mutedUsers),
    settings.roomTitle,
    settings.roomDescription,
    settings.isPublic ? 1 : 0,
    settings.maxUsers,
    settings.createdAt,
    settings.updatedAt,
    updatedBy ?? null
  ).run();
}

function validateChatSettings(settings: Partial<ChatSettings>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (settings.maxMessageLength !== undefined) {
    if (settings.maxMessageLength < 10 || settings.maxMessageLength > 2000) {
      errors.push("Max message length must be between 10 and 2000 characters");
    }
  }

  if (settings.slowModeDelay !== undefined) {
    if (settings.slowModeDelay < 1 || settings.slowModeDelay > 300) {
      errors.push("Slow mode delay must be between 1 and 300 seconds");
    }
  }

  if (settings.maxUsers !== undefined) {
    if (settings.maxUsers < 1 || settings.maxUsers > 10000) {
      errors.push("Max users must be between 1 and 10000");
    }
  }

  if (settings.roomTitle !== undefined) {
    if (settings.roomTitle.length < 1 || settings.roomTitle.length > 100) {
      errors.push("Room title must be between 1 and 100 characters");
    }
  }

  if (settings.roomDescription !== undefined) {
    if (settings.roomDescription.length > 500) {
      errors.push("Room description must be less than 500 characters");
    }
  }

  return { valid: errors.length === 0, errors };
}

// GET /api/chat/settings - Get chat room settings
export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";

    const settings = await getChatSettings(context.env.DB, roomId);

    return createSuccessResponse(settings);
  } catch (error) {
    console.error("Error fetching chat settings:", error);
    return createErrorResponse("Failed to fetch chat settings");
  }
}

// PUT /api/chat/settings - Update chat room settings
export async function onRequestPut(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const roomId = url.searchParams.get("roomId") ?? "main";

    const body = await context.request.json() as Partial<ChatSettings>;

    // Validate the settings
    const validation = validateChatSettings(body);
    if (!validation.valid) {
      return createErrorResponse(
        "Invalid settings",
        { errors: validation.errors },
        400
      );
    }

    // Get current settings (or defaults)
    const currentSettings = await getChatSettings(context.env.DB, roomId);

    // Merge with new settings
    const updatedSettings: ChatSettings = {
      ...currentSettings,
      ...body,
      roomId, // Ensure roomId doesn't change
      updatedAt: new Date().toISOString(),
    };

    await saveChatSettings(context.env.DB, updatedSettings);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["chat_settings_updated", roomId],
        doubles: [Date.now()],
        indexes: ["chat", "settings"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(updatedSettings, "Chat settings updated successfully");

  } catch (error) {
    console.error("Error updating chat settings:", error);
    return createErrorResponse(
      "Failed to update chat settings",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
