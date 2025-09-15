/**
 * Authentication Middleware for Cloudflare Pages Functions
 * Provides authentication and authorization for API endpoints
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: "viewer" | "moderator" | "admin";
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
  kv: KVNamespace,
  token: string
): Promise<AuthUser | null> {
  try {
    // Check if it's a guest token
    if (token.startsWith("gst_")) {
      return await validateGuestToken(kv, token);
    }

    // Check if it's a user token
    const userId = await kv.get(`session:${token}`);
    if (!userId) {
      return null;
    }

    // Get user data
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return null;
    }

    const user = JSON.parse(userData) as AuthUser;

    // Update last active timestamp
    user.lastActiveAt = new Date().toISOString();
    await kv.put(`user:${userId}`, JSON.stringify(user));

    return user;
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

// Get user permissions based on role
function getUserPermissions(role: string): string[] {
  const rolePermissions: Record<string, string[]> = {
    viewer: ["chat.send"],
    moderator: ["chat.send", "chat.moderate", "user.kick", "user.timeout"],
    admin: [
      "chat.send",
      "chat.moderate",
      "user.kick",
      "user.timeout",
      "user.ban",
      "user.role.assign",
      "admin.access",
      "video.mode.switch",
      "video.layout.manage",
      "video.streams.assign",
      "stream.manage",
      "stream.create",
      "announcement.manage",
      "settings.manage",
    ],
  };

  return rolePermissions[role] ?? rolePermissions.viewer ?? [];
}

// Create auth context from user
function createAuthContext(user: AuthUser): AuthContext {
  return {
    user,
    hasPermission: (permission: string) =>
      user.permissions.includes(permission),
    isAdmin: () => user.role === "admin",
    isModerator: () => user.role === "moderator" || user.role === "admin",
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

  const user = await validateSessionToken(env.CACHE, token);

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

  const user = await validateSessionToken(env.CACHE, token);

  if (!user) {
    return { auth: null };
  }

  // Ensure user has current permissions for their role
  user.permissions = getUserPermissions(user.role);

  return { auth: createAuthContext(user) };
}
