/**
 * Authentication Middleware for Cloudflare Pages Functions
 * Provides authentication and authorization for API endpoints
 */

import { verifyJWT } from "./jwt";
import { getUserById } from "./db";

interface Env {
  CACHE?: KVNamespace;
  DB?: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE"?: AnalyticsEngineDataset;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: "viewer" | "trusted" | "curator" | "moderator" | "streamer" | "admin" | "owner";
  permissions: string[];
  isGuest: boolean;
  avatar?: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

export interface AuthContext {
  user: AuthUser;
  hasPermission: (permission: string) => boolean;
  isAdmin: () => boolean;
  isModerator: () => boolean;
}

// Helper function to create error responses
function createErrorResponse(error: string, status = 401) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

// Extract token from Authorization header
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}

// Validate session token and get user data
async function validateSessionToken(
  env: Env,
  token: string
): Promise<AuthUser | null> {
  try {
    // Guest tokens are still KV-stored (low-volume, short-lived)
    if (token.startsWith("gst_")) {
      if (!env.CACHE) { return null; }
      return await validateGuestToken(env.CACHE, token);
    }

    // User tokens are signed JWTs
    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !env.DB) return null;

    // The token only proves who the user is. Role and profile come from the
    // database, so a demoted or deleted account loses access straight away.
    const user = await getUserById(env.DB, payload.sub);
    if (!user) return null;

    return {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      email: user.email ?? undefined,
      role: user.role as AuthUser["role"],
      permissions: getUserPermissions(user.role),
      isGuest: user.is_guest === 1,
      avatar: user.avatar ?? undefined,
      createdAt: user.created_at,
      lastActiveAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Token validation error:", error);
    return null;
  }
}

// Validate guest token
async function validateGuestToken(
  kv: KVNamespace,
  token: string
): Promise<AuthUser | null> {
  try {
    // Guest tokens are stored as session:${token} -> guestId
    const guestId = await kv.get(`session:${token}`);
    if (!guestId) {
      return null;
    }

    const guestData = await kv.get(`guest:${guestId}`);
    if (!guestData) {
      return null;
    }

    const guest = JSON.parse(guestData);

    // Convert guest to AuthUser format
    return {
      id: guest.id,
      username: `guest_${guest.id.split("_")[1]}`,
      displayName: guest.displayName,
      role: "viewer",
      permissions: ["chat.send"],
      isGuest: true,
      createdAt: guest.createdAt,
      lastActiveAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Guest token validation error:", error);
    return null;
  }
}

// Authoritative role → permission map (keep in sync with roles.ts)
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  viewer:    ["chat.send","stream.view","reaction.add"],
  trusted:   ["chat.send","stream.view","stream.suggest","stream.vote","reaction.add"],
  curator:   ["chat.send","stream.view","stream.suggest","stream.vote","stream.create","reaction.add"],
  moderator: ["chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode","stream.view","stream.suggest","stream.vote","user.timeout","user.kick","user.ban","user.profile.moderate","user.history.view","moderation.log.view","reaction.add"],
  streamer:  ["chat.send","chat.moderate","stream.view","stream.create","stream.manage","stream.suggest","stream.vote","user.timeout","user.kick","announcement.suggest","reaction.add"],
  admin:     ["chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode","chat.filter.manage","stream.view","stream.create","stream.manage","stream.suggest","stream.vote","user.ban","user.kick","user.timeout","user.role.assign","user.profile.moderate","user.history.view","moderation.log.view","moderation.appeals.manage","admin.access","video.mode.switch","video.layout.manage","video.streams.assign","layout.create","announcement.manage","settings.manage","reaction.add"],
  owner:     ["chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode","chat.filter.manage","stream.view","stream.create","stream.manage","stream.suggest","stream.vote","user.ban","user.kick","user.timeout","user.role.assign","user.profile.moderate","user.history.view","moderation.log.view","moderation.appeals.manage","admin.access","video.mode.switch","video.layout.manage","video.streams.assign","video.composite.control","layout.create","announcement.manage","settings.manage","reaction.add"],
};

export function getUserPermissions(role: string): string[] {
  return ROLE_PERMISSIONS[role] ?? ROLE_PERMISSIONS.viewer ?? [];
}

// Create auth context from user
function createAuthContext(user: AuthUser): AuthContext {
  return {
    user,
    hasPermission: (permission: string) =>
      user.permissions.includes(permission),
    isAdmin: () => user.role === "admin" || user.role === "owner",
    isModerator: () => ["moderator","admin","owner"].includes(user.role),
  };
}

// Main authentication middleware
export async function authenticate(
  request: Request,
  env: Env
): Promise<
  { success: true; auth: AuthContext } | { success: false; response: Response }
> {
  const token = extractToken(request);

  if (!token) {
    return {
      success: false,
      response: createErrorResponse("Authentication required"),
    };
  }

  const user = await validateSessionToken(env, token);

  if (!user) {
    return {
      success: false,
      response: createErrorResponse("Invalid or expired token"),
    };
  }

  // Ensure user has current permissions for their role
  user.permissions = getUserPermissions(user.role);

  return {
    success: true,
    auth: createAuthContext(user),
  };
}

// Authorization middleware - check if user has required permission
export function requirePermission(permission: string) {
  return async function (
    request: Request,
    env: Env
  ): Promise<
    | { success: true; auth: AuthContext }
    | { success: false; response: Response }
  > {
    const authResult = await authenticate(request, env);

    if (!authResult.success) {
      return authResult;
    }

    if (!authResult.auth.hasPermission(permission)) {
      return {
        success: false,
        response: createErrorResponse(
          `Insufficient permissions. Required: ${permission}`,
          403
        ),
      };
    }

    return authResult;
  };
}

// Authorization middleware - check if user has admin role
export function requireAdmin() {
  return requirePermission("admin.access");
}

// Authorization middleware - check if user has moderator role or higher
export function requireModerator() {
  return async function (
    request: Request,
    env: Env
  ): Promise<
    | { success: true; auth: AuthContext }
    | { success: false; response: Response }
  > {
    const authResult = await authenticate(request, env);

    if (!authResult.success) {
      return authResult;
    }

    if (!authResult.auth.isModerator()) {
      return {
        success: false,
        response: createErrorResponse("Moderator access required", 403),
      };
    }

    return authResult;
  };
}

// Optional authentication - allows both authenticated and anonymous access
export async function optionalAuth(
  request: Request,
  env: Env
): Promise<{ auth: AuthContext | null }> {
  const token = extractToken(request);

  if (!token) {
    return { auth: null };
  }

  const user = await validateSessionToken(env, token);

  if (!user) {
    return { auth: null };
  }

  // Ensure user has current permissions for their role
  user.permissions = getUserPermissions(user.role);

  return { auth: createAuthContext(user) };
}
