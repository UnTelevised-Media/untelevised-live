import { WebSocketMessage } from "@/types";

interface Env {
  CACHE: KVNamespace;
  STORAGE: R2Bucket;
  ANALYTICS: AnalyticsEngineDataset;
  CHAT_ROOM: DurableObjectNamespace;
}

/**
 * Global Announcement System
 *
 * Replaces Matrix room topics with Cloudflare KV storage and WebSocket broadcasting.
 * Provides real-time announcements across all connected clients.
 */

export interface Announcement {
  id: string;
  message: string;
  createdAt: Date;
  createdBy: string;
  expiresAt?: Date;
  priority: "low" | "normal" | "high" | "urgent";
  isActive: boolean;
}

export interface AnnouncementHistory {
  announcements: Announcement[];
  lastUpdated: Date;
}

// Storage keys for Cloudflare KV
const CURRENT_ANNOUNCEMENT_KEY = "global:announcement:current";
const ANNOUNCEMENT_HISTORY_KEY = "global:announcement:history";
const ANNOUNCEMENT_COUNTER_KEY = "global:announcement:counter";

export class AnnouncementManager {
  private env: {
    CACHE: KVNamespace;
    CHAT_ROOM: DurableObjectNamespace;
  };

  constructor(env: Env) {
    this.env = env;
  }

  /**
   * Get the current active announcement
   */
  async getCurrentAnnouncement(): Promise<Announcement | null> {
    try {
      const stored = await this.env.CACHE.get(CURRENT_ANNOUNCEMENT_KEY);
      if (!stored) {
        return null;
      }

      const announcement: Announcement = JSON.parse(stored);

      // Check if announcement has expired
      if (
        announcement.expiresAt &&
        new Date() > new Date(announcement.expiresAt)
      ) {
        await this.clearCurrentAnnouncement();
        return null;
      }

      return announcement;
    } catch (error) {
      console.error("Failed to get current announcement:", error);
      return null;
    }
  }

  /**
   * Set a new announcement and broadcast to all clients
   */
  async setAnnouncement(
    message: string,
    createdBy: string,
    options: {
      priority?: Announcement["priority"];
      expiresAt?: Date;
    } = {}
  ): Promise<Announcement> {
    try {
      // Generate unique ID
      const counter = await this.getNextAnnouncementId();
      const id = `announcement_${Date.now()}_${counter}`;

      const announcement: Announcement = {
        id,
        message: message.trim(),
        createdAt: new Date(),
        createdBy,
        expiresAt: options.expiresAt,
        priority: options.priority ?? "normal",
        isActive: true,
      };

      // Store current announcement
      await this.env.CACHE.put(
        CURRENT_ANNOUNCEMENT_KEY,
        JSON.stringify(announcement),
        {
          // Set TTL if expiration is specified
          expirationTtl: options.expiresAt
            ? Math.floor((options.expiresAt.getTime() - Date.now()) / 1000)
            : undefined,
        }
      );

      // Add to history
      await this.addToHistory(announcement);

      // Broadcast to all connected clients
      await this.broadcastAnnouncement(announcement);

      return announcement;
    } catch (error) {
      console.error("Failed to set announcement:", error);
      throw new Error("Failed to set announcement");
    }
  }

  /**
   * Clear the current announcement
   */
  async clearCurrentAnnouncement(): Promise<void> {
    try {
      await this.env.CACHE.delete(CURRENT_ANNOUNCEMENT_KEY);

      // Broadcast clear message
      await this.broadcastAnnouncementClear();
    } catch (error) {
      console.error("Failed to clear announcement:", error);
      throw new Error("Failed to clear announcement");
    }
  }

