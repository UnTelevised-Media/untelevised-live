/**
 * Cloudflare Pages Function for Password Management API
 * Handles PUT /api/auth/password - Change password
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

interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}

// Validate password strength
function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
  if (!password || typeof password !== "string") {
    return { valid: false, error: "Password is required" };
  }

  if (password.length < 8) {
    return {
      valid: false,
      error: "Password must be at least 8 characters long",
    };
  }

  if (password.length > 128) {
    return {
      valid: false,
      error: "Password must be no more than 128 characters long",
    };
  }

  // Check for at least one letter and one number (basic strength check)
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  if (!hasLetter || !hasNumber) {
    return {
      valid: false,
      error: "Password must contain at least one letter and one number",
    };
  }

  return { valid: true };
}

// Hash password using Web Crypto API (must match register.ts implementation)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${password}untelevised_salt_2024`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Verify password against hash
async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
}

// Update user's password
async function updatePassword(
  kv: KVNamespace,
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    // Get current user data
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return { success: false, error: "User not found" };
    }

    const user = JSON.parse(userData) as User;

    // Verify current password
    const isCurrentPasswordValid = await verifyPassword(
      currentPassword,
      user.passwordHash
    );
    if (!isCurrentPasswordValid) {
      return { success: false, error: "Current password is incorrect" };
    }

    // Validate new password
    const validation = validatePassword(newPassword);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check if new password is different from current
    const isSamePassword = await verifyPassword(newPassword, user.passwordHash);
    if (isSamePassword) {
      return {
        success: false,
        error: "New password must be different from current password",
      };
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);

    // Update user data
    user.passwordHash = newPasswordHash;
    user.lastActiveAt = new Date().toISOString();

    // Store updated user data
    await kv.put(`user:${userId}`, JSON.stringify(user));

    return { success: true, user };
  } catch (error) {
    console.error("Error updating password:", error);
    return { success: false, error: "Failed to update password" };
  }
}

// PUT /api/auth/password - Change password
export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Authenticate user
  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const body = (await request.json()) as PasswordChangeRequest;
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return createErrorResponse(
        "Current password and new password are required",
        null,
        400
      );
    }

    // Update password
    const result = await updatePassword(
      env.CACHE,
      authResult.auth.user.id,
      currentPassword,
      newPassword
    );

    if (!result.success) {
      return createErrorResponse(
        result.error ?? "Failed to update password",
        null,
        400
      );
    }

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["password_changed", authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["auth", "password"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    // Return success without user data (for security)
    return createSuccessResponse({
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Error updating password:", error);
    return createErrorResponse("Failed to update password", null, 500);
  }
}
