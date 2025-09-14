/**
 * Cloudflare Pages Function for User Profile API
 * Handles GET /api/auth/profile, PUT /api/auth/profile
 */

import {
  authenticate,
  requireAdmin,
  AuthContext,
} from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface User {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  role: "viewer" | "moderator" | "admin";
  permissions: string[];
  isGuest: boolean;
  passwordHash: string;
  createdAt: string;
  lastActiveAt: string;
}

interface UpdateProfileRequest {
  displayName?: string;
  email?: string;
}

interface UpdateRoleRequest {
  userId: string;
  role: "viewer" | "moderator" | "admin";
}

// Helper functions
function createSuccessResponse(data: any) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

function createErrorResponse(error: string, details?: any, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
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

// Get user by ID
async function getUserById(
  kv: KVNamespace,
  userId: string
): Promise<User | null> {
  try {
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return null;
    }
    return JSON.parse(userData) as User;
  } catch (error) {
    console.error("Error getting user by ID:", error);
    return null;
  }
}

// Update user profile
async function updateUserProfile(
  kv: KVNamespace,
  userId: string,
  updates: UpdateProfileRequest
): Promise<User | null> {
  try {
    const user = await getUserById(kv, userId);
    if (!user) {
      return null;
    }

    // Update fields
    if (updates.displayName !== undefined) {
      user.displayName = updates.displayName;
    }
    if (updates.email !== undefined) {
      // Remove old email mapping if it exists
      if (user.email) {
        await kv.delete(`user:email:${user.email.toLowerCase()}`);
      }

      // Add new email mapping if provided
      if (updates.email) {
        await kv.put(`user:email:${updates.email.toLowerCase()}`, userId);
      }

      user.email = updates.email;
    }

    user.lastActiveAt = new Date().toISOString();

    // Save updated user
    await kv.put(`user:${userId}`, JSON.stringify(user));

    return user;
  } catch (error) {
    console.error("Error updating user profile:", error);
    return null;
  }
}

// Update user role (admin only)
async function updateUserRole(
  kv: KVNamespace,
  targetUserId: string,
  newRole: "viewer" | "moderator" | "admin"
): Promise<User | null> {
  try {
    const user = await getUserById(kv, targetUserId);
    if (!user) {
      return null;
    }

    user.role = newRole;
    user.permissions = getUserPermissions(newRole);
    user.lastActiveAt = new Date().toISOString();

    // Save updated user
    await kv.put(`user:${targetUserId}`, JSON.stringify(user));

    return user;
  } catch (error) {
    console.error("Error updating user role:", error);
    return null;
  }
}

// Validate profile update request
function validateProfileUpdate(body: any): body is UpdateProfileRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  if (body.displayName !== undefined) {
    if (typeof body.displayName !== "string" || body.displayName.length > 50) {
      return false;
    }
  }

  if (body.email !== undefined) {
    if (
      body.email !== null &&
      (typeof body.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))
    ) {
      return false;
    }
  }

  return true;
}

// Validate role update request
function validateRoleUpdate(body: any): body is UpdateRoleRequest {
  return (
    body &&
    typeof body.userId === "string" &&
    typeof body.role === "string" &&
    ["viewer", "moderator", "admin"].includes(body.role)
  );
}

// GET /api/auth/profile - Get current user profile
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  const { user } = authResult.auth;

  // Return user data without password hash
  const { passwordHash, ...userWithoutPassword } = user as any;

  return createSuccessResponse({
    user: userWithoutPassword,
  });
}

// PUT /api/auth/profile - Update user profile
export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;

  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const body = await request.json();
    const url = new URL(request.url);
    const isRoleUpdate = url.searchParams.get("action") === "update-role";

    if (isRoleUpdate) {
      // Role update requires admin privileges
      const adminAuthResult = await requireAdmin()(request, env);
      if (!adminAuthResult.success) {
        return adminAuthResult.response;
      }

      if (!validateRoleUpdate(body)) {
        return createErrorResponse("Invalid role update request", null, 400);
      }

      const { userId, role } = body;
      const updatedUser = await updateUserRole(env.CACHE, userId, role);

      if (!updatedUser) {
        return createErrorResponse("User not found", null, 404);
      }

      // Log analytics event
      try {
        await env["UNTELEVISED-LIVE"].writeDataPoint({
          blobs: ["user_role_updated", userId, role],
          doubles: [Date.now()],
          indexes: ["admin"],
        });
      } catch (analyticsError) {
        console.error("Failed to log analytics:", analyticsError);
      }

      const { passwordHash, ...userWithoutPassword } = updatedUser;

      return createSuccessResponse({
        user: userWithoutPassword,
        message: `User role updated to ${role}`,
      });
    } else {
      // Profile update
      if (!validateProfileUpdate(body)) {
        return createErrorResponse("Invalid profile update request", null, 400);
      }

      const updatedUser = await updateUserProfile(
        env.CACHE,
        authResult.auth.user.id,
        body
      );

      if (!updatedUser) {
        return createErrorResponse("Failed to update profile", null, 500);
      }

      const { passwordHash, ...userWithoutPassword } = updatedUser;

      return createSuccessResponse({
        user: userWithoutPassword,
        message: "Profile updated successfully",
      });
    }
  } catch (error) {
    console.error("Error updating profile:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Profile update failed", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
