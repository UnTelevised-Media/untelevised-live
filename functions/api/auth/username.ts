/**
 * Cloudflare Pages Function for Username Management API
 * Handles GET /api/auth/username/check - Check username availability
 * Handles PUT /api/auth/username - Update username
 */

import { authenticate, AuthContext } from "../../lib/auth-middleware";
import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";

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

interface UsernameCheckRequest {
  username: string;
}

interface UsernameUpdateRequest {
  newUsername: string;
}

// Validate username format
function validateUsername(username: string): {
  valid: boolean;
  error?: string;
} {
  if (!username || typeof username !== "string") {
    return { valid: false, error: "Username is required" };
  }

  const trimmed = username.trim();

  if (trimmed.length < 3) {
    return {
      valid: false,
      error: "Username must be at least 3 characters long",
    };
  }

  if (trimmed.length > 20) {
    return {
      valid: false,
      error: "Username must be no more than 20 characters long",
    };
  }

  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return {
      valid: false,
      error: "Username can only contain letters, numbers, and underscores",
    };
  }

  if (trimmed.startsWith("_") || trimmed.endsWith("_")) {
    return {
      valid: false,
      error: "Username cannot start or end with an underscore",
    };
  }

  // Reserved usernames
  const reserved = [
    "admin",
    "administrator",
    "mod",
    "moderator",
    "system",
    "bot",
    "api",
    "support",
    "help",
    "guest",
    "anonymous",
    "user",
    "username",
    "null",
    "undefined",
    "root",
    "test",
    "demo",
    "example",
    "sample",
  ];

  if (reserved.includes(trimmed.toLowerCase())) {
    return { valid: false, error: "This username is reserved" };
  }

  return { valid: true };
}

// Check if username is available (excluding current user)
async function checkUsernameAvailability(
  kv: KVNamespace,
  username: string,
  excludeUserId?: string
): Promise<boolean> {
  try {
    const existingUserId = await kv.get(
      `user:username:${username.toLowerCase()}`
    );

    // If no user has this username, it's available
    if (!existingUserId) {
      return true;
    }

    // If the existing user is the current user, it's available for them
    if (excludeUserId && existingUserId === excludeUserId) {
      return true;
    }

    // Username is taken by someone else
    return false;
  } catch (error) {
    console.error("Error checking username availability:", error);
    return false;
  }
}

// Update user's username
async function updateUsername(
  kv: KVNamespace,
  userId: string,
  newUsername: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    // Get current user data
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return { success: false, error: "User not found" };
    }

    const user = JSON.parse(userData) as User;
    const oldUsername = user.username;

    // Validate new username
    const validation = validateUsername(newUsername);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check availability (excluding current user)
    const isAvailable = await checkUsernameAvailability(
      kv,
      newUsername,
      userId
    );
    if (!isAvailable) {
      return { success: false, error: "Username is already taken" };
    }

    // Update user data
    user.username = newUsername;
    user.lastActiveAt = new Date().toISOString();

    // Store updated user data
    await kv.put(`user:${userId}`, JSON.stringify(user));

    // Update username mapping
    await kv.put(`user:username:${newUsername.toLowerCase()}`, userId);

    // Remove old username mapping
    await kv.delete(`user:username:${oldUsername.toLowerCase()}`);

    return { success: true, user };
  } catch (error) {
    console.error("Error updating username:", error);
    return { success: false, error: "Failed to update username" };
  }
}

// GET /api/auth/username - Check username availability
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Authenticate user (optional for username checking, but helps with current user exclusion)
  const authResult = await authenticate(request, env);
  const currentUserId = authResult.success
    ? authResult.auth.user.id
    : undefined;

  try {
    const url = new URL(request.url);
    const username = url.searchParams.get("username");

    if (!username) {
      return createErrorResponse("Username parameter is required", null, 400);
    }

    // Validate username format
    const validation = validateUsername(username);
    if (!validation.valid) {
      return createSuccessResponse({
        available: false,
        reason: validation.error,
      });
    }

    // Check availability (excluding current user if authenticated)
    const isAvailable = await checkUsernameAvailability(
      env.CACHE,
      username,
      currentUserId
    );

    return createSuccessResponse({
      available: isAvailable,
      username: username.trim(),
      reason: isAvailable
        ? "Username is available"
        : "Username is already taken",
    });
  } catch (error) {
    console.error("Error checking username availability:", error);
    return createErrorResponse(
      "Failed to check username availability",
      null,
      500
    );
  }
}

// PUT /api/auth/username - Update username
export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Authenticate user
  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const body = (await request.json()) as UsernameUpdateRequest;
    const { newUsername } = body;

    if (!newUsername) {
      return createErrorResponse("New username is required", null, 400);
    }

    // Update username
    const result = await updateUsername(
      env.CACHE,
      authResult.auth.user.id,
      newUsername
    );

    if (!result.success) {
      return createErrorResponse(
        result.error ?? "Failed to update username",
        null,
        400
      );
    }

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["username_changed", authResult.auth.user.id, newUsername],
        doubles: [Date.now()],
        indexes: ["auth", "username"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    // Return updated user data without password hash
    const { passwordHash, ...userWithoutPassword } = result.user!;

    return createSuccessResponse({
      user: userWithoutPassword,
      message: "Username updated successfully",
    });
  } catch (error) {
    console.error("Error updating username:", error);
    return createErrorResponse("Failed to update username", null, 500);
  }
}
