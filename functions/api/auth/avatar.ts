/**
 * Cloudflare Pages Function for Avatar Upload API
 * Handles POST /api/auth/avatar - Upload user avatar
 * Handles DELETE /api/auth/avatar - Remove user avatar
 */

import { authenticate } from "../../lib/auth-middleware";
import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";

interface Env {
  CACHE: KVNamespace;
  STORAGE: R2Bucket;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  R2_PUBLIC_URL?: string;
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
  avatar?: string;
  createdAt: string;
  lastActiveAt: string;
}

const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

// Validate image file
function validateAvatarFile(file: File): { valid: boolean; error?: string } {
  if (!file) {
    return { valid: false, error: "No file provided" };
  }

  if (file.size > MAX_AVATAR_SIZE) {
    return { valid: false, error: "File size must be less than 5MB" };
  }

  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "File must be a JPEG, PNG, GIF, or WebP image",
    };
  }

  return { valid: true };
}

// Generate unique filename for avatar
function generateAvatarFilename(userId: string, originalName: string): string {
  const timestamp = Date.now();
  const extension = originalName.split(".").pop()?.toLowerCase() ?? "jpg";
  return `avatars/${userId}/${timestamp}.${extension}`;
}

// Update user avatar URL in database
async function updateUserAvatar(
  kv: KVNamespace,
  userId: string,
  avatarUrl: string | null
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    // Get current user data
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return { success: false, error: "User not found" };
    }

    const user = JSON.parse(userData) as User;

    // Update avatar URL
    if (avatarUrl) {
      user.avatar = avatarUrl;
    } else {
      delete user.avatar;
    }
    user.lastActiveAt = new Date().toISOString();

    // Store updated user data
    await kv.put(`user:${userId}`, JSON.stringify(user));

    return { success: true, user };
  } catch (error) {
    console.error("Error updating user avatar:", error);
    return { success: false, error: "Failed to update user avatar" };
  }
}

// POST /api/auth/avatar - Upload avatar
export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Authenticate user
  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const formData = await request.formData();
    const file = formData.get("avatar") as File;

    if (!file) {
      return createErrorResponse("No avatar file provided", null, 400);
    }

    // Validate file
    const validation = validateAvatarFile(file);
    if (!validation.valid) {
      return createErrorResponse(validation.error!, null, 400);
    }

    // Generate filename
    const filename = generateAvatarFilename(authResult.auth.user.id, file.name);

    // Upload to R2
    try {
      await env.STORAGE.put(filename, file.stream(), {
        httpMetadata: {
          contentType: file.type,
          cacheControl: "public, max-age=31536000", // 1 year
        },
        customMetadata: {
          userId: authResult.auth.user.id,
          originalName: file.name,
          uploadedAt: new Date().toISOString(),
        },
      });
    } catch (uploadError) {
      console.error("Error uploading to R2:", uploadError);
      return createErrorResponse("Failed to upload avatar", null, 500);
    }

    // Generate public URL (use environment variable from Cloudflare)
    // Fallback to the default R2 public URL format if custom domain is not configured
    const baseUrl = env.R2_PUBLIC_URL ?? "https://untelevised-live.r2.dev";
    const avatarUrl = `${baseUrl}/${filename}`;

    // Update user record
    const updateResult = await updateUserAvatar(
      env.CACHE,
      authResult.auth.user.id,
      avatarUrl
    );
    if (!updateResult.success) {
      // Try to clean up uploaded file
      try {
        await env.STORAGE.delete(filename);
      } catch (cleanupError) {
        console.error("Error cleaning up uploaded file:", cleanupError);
      }
      return createErrorResponse(updateResult.error!, null, 500);
    }

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["avatar_uploaded", authResult.auth.user.id, filename],
        doubles: [Date.now(), file.size],
        indexes: ["auth", "avatar"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    // Return updated user data without password hash
    const { passwordHash: _passwordHash, ...userWithoutPassword } =
      updateResult.user!;

    return createSuccessResponse({
      user: userWithoutPassword,
      avatarUrl,
      message: "Avatar uploaded successfully",
    });
  } catch (error) {
    console.error("Error uploading avatar:", error);
    return createErrorResponse("Failed to upload avatar", null, 500);
  }
}

// DELETE /api/auth/avatar - Remove avatar
export async function onRequestDelete(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Authenticate user
  const authResult = await authenticate(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const user = authResult.auth.user;

    // Check if user has an avatar
    if (!user.avatar) {
      return createErrorResponse("No avatar to remove", null, 400);
    }

    // Extract filename from URL
    const avatarUrl = user.avatar;
    const filename = avatarUrl.split("/").slice(-3).join("/"); // Get last 3 parts (avatars/userId/filename)

    // Delete from R2
    try {
      await env.STORAGE.delete(filename);
    } catch (deleteError) {
      console.warn("Error deleting from R2:", deleteError);
      // Continue anyway to remove from user record
    }

    // Update user record
    const updateResult = await updateUserAvatar(env.CACHE, user.id, null);
    if (!updateResult.success) {
      return createErrorResponse(updateResult.error!, null, 500);
    }

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["avatar_removed", user.id],
        doubles: [Date.now()],
        indexes: ["auth", "avatar"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    // Return updated user data without password hash
    const { passwordHash: _passwordHash2, ...userWithoutPassword } =
      updateResult.user!;

    return createSuccessResponse({
      user: userWithoutPassword,
      message: "Avatar removed successfully",
    });
  } catch (error) {
    console.error("Error removing avatar:", error);
    return createErrorResponse("Failed to remove avatar", null, 500);
  }
}
