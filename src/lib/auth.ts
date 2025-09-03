import { NextRequest } from "next/server";
import { User, Permission } from "@/types";

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
}

// Simple mock authentication system for development
// This provides basic authentication functionality without external dependencies
export async function validateAuth(request: NextRequest): Promise<AuthResult> {
  try {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (!token) {
      return {
        success: false,
        error: "No authentication token provided",
      };
    }

    // Simple token validation for development
    const user = await validateToken(token);

    if (!user) {
      return {
        success: false,
        error: "Invalid or expired token",
      };
    }

    return {
      success: true,
      user,
    };
  } catch (error) {
    return {
      success: false,
      error: "Authentication failed",
    };
  }
}

// Simple token validation for development
// Creates mock users based on token patterns for testing
async function validateToken(token: string): Promise<User | null> {
  if (token.startsWith("admin_")) {
    return {
      id: "admin_1",
      username: "admin",
      displayName: "Administrator",
      role: "admin",
      permissions: [
        "chat.send",
        "chat.moderate",
        "stream.manage",
        "stream.create",
        "user.ban",
        "user.timeout",
        "admin.access",
      ],
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: "auto",
      },
      createdAt: new Date("2024-01-01"),
      lastActiveAt: new Date(),
    };
  }

  if (token.startsWith("mod_")) {
    return {
      id: "mod_1",
      username: "moderator",
      displayName: "Moderator",
      role: "moderator",
      permissions: [
        "chat.send",
        "chat.moderate",
        "stream.manage",
        "user.ban",
        "user.timeout",
      ],
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: "auto",
      },
      createdAt: new Date("2024-01-01"),
      lastActiveAt: new Date(),
    };
  }

  if (token.startsWith("streamer_")) {
    return {
      id: "streamer_1",
      username: "streamer",
      displayName: "Content Creator",
      role: "streamer",
      permissions: ["chat.send", "stream.create", "stream.manage"],
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: "auto",
      },
      createdAt: new Date("2024-01-01"),
      lastActiveAt: new Date(),
    };
  }

  if (token.startsWith("user_")) {
    return {
      id: "user_1",
      username: "viewer",
      displayName: "Viewer",
      role: "viewer",
      permissions: ["chat.send"],
      preferences: {
        theme: "dark",
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: "auto",
      },
      createdAt: new Date("2024-01-01"),
      lastActiveAt: new Date(),
    };
  }

  return null;
}

export function hasPermission(user: User, permission: Permission): boolean {
  return user.permissions.includes(permission);
}

export function hasRole(user: User, role: User["role"]): boolean {
  return user.role === role;
}

export function isAdmin(user: User): boolean {
  return user.role === "admin";
}

export function isModerator(user: User): boolean {
  return user.role === "moderator" ?? user.role === "admin";
}

export function isStreamer(user: User): boolean {
  return user.role === "streamer" ?? user.role === "admin";
}

// Rate limiting utilities
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 60000
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Clean up old entries
  for (const [key, value] of rateLimitMap.entries()) {
    if (value.resetTime < now) {
      rateLimitMap.delete(key);
    }
  }

  const current = rateLimitMap.get(identifier);

  if (!current ?? current.resetTime < now) {
    // New window
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    });

    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetTime: now + windowMs,
    };
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: current.resetTime,
    };
  }

  current.count++;

  return {
    allowed: true,
    remaining: maxRequests - current.count,
    resetTime: current.resetTime,
  };
}

// Simple API key validation for development
export async function validateApiKey(apiKey: string): Promise<AuthResult> {
  // Development API key for testing
  if (apiKey === "dev_api_key_123") {
    return {
      success: true,
      user: {
        id: "api_user",
        username: "api",
        displayName: "API User",
        role: "admin",
        permissions: [
          "stream.manage",
          "stream.create",
          "chat.moderate",
          "admin.access",
        ],
        preferences: {
          theme: "dark",
          chatNotifications: false,
          streamNotifications: false,
          autoplay: false,
          defaultVolume: 0.7,
          preferredQuality: "auto",
        },
        createdAt: new Date("2024-01-01"),
        lastActiveAt: new Date(),
      },
    };
  }

  return {
    success: false,
    error: "Invalid API key",
  };
}
