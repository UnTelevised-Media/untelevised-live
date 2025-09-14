/**
 * Cloudflare Pages Function for Chat Settings API
 * Handles GET /api/chat/settings, PUT /api/chat/settings
 */

interface Env {
  CACHE: KVNamespace;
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

async function getChatSettings(cache: KVNamespace, roomId: string): Promise<ChatSettings> {
  const settingsData = await cache.get(`chat:settings:${roomId}`);
  
  if (!settingsData) {
    // Return default settings
    return getDefaultChatSettings(roomId);
  }
  
  return JSON.parse(settingsData);
}

async function saveChatSettings(cache: KVNamespace, settings: ChatSettings): Promise<void> {
  await cache.put(`chat:settings:${settings.roomId}`, JSON.stringify(settings));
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

    const settings = await getChatSettings(context.env.CACHE, roomId);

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

    // Get current settings
    const currentSettings = await getChatSettings(context.env.CACHE, roomId);

    // Merge with new settings
    const updatedSettings: ChatSettings = {
      ...currentSettings,
      ...body,
      roomId, // Ensure roomId doesn't change
      updatedAt: new Date().toISOString(),
    };

    // Save updated settings
    await saveChatSettings(context.env.CACHE, updatedSettings);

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
