/**
 * Cloudflare Pages Function for User Login API
 * Handles POST /api/auth/login
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface LoginRequest {
  username: string;
  password: string;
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

interface LoginResponse {
  user: Omit<User, "passwordHash">;
  sessionToken: string;
  expiresAt: string;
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
        "Access-Control-Allow-Methods": "POST, OPTIONS",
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
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

// Simple password hashing (in production, use a proper hashing library)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${password  }untelevised_salt_2024`);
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

// Generate session token
function generateSessionToken(): string {
  return `usr_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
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

// Get user by username
async function getUserByUsername(
  kv: KVNamespace,
  username: string
): Promise<User | null> {
  try {
    const userData = await kv.get(`user:username:${username.toLowerCase()}`);
    if (!userData) {
      return null;
    }

    const userId = userData;
    const userRecord = await kv.get(`user:${userId}`);
    if (!userRecord) {
      return null;
    }

    return JSON.parse(userRecord) as User;
  } catch (error) {
    console.error("Error getting user by username:", error);
    return null;
  }
}

// Create session
async function createSession(kv: KVNamespace, user: User): Promise<string> {
  const sessionToken = generateSessionToken();
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days

  // Store session
  await kv.put(`session:${sessionToken}`, user.id, {
    expirationTtl: 30 * 24 * 60 * 60, // 30 days in seconds
  });

  // Update user's last active time
  user.lastActiveAt = new Date().toISOString();
  await kv.put(`user:${user.id}`, JSON.stringify(user));

  return sessionToken;
}

// Validate login request
function validateLoginRequest(body: any): body is LoginRequest {
  return (
    body &&
    typeof body.username === "string" &&
    typeof body.password === "string" &&
    body.username.length >= 3 &&
    body.username.length <= 30 &&
    body.password.length >= 6
  );
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = await request.json();

    if (!validateLoginRequest(body)) {
      return createErrorResponse(
        "Invalid login request. Username must be 3-30 characters, password must be at least 6 characters.",
        null,
        400
      );
    }

    const { username, password } = body;

    // Get user by username
    const user = await getUserByUsername(env.CACHE, username);
    if (!user) {
      return createErrorResponse("Invalid username or password", null, 401);
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return createErrorResponse("Invalid username or password", null, 401);
    }

    // Create session
    const sessionToken = await createSession(env.CACHE, user);

    // Update user permissions based on current role
    user.permissions = getUserPermissions(user.role);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_login", user.id, user.role],
        doubles: [Date.now()],
        indexes: ["auth"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    // Return user data without password hash
    const { passwordHash, ...userWithoutPassword } = user;

    return createSuccessResponse({
      user: userWithoutPassword,
      sessionToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      message: "Login successful",
    });
  } catch (error) {
    console.error("Error during login:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Login failed", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
