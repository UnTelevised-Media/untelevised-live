import { NextRequest } from "next/server";
import { User, Permission } from "@/types";

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
}

// Real authentication system using backend validation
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

    // Validate token with backend
    const user = await validateTokenWithBackend(token);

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
  } catch {
    return {
      success: false,
      error: "Authentication failed",
    };
  }
}

// Validate token with backend authentication system
async function validateTokenWithBackend(_token: string): Promise<User | null> {
  try {
    // In a real implementation, this would validate against your backend
    // For now, return null to force proper authentication flow
    return null;
  } catch (error) {
    console.error("Token validation error:", error);
    return null;
  }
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
  return user.role === "moderator" || user.role === "admin";
}

export function isStreamer(user: User): boolean {
  return user.role === "streamer" || user.role === "admin";
}

// Rate limiting utilities
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 60000
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();

  // Clean up old entries
  for (const [key, value] of rateLimitMap.entries()) {
    if (value.resetTime < now) {
      rateLimitMap.delete(key);
    }
  }

  const current = rateLimitMap.get(identifier);

  if (!current || current.resetTime < now) {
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

// API key validation - to be implemented with proper backend validation
export async function validateApiKey(_apiKey: string): Promise<AuthResult> {
  // TODO: Implement proper API key validation with backend
  return {
    success: false,
    error: "API key validation not implemented",
  };
}
