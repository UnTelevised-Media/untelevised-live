/**
 * GET  /api/auth/init  – system status check
 * POST /api/auth/init  – seed default admin user into D1
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { getUserByUsername, getUserByEmail, insertUser, updateUser, getUserCount } from "../../lib/db";

interface Env {
  DB: D1Database;
}

function generateId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`${password}untelevised_salt_2024`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

const ADMIN_PERMISSIONS = JSON.stringify([
  "chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode",
  "chat.filter.manage","stream.view","stream.create","stream.manage","stream.suggest",
  "stream.vote","user.ban","user.kick","user.timeout","user.role.assign",
  "user.profile.moderate","user.history.view","moderation.log.view",
  "moderation.appeals.manage","admin.access","video.mode.switch","video.layout.manage",
  "video.streams.assign","layout.create","announcement.manage","settings.manage","reaction.add",
]);

const SEED_ADMINS = [
  { id: "user_untelevised_001",      username: "untelevised",      email: "untelevisedmedia.live@gmail.com",      display_name: "UnTelevised" },
  { id: "user_digitalalchemyst_001", username: "digitalalchemyst", email: "digitalalchemiststudios@gmail.com", display_name: "Digital Alchemyst" },
];
const DEFAULT_PASSWORD = "PsY258456!";

async function ensureAdminUsers(db: D1Database): Promise<{ seeded: string[]; existing: string[] }> {
  const seeded: string[] = [];
  const existing: string[] = [];
  const hash = await hashPassword(DEFAULT_PASSWORD);
  const now = new Date().toISOString();

  for (const admin of SEED_ADMINS) {
    const already = await getUserByUsername(db, admin.username);
    if (already) {
      // Always re-sync role and permissions in case they drifted
      await updateUser(db, already.id, { role: "admin", permissions: ADMIN_PERMISSIONS, last_active_at: now });
      existing.push(admin.username);
    } else {
      await insertUser(db, { ...admin, role: "admin", permissions: ADMIN_PERMISSIONS, password_hash: hash, avatar: null, is_guest: 0, created_at: now, last_active_at: now });
      seeded.push(admin.username);
    }
  }

  return { seeded, existing };
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const admins = await Promise.all(SEED_ADMINS.map(a => getUserByUsername(context.env.DB, a.username)));
    const adminExists = admins.some(Boolean);
    const userCount = await getUserCount(context.env.DB);
    return createSuccessResponse({
      initialized: adminExists,
      adminExists,
      userCount,
      dbAvailable: true,
      message: adminExists ? "System is initialized" : "System needs initialization",
    });
  } catch (err) {
    console.error("Error checking system status:", err);
    return createErrorResponse("Failed to check system status", null, 500);
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const result = await ensureAdminUsers(context.env.DB);
    return createSuccessResponse({
      initialized: true,
      seeded: result.seeded,
      existing: result.existing,
      message: result.seeded.length > 0 ? `Seeded admin users: ${result.seeded.join(", ")}` : "All admin users already exist",
    });
  } catch (err) {
    console.error("Error initializing system:", err);
    return createErrorResponse("Failed to initialize system", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
