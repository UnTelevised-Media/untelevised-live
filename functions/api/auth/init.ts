/**
 * Cloudflare Pages Function for System Initialization
 * Handles GET /api/auth/init - Initialize system and create default admin user
 */

import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";

interface Env {
  CACHE: KVNamespace;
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

// Generate unique user ID
function generateUserId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

// Hash password using Web Crypto API
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${password}untelevised_salt_2024`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Get user permissions based on role
function getUserPermissions(role: "viewer" | "moderator" | "admin"): string[] {
  switch (role) {
    case "admin":
      return [
        "admin.access",
        "user.ban",
        "user.kick",
        "user.role.assign",
        "video.mode.switch",
        "stream.manage",
        "chat.moderate",
        "announcement.manage",
        "settings.manage",
        "chat.send",
        "stream.view",
      ];
    case "moderator":
      return [
        "user.kick",
        "chat.moderate",
        "stream.manage",
        "chat.send",
        "stream.view",
      ];
    case "viewer":
    default:
      return ["chat.send", "stream.view"];
  }
}

// Create the initial admin user if it doesn't exist
async function ensureAdminUser(kv: KVNamespace): Promise<{
  created: boolean;
  username: string;
  password?: string;
}> {
  const adminEmail = "digitalalchemiststudios@gmail.com";
  const adminUsername = "admin";
  const defaultPassword = "admin123!";

  try {
    // Check if admin user already exists
    const existingAdminId = await kv.get(
      `user:email:${adminEmail.toLowerCase()}`
    );
    if (existingAdminId) {
      return { created: false, username: adminUsername };
    }

    // Check if username is taken
    const existingUsernameId = await kv.get(
      `user:username:${adminUsername.toLowerCase()}`
    );
    if (existingUsernameId) {
      return { created: false, username: adminUsername };
    }

    // Create admin user
    const userId = generateUserId();
    const passwordHash = await hashPassword(defaultPassword);
    const now = new Date().toISOString();

    const adminUser: User = {
      id: userId,
      username: adminUsername,
      email: adminEmail,
      displayName: "Digital Alchemist Studios",
      role: "admin",
      permissions: getUserPermissions("admin"),
      isGuest: false,
      passwordHash,
      createdAt: now,
      lastActiveAt: now,
    };

    // Store admin user data
    await kv.put(`user:${userId}`, JSON.stringify(adminUser));
    await kv.put(`user:username:${adminUsername.toLowerCase()}`, userId);
    await kv.put(`user:email:${adminEmail.toLowerCase()}`, userId);

    // Increment user count
    const userCountKey = "system:user_count";
    const currentCount = await kv.get(userCountKey);
    const newCount = currentCount ? parseInt(currentCount) + 1 : 1;
    await kv.put(userCountKey, newCount.toString());

    console.log("Admin user created successfully:", adminEmail);
    return { created: true, username: adminUsername, password: defaultPassword };
  } catch (error) {
    console.error("Error creating admin user:", error);
    throw error;
  }
}

// Check system initialization status
async function getSystemStatus(kv: KVNamespace): Promise<{
  initialized: boolean;
  adminExists: boolean;
  userCount: number;
}> {
  try {
    // Check if admin user exists
    const adminExists = !!(await kv.get("user:username:admin"));
    
    // Get user count
    const userCountStr = await kv.get("system:user_count");
    const userCount = userCountStr ? parseInt(userCountStr) : 0;
    
    // System is initialized if admin exists
    const initialized = adminExists;

    return { initialized, adminExists, userCount };
  } catch (error) {
    console.error("Error checking system status:", error);
    return { initialized: false, adminExists: false, userCount: 0 };
  }
}

// GET /api/auth/init - Check system initialization status
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { env } = context;

  try {
    // Check if KV namespace is available
    if (!env.CACHE) {
      return createErrorResponse(
        "KV namespace not available",
        { kvAvailable: false },
        503
      );
    }

    const status = await getSystemStatus(env.CACHE);

    return createSuccessResponse({
      ...status,
      kvAvailable: true,
      message: status.initialized
        ? "System is initialized"
        : "System needs initialization",
    });
  } catch (error) {
    console.error("Error checking system status:", error);
    return createErrorResponse("Failed to check system status", null, 500);
  }
}

// POST /api/auth/init - Initialize system and create admin user
export async function onRequestPost(context: { request: Request; env: Env }) {
  const { env } = context;

  try {
    // Check if KV namespace is available
    if (!env.CACHE) {
      return createErrorResponse(
        "KV namespace not available",
        { kvAvailable: false },
        503
      );
    }

    // Ensure admin user exists
    const result = await ensureAdminUser(env.CACHE);

    return createSuccessResponse({
      initialized: true,
      adminCreated: result.created,
      username: result.username,
      ...(result.created && result.password ? { defaultPassword: result.password } : {}),
      message: result.created
        ? "System initialized and admin user created"
        : "System already initialized",
    });
  } catch (error) {
    console.error("Error initializing system:", error);
    return createErrorResponse("Failed to initialize system", null, 500);
  }
}

// OPTIONS handler for CORS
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
