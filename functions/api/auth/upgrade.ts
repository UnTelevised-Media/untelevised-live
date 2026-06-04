/**
 * Cloudflare Pages Function for Auth Upgrade API
 * Handles POST /api/auth/upgrade, GET /api/auth/upgrade
 *
 * Upgrades a guest account to a full registered user.
 * User data is stored in D1; guest sessions and the new JWT are KV/JWT-based.
 */

import { signJWT } from "../../lib/jwt";
import { getUserByUsername, getUserByEmail, insertUser } from "../../lib/db";

interface Env {
  CACHE: KVNamespace;   // Guest sessions stay in KV (TTL-based)
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface UpgradeRequest {
  guestId: string;
  username: string;
  email?: string;
  password: string;
}

// Helper functions
function createSuccessResponse(data: any, message?: string) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
}

function createErrorResponse(message: string, details?: any, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: { "Content-Type": "application/json" },
    }
  );
}

function validateUsername(username: string): { valid: boolean; error?: string } {
  if (!username || username.length < 3) {
    return { valid: false, error: "Username must be at least 3 characters" };
  }
  if (username.length > 30) {
    return { valid: false, error: "Username too long" };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { valid: false, error: "Username contains invalid characters" };
  }
  return { valid: true };
}

function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return { valid: false, error: "Password must be at least 8 characters" };
  }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    return {
      valid: false,
      error: "Password must contain uppercase, lowercase, and number",
    };
  }
  return { valid: true };
}

function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: true }; // Email is optional
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: "Invalid email address" };
  }
  return { valid: true };
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`${password}untelevised_salt_2024`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateUserId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

const RESERVED_USERNAMES = ["admin", "moderator", "system", "guest", "anonymous"];

const VIEWER_PERMISSIONS = ["chat.send", "stream.view", "reaction.add"];

// POST /api/auth/upgrade - Upgrade guest account to full user
export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as UpgradeRequest;

    // Validate required fields
    if (!body.guestId || !body.username || !body.password) {
      return createErrorResponse(
        "Guest ID, username, and password are required",
        null,
        400
      );
    }

    // Validate username
    const usernameValidation = validateUsername(body.username);
    if (!usernameValidation.valid) {
      return createErrorResponse(usernameValidation.error!, { field: "username" }, 400);
    }

    // Validate password
    const passwordValidation = validatePassword(body.password);
    if (!passwordValidation.valid) {
      return createErrorResponse(passwordValidation.error!, { field: "password" }, 400);
    }

    // Validate email if provided
    if (body.email) {
      const emailValidation = validateEmail(body.email);
      if (!emailValidation.valid) {
        return createErrorResponse(emailValidation.error!, { field: "email" }, 400);
      }
    }

    // Verify guest session exists in KV
    const guestData = await env.CACHE.get(`guest:${body.guestId}`);
    if (!guestData) {
      return createErrorResponse("Guest user not found", null, 404);
    }

    // Check reserved usernames
    if (RESERVED_USERNAMES.includes(body.username.toLowerCase())) {
      return createErrorResponse("Username is already taken", { field: "username" }, 409);
    }

    // Check username availability in D1
    if (await getUserByUsername(env.DB, body.username)) {
      return createErrorResponse("Username is already taken", { field: "username" }, 409);
    }

    // Check email availability in D1
    if (body.email && await getUserByEmail(env.DB, body.email)) {
      return createErrorResponse("Email is already registered", { field: "email" }, 409);
    }

    // Create user in D1
    const userId = generateUserId();
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(body.password);

    await insertUser(env.DB, {
      id: userId,
      username: body.username,
      email: body.email ?? null,
      display_name: body.username,
      role: "viewer",
      permissions: JSON.stringify(VIEWER_PERMISSIONS),
      password_hash: passwordHash,
      avatar: null,
      is_guest: 0,
      created_at: now,
      last_active_at: now,
    });

    // Remove guest session from KV
    await env.CACHE.delete(`guest:${body.guestId}`);

    // Sign a JWT for the new user
    const token = await signJWT(
      {
        sub: userId,
        username: body.username,
        displayName: body.username,
        email: body.email,
        role: "viewer",
        permissions: VIEWER_PERMISSIONS,
        isGuest: false,
      },
      env.JWT_SECRET
    );

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["guest_upgraded", userId, body.username],
        doubles: [Date.now()],
        indexes: ["auth", "upgrade"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      {
        user: {
          id: userId,
          username: body.username,
          displayName: body.username,
          email: body.email,
          role: "viewer",
          permissions: VIEWER_PERMISSIONS,
          isGuest: false,
          createdAt: now,
        },
        token,
      },
      "Account upgraded successfully"
    );
  } catch (error) {
    console.error("Guest upgrade failed:", error);
    return createErrorResponse(
      "Failed to upgrade guest account",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// GET /api/auth/upgrade - Check username/email availability
export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const username = url.searchParams.get("username");
    const email = url.searchParams.get("email");

    if (!username && !email) {
      return createErrorResponse(
        "Username or email parameter is required",
        null,
        400
      );
    }

    const result: {
      username?: { available: boolean };
      email?: { available: boolean };
    } = {};

    if (username) {
      const reserved = RESERVED_USERNAMES.includes(username.toLowerCase());
      const existing = reserved ? true : !!(await getUserByUsername(context.env.DB, username));
      result.username = { available: !existing };
    }

    if (email) {
      const existing = await getUserByEmail(context.env.DB, email);
      result.email = { available: !existing };
    }

    return createSuccessResponse({ availability: result });
  } catch (error) {
    console.error("Availability check failed:", error);
    return createErrorResponse("Failed to check availability");
  }
}
