/**
 * POST   /api/auth/avatar – upload avatar (R2)
 * DELETE /api/auth/avatar – remove avatar
 */

import { authenticate } from "../../lib/auth-middleware";
import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { updateUser } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  STORAGE: R2Bucket;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  R2_PUBLIC_URL?: string;
}

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const auth = await authenticate(request, env);
  if (!auth.success) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("avatar") as File | null;
    if (!file) return createErrorResponse("No avatar file provided", null, 400);
    if (file.size > MAX_SIZE) return createErrorResponse("File size must be less than 5MB", null, 400);
    if (!ALLOWED_TYPES.includes(file.type)) return createErrorResponse("File must be a JPEG, PNG, GIF, or WebP image", null, 400);

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const filename = `avatars/${auth.auth.user.id}/${Date.now()}.${ext}`;

    await env.STORAGE.put(filename, file.stream(), {
      httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000" },
      customMetadata: { userId: auth.auth.user.id, uploadedAt: new Date().toISOString() },
    });

    const baseUrl = env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";
    const avatarUrl = `${baseUrl}/${filename}`;

    await updateUser(env.DB, auth.auth.user.id, { avatar: avatarUrl, last_active_at: new Date().toISOString() });

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["avatar_uploaded", auth.auth.user.id], doubles: [Date.now(), file.size], indexes: ["auth", "avatar"] });
    } catch { /* non-fatal */ }

    return createSuccessResponse({ avatarUrl, message: "Avatar uploaded successfully" });
  } catch (error) {
    console.error("Avatar upload error:", error);
    return createErrorResponse("Failed to upload avatar", null, 500);
  }
}

export async function onRequestDelete(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const auth = await authenticate(request, env);
  if (!auth.success) return auth.response;

  try {
    const { avatar } = auth.auth.user as { avatar?: string };
    if (!avatar) return createErrorResponse("No avatar to remove", null, 400);

    const filename = avatar.split("/").slice(-3).join("/");
    try { await env.STORAGE.delete(filename); } catch { /* best effort */ }

    await updateUser(env.DB, auth.auth.user.id, { avatar: null, last_active_at: new Date().toISOString() });

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["avatar_removed", auth.auth.user.id], doubles: [Date.now()], indexes: ["auth", "avatar"] });
    } catch { /* non-fatal */ }

    return createSuccessResponse({ message: "Avatar removed successfully" });
  } catch (error) {
    console.error("Avatar remove error:", error);
    return createErrorResponse("Failed to remove avatar", null, 500);
  }
}
