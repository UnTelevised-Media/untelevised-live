import { NextRequest } from "next/server";
import { verify } from "jsonwebtoken";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required");
}

export interface AuthUser {
  id: string; // User ID from database
  email: string;
  username: string;
  role: "viewer" | "moderator" | "streamer" | "admin";
  permissions: string[];
  iat: number;
  exp: number;
}

/**
 * Verify JWT token using our own JWT secret
 */
export async function verifyAuthToken(token: string): Promise<AuthUser | null> {
  try {
    const payload = verify(token, process.env.JWT_SECRET!) as AuthUser;
    return payload;
  } catch (error) {
    console.error("JWT verification failed:", error);
    return null;
  }
}

/**
 * Extract JWT token from Authorization header or cookies
 */
export function extractTokenFromRequest(request: NextRequest): string | null {
  // Try Authorization header first
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  // Try cookies as fallback
  const tokenCookie = request.cookies.get("auth-token");
  if (tokenCookie) {
    return tokenCookie.value;
  }

  return null;
}

/**
 * Validate user authentication from request
 */
export async function validateUserFromRequest(
  request: NextRequest
): Promise<AuthUser | null> {
  const token = extractTokenFromRequest(request);
  if (!token) {
    return null;
  }

  return await verifyAuthToken(token);
}

/**
 * Check if user has required permissions
 */
export function hasPermission(
  user: AuthUser,
  requiredPermissions: string[]
): boolean {
  // Check if user has all required permissions
  return requiredPermissions.every((permission) =>
    user.permissions.includes(permission)
  );
}

/**
 * Check if user is admin
 */
export function isAdmin(user: AuthUser): boolean {
  return user.role === "admin";
}

/**
 * Check if user is moderator or admin
 */
export function isModerator(user: AuthUser): boolean {
  return user.role === "moderator" || user.role === "admin";
}

/**
 * Check if user is streamer, moderator, or admin
 */
export function isStreamer(user: AuthUser): boolean {
  return (
    user.role === "streamer" ||
    user.role === "moderator" ||
    user.role === "admin"
  );
}