  /**
   * Get announcement history
   */
  async getAnnouncementHistory(limit: number = 50): Promise<Announcement[]> {
    try {
      const stored = await this.env.CACHE.get(ANNOUNCEMENT_HISTORY_KEY);
      if (!stored) {
        return [];
      }

      const history: AnnouncementHistory = JSON.parse(stored);
      return history.announcements
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, limit);
    } catch (error) {
      console.error("Failed to get announcement history:", error);
      return [];
    }
  }

  /**
   * Add announcement to history
   */
  private async addToHistory(announcement: Announcement): Promise<void> {
    try {
      const stored = await this.env.CACHE.get(ANNOUNCEMENT_HISTORY_KEY);
      let history: AnnouncementHistory;

      if (stored) {
        history = JSON.parse(stored);
      } else {
        history = {
          announcements: [],
          lastUpdated: new Date(),
        };
      }

      // Add new announcement to beginning of array
      history.announcements.unshift(announcement);

      // Keep only last 100 announcements
      history.announcements = history.announcements.slice(0, 100);
      history.lastUpdated = new Date();

      await this.env.CACHE.put(
        ANNOUNCEMENT_HISTORY_KEY,
        JSON.stringify(history),
        { expirationTtl: 30 * 24 * 60 * 60 } // 30 days
      );
    } catch (error) {
      console.error("Failed to add to announcement history:", error);
    }
  }

  /**
   * Get next announcement ID counter
   */
  private async getNextAnnouncementId(): Promise<number> {
    try {
      const stored = await this.env.CACHE.get(ANNOUNCEMENT_COUNTER_KEY);
      const current = stored ? parseInt(stored) : 0;
      const next = current + 1;

      await this.env.CACHE.put(
        ANNOUNCEMENT_COUNTER_KEY,
        next.toString(),
        { expirationTtl: 365 * 24 * 60 * 60 } // 1 year
      );

      return next;
    } catch (error) {
      console.error("Failed to get announcement counter:", error);
      return Date.now(); // Fallback to timestamp
    }
  }

  /**
   * Broadcast announcement to all connected clients
   */
  private async broadcastAnnouncement(
    announcement: Announcement
  ): Promise<void> {
    try {
      const message: WebSocketMessage = {
        type: "announcement.update",
        payload: {
          announcement,
          message: announcement.message,
        },
        timestamp: new Date(),
      };

      await this.broadcastToAllRooms(message);
    } catch (error) {
      console.error("Failed to broadcast announcement:", error);
    }
  }

  /**
   * Broadcast announcement clear to all connected clients
   */
  private async broadcastAnnouncementClear(): Promise<void> {
    try {
      const message: WebSocketMessage = {
        type: "announcement.clear",
        payload: {},
        timestamp: new Date(),
      };

      await this.broadcastToAllRooms(message);
    } catch (error) {
      console.error("Failed to broadcast announcement clear:", error);
    }
  }

  /**
   * Broadcast message to all chat rooms
   */
  private async broadcastToAllRooms(message: WebSocketMessage): Promise<void> {
    try {
      // Get all known room IDs (this would need to be enhanced with actual room tracking)
      const roomIds = ["general", "admin"]; // Default rooms

      for (const roomId of roomIds) {
        try {
          const id = this.env.CHAT_ROOM.idFromName(roomId);
          const chatRoom = this.env.CHAT_ROOM.get(id);

          // Send broadcast message to the room
          await chatRoom.fetch("https://internal/broadcast", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(message),
          });
        } catch (roomError) {
          console.error(`Failed to broadcast to room ${roomId}:`, roomError);
          // Continue with other rooms
        }
      }
    } catch (error) {
      console.error("Failed to broadcast to all rooms:", error);
    }
  }

  /**
   * Schedule announcement expiration
   */
  async scheduleAnnouncementExpiration(
    message: string,
    createdBy: string,
    expiresAt: Date
  ): Promise<Announcement> {
    const announcement = await this.setAnnouncement(message, createdBy, {
      expiresAt,
      priority: "normal",
    });

    // The expiration is handled automatically by Cloudflare KV TTL
    return announcement;
  }

  /**
   * Create urgent announcement (high priority, short duration)
   */
  async createUrgentAnnouncement(
    message: string,
    createdBy: string,
    durationMinutes: number = 30
  ): Promise<Announcement> {
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

    return this.setAnnouncement(message, createdBy, {
      priority: "urgent",
      expiresAt,
    });
  }

  /**
   * Update existing announcement
   */
  async updateAnnouncement(
    id: string,
    updates: Partial<Pick<Announcement, "message" | "priority" | "expiresAt">>
  ): Promise<Announcement | null> {
    try {
      const current = await this.getCurrentAnnouncement();
      if (!current || current.id !== id) {
        throw new Error("Announcement not found or not current");
      }

      const updated: Announcement = {
        ...current,
        ...updates,
      };

      // Store updated announcement
      await this.env.CACHE.put(
        CURRENT_ANNOUNCEMENT_KEY,
        JSON.stringify(updated),
        {
          expirationTtl: updated.expiresAt
            ? Math.floor((updated.expiresAt.getTime() - Date.now()) / 1000)
            : undefined,
        }
      );

      // Broadcast update
      await this.broadcastAnnouncement(updated);

      return updated;
    } catch (error) {
      console.error("Failed to update announcement:", error);
      return null;
    }
  }
}

// Utility functions for client-side usage
export function formatAnnouncementTime(announcement: Announcement): string {
  const now = new Date();
  const created = new Date(announcement.createdAt);
  const diffMs = now.getTime() - created.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) {
    return "just now";
  }
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return `${diffDays}d ago`;
}

export function getAnnouncementPriorityColor(
  priority: Announcement["priority"]
): string {
  switch (priority) {
    case "urgent":
      return "text-red-500";
    case "high":
      return "text-orange-500";
    case "normal":
      return "text-blue-500";
    case "low":
      return "text-gray-500";
    default:
      return "text-blue-500";
  }
}

export function isAnnouncementExpired(announcement: Announcement): boolean {
  if (!announcement.expiresAt) {
    return false;
  }
  return new Date() > new Date(announcement.expiresAt);
}
