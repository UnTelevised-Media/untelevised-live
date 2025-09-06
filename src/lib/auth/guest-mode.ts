import { GuestUser, UnTelevisedUserInfo } from "@/types";

interface Env {
  CACHE: KVNamespace;
  STORAGE: R2Bucket;
  ANALYTICS: AnalyticsEngineDataset;
}

/**
 * Guest Mode Authentication System
 *
 * Provides anonymous user support with seamless upgrade path to full registration.
 * Inspired by Anchor's guest mode but using Cloudflare KV for persistence.
 */

export interface GuestSessionData {
  id: string;
  displayName: string;
  token: string;
  createdAt: number;
  expiresAt: number;
  ipAddress?: string;
  userAgent?: string;
}

export interface GuestUpgradeData {
  guestId: string;
  username: string;
  email?: string;
  password: string;
}

// Storage keys for Cloudflare KV
const GUEST_SESSION_PREFIX = "guest:session:";
const GUEST_COUNTER_KEY = "guest:counter";
const GUEST_CLEANUP_KEY = "guest:cleanup:last";

export class GuestModeManager {
  private env: {
    CACHE: KVNamespace;
  };

  constructor(env: Env) {
    this.env = env;
  }

  /**
   * Create a new guest session
   */
  async createGuestSession(
    displayName: string,
    options: {
      ipAddress?: string;
      userAgent?: string;
      expirationHours?: number;
    } = {}
  ): Promise<GuestUser> {
    const { ipAddress, userAgent, expirationHours = 24 } = options;

    try {
      // Generate unique guest ID
      const guestId = await this.generateGuestId();
      const token = this.generateSecureToken();
      const now = Date.now();
      const expiresAt = now + expirationHours * 60 * 60 * 1000;

      const sessionData: GuestSessionData = {
        id: guestId,
        displayName: displayName.trim(),
        token,
        createdAt: now,
        expiresAt,
        ipAddress,
        userAgent,
      };

      // Store in Cloudflare KV with TTL
      const ttlSeconds = Math.floor((expiresAt - now) / 1000);
      await this.env.CACHE.put(
        `${GUEST_SESSION_PREFIX}${guestId}`,
        JSON.stringify(sessionData),
        { expirationTtl: ttlSeconds }
      );

      // Also store by token for quick lookup
      await this.env.CACHE.put(`guest:token:${token}`, guestId, {
        expirationTtl: ttlSeconds,
      });

      return {
        id: guestId,
        displayName: sessionData.displayName,
        isGuest: true,
        token,
        createdAt: new Date(now),
        expiresAt: new Date(expiresAt),
      };
    } catch (error) {
      console.error("Failed to create guest session:", error);
      throw new Error("Failed to create guest session");
    }
  }

  /**
   * Validate and retrieve guest session
   */
  async validateGuestSession(token: string): Promise<GuestUser | null> {
    try {
      // Look up guest ID by token
      const guestId = await this.env.CACHE.get(`guest:token:${token}`);
      if (!guestId) {
        return null;
      }

      // Get session data
      const sessionDataStr = await this.env.CACHE.get(
        `${GUEST_SESSION_PREFIX}${guestId}`
      );
      if (!sessionDataStr) {
        return null;
      }

      const sessionData: GuestSessionData = JSON.parse(sessionDataStr);

      // Check if session has expired
      if (Date.now() > sessionData.expiresAt) {
        await this.cleanupGuestSession(guestId);
        return null;
      }

      return {
        id: sessionData.id,
        displayName: sessionData.displayName,
        isGuest: true,
        token: sessionData.token,
        createdAt: new Date(sessionData.createdAt),
        expiresAt: new Date(sessionData.expiresAt),
      };
    } catch (error) {
      console.error("Failed to validate guest session:", error);
      return null;
    }
  }

  /**
   * Extend guest session expiration
   */
  async extendGuestSession(
    guestId: string,
    additionalHours: number = 24
  ): Promise<boolean> {
    try {
      const sessionDataStr = await this.env.CACHE.get(
        `${GUEST_SESSION_PREFIX}${guestId}`
      );
      if (!sessionDataStr) {
        return false;
      }

      const sessionData: GuestSessionData = JSON.parse(sessionDataStr);
      const newExpiresAt =
        sessionData.expiresAt + additionalHours * 60 * 60 * 1000;

      sessionData.expiresAt = newExpiresAt;

      const ttlSeconds = Math.floor((newExpiresAt - Date.now()) / 1000);

      // Update session data
      await this.env.CACHE.put(
        `${GUEST_SESSION_PREFIX}${guestId}`,
        JSON.stringify(sessionData),
        { expirationTtl: ttlSeconds }
      );

      // Update token mapping
      await this.env.CACHE.put(`guest:token:${sessionData.token}`, guestId, {
        expirationTtl: ttlSeconds,
      });

      return true;
    } catch (error) {
      console.error("Failed to extend guest session:", error);
      return false;
    }
  }

