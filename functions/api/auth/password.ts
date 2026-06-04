/**
 * PUT /api/auth/password – change password
 */

import { authenticate } from "../../lib/auth-middleware";
import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { getUserById, updateUser } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`${password}untelevised_salt_2024`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== "string") return { valid: false, error: "Password is required" };
  if (password.length < 8) return { valid: false, error: "Password must be at least 8 characters long" };
  if (password.length > 128) return { valid: false, error: "Password must be no more than 128 characters long" };
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return { valid: false, error: "Password must contain at least one letter and one number" };
  return { valid: true };
}

export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const auth = await authenticate(request, env);
  if (!auth.success) return auth.response;

  try {
    const { currentPassword, newPassword } = await request.json() as { currentPassword?: string; newPassword?: string };
    if (!currentPassword || !newPassword) return createErrorResponse("Current password and new password are required", null, 400);

    const user = await getUserById(env.DB, auth.auth.user.id);
    if (!user) return createErrorResponse("User not found", null, 404);

    if (await hashPassword(currentPassword) !== user.password_hash) {
      return createErrorResponse("Current password is incorrect", null, 400);
    }

    const validation = validatePassword(newPassword);
    if (!validation.valid) return createErrorResponse(validation.error!, null, 400);

    if (await hashPassword(newPassword) === user.password_hash) {
      return createErrorResponse("New password must be different from current password", null, 400);
    }

    await updateUser(env.DB, user.id, { password_hash: await hashPassword(newPassword), last_active_at: new Date().toISOString() });

    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["password_changed", user.id], doubles: [Date.now()], indexes: ["auth", "password"] });
    } catch { /* non-fatal */ }

    return createSuccessResponse({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Password change error:", error);
    return createErrorResponse("Failed to update password", null, 500);
  }
}