  /**
   * Upgrade guest to full user account
   */
  async upgradeGuestToUser(
    guestId: string,
    _upgradeData: Omit<GuestUpgradeData, "guestId">
  ): Promise<{ success: boolean; userId?: string; error?: string }> {
    try {
      // Validate guest session exists
      const sessionDataStr = await this.env.CACHE.get(
        `${GUEST_SESSION_PREFIX}${guestId}`
      );
      if (!sessionDataStr) {
        return { success: false, error: "Guest session not found" };
      }

      const sessionData: GuestSessionData = JSON.parse(sessionDataStr);

      // Check if session has expired
      if (Date.now() > sessionData.expiresAt) {
        await this.cleanupGuestSession(guestId);
        return { success: false, error: "Guest session expired" };
      }

      // Here you would integrate with your existing user registration system
      // For now, we'll create a mock implementation
      const newUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

      // In a real implementation, you would:
      // 1. Check if username/email is available
      // 2. Hash the password
      // 3. Create user record in database
      // 4. Transfer any guest-specific data (chat history, preferences)
      // 5. Clean up guest session

      // Clean up guest session
      await this.cleanupGuestSession(guestId);

      return {
        success: true,
        userId: newUserId,
      };
    } catch (error) {
      console.error("Failed to upgrade guest to user:", error);
      return { success: false, error: "Upgrade failed" };
    }
  }

  /**
   * Clean up expired guest sessions
   */
  async cleanupExpiredSessions(): Promise<number> {
    try {
      // This is a simplified cleanup - in production you'd want to use
      // Cloudflare Workers Cron Triggers for this
      const lastCleanup = await this.env.CACHE.get(GUEST_CLEANUP_KEY);
      const now = Date.now();

      // Only run cleanup once per hour
      if (lastCleanup && now - parseInt(lastCleanup) < 60 * 60 * 1000) {
        return 0;
      }

      await this.env.CACHE.put(GUEST_CLEANUP_KEY, now.toString());

      // Note: Cloudflare KV automatically handles TTL expiration,
      // so this is mainly for logging/metrics
      return 0;
    } catch (error) {
      console.error("Failed to cleanup expired sessions:", error);
      return 0;
    }
  }

  /**
   * Get guest session statistics
   */
  async getGuestStats(): Promise<{
    totalSessions: number;
    activeSessions: number;
    expiredSessions: number;
  }> {
    // This would require more sophisticated tracking in a real implementation
    // For now, return mock data
    return {
      totalSessions: 0,
      activeSessions: 0,
      expiredSessions: 0,
    };
  }

  /**
   * Convert guest user to UnTelevisedUserInfo
   */
  guestToUserInfo(guest: GuestUser): UnTelevisedUserInfo {
    return {
      userId: guest.id,
      displayName: guest.displayName,
      isGuest: true,
      role: "viewer",
      permissions: ["chat.send"],
    };
  }

  /**
   * Generate unique guest ID
   */
  private async generateGuestId(): Promise<string> {
    try {
      const counter = await this.getNextGuestCounter();
      return `guest_${Date.now()}_${counter}`;
    } catch {
      // Fallback to timestamp + random
      return `guest_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }
  }

  /**
   * Generate secure token for guest session
   */
  private generateSecureToken(): string {
    // Generate a secure random token
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
      ""
    );
  }

  /**
   * Get next guest counter value
   */
  private async getNextGuestCounter(): Promise<number> {
    try {
      const stored = await this.env.CACHE.get(GUEST_COUNTER_KEY);
      const current = stored ? parseInt(stored) : 0;
      const next = current + 1;

      await this.env.CACHE.put(
        GUEST_COUNTER_KEY,
        next.toString(),
        { expirationTtl: 365 * 24 * 60 * 60 } // 1 year
      );

      return next;
    } catch (error) {
      console.error("Failed to get guest counter:", error);
      return Math.floor(Math.random() * 10000);
    }
  }

  /**
   * Clean up a specific guest session
   */
  private async cleanupGuestSession(guestId: string): Promise<void> {
    try {
      // Get session data to find token
      const sessionDataStr = await this.env.CACHE.get(
        `${GUEST_SESSION_PREFIX}${guestId}`
      );
      if (sessionDataStr) {
        const sessionData: GuestSessionData = JSON.parse(sessionDataStr);
        await this.env.CACHE.delete(`guest:token:${sessionData.token}`);
      }

      await this.env.CACHE.delete(`${GUEST_SESSION_PREFIX}${guestId}`);
    } catch (error) {
      console.error("Failed to cleanup guest session:", error);
    }
  }
}

// Utility functions for client-side usage
export function isGuestUser(userInfo: UnTelevisedUserInfo | null): boolean {
  return userInfo?.isGuest === true;
}

export function getGuestDisplayName(guestId: string): string {
  // Extract a friendly display name from guest ID
  const parts = guestId.split("_");
  if (parts.length >= 3 && parts[2]) {
    return `Guest ${parts[2].substring(0, 6)}`;
  }
  return "Guest User";
}

export function formatGuestSessionTime(guest: GuestUser): string {
  const now = new Date();
  const expires = new Date(guest.expiresAt);
  const diffMs = expires.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffMs <= 0) {
    return "Expired";
  }
  if (diffHours > 0) {
    return `${diffHours}h ${diffMinutes}m remaining`;
  }
  return `${diffMinutes}m remaining`;
}
