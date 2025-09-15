/**
 * Cloudflare Pages Function for User Registration API
 * Handles POST /api/auth/register
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface RegisterRequest {
  username: string;
  email?: string;
  password: string;
  displayName?: string;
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

// Helper functions
function createSuccessResponse(data: any) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: new Date().toISOString(),
    }),
    {
      status: 201,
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

// Generate unique user ID
function generateUserId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Generate session token
function generateSessionToken(): string {
  return `usr_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}

// Simple password hashing (in production, use a proper hashing library)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${password}untelevised_salt_2024`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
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

// Validate registration request
function validateRegisterRequest(body: any): body is RegisterRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  // Username validation
  if (
    typeof body.username !== "string" ||
    body.username.length < 3 ||
    body.username.length > 30 ||
    !/^[a-zA-Z0-9_-]+$/.test(body.username)
  ) {
    return false;
  }

  // Password validation
  if (
    typeof body.password !== "string" ||
    body.password.length < 6 ||
    body.password.length > 128
  ) {
    return false;
  }

  // Email validation (optional)
  if (body.email !== undefined) {
    if (
      typeof body.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)
    ) {
      return false;
    }
  }

  // Display name validation (optional)
  if (body.displayName !== undefined) {
    if (typeof body.displayName !== "string" || body.displayName.length > 50) {
      return false;
    }
  }

  return true;
}

// Check if username is available
async function isUsernameAvailable(
  kv: KVNamespace,
  username: string
): Promise<boolean> {
  try {
    const existing = await kv.get(`user:username:${username.toLowerCase()}`);
    return existing === null;
  } catch {
    return false;
  }
}

// Check if email is available
async function isEmailAvailable(
  kv: KVNamespace,
  email: string
): Promise<boolean> {
  try {
    const existing = await kv.get(`user:email:${email.toLowerCase()}`);
    return existing === null;
  } catch {
    return false;
  }
}

// Check if this is the first user (for initial admin setup)
async function isFirstUser(kv: KVNamespace): Promise<boolean> {
  try {
    // Check if there are any existing users by looking for a user count or any user record
    const userCountKey = "system:user_count";
    const userCount = await kv.get(userCountKey);
    return userCount === null || parseInt(userCount) === 0;
  } catch (error) {
    console.error("Error checking if first user:", error);
    return false;
  }
}

// Increment user count
async function incrementUserCount(kv: KVNamespace): Promise<void> {
  try {
    const userCountKey = "system:user_count";
    const currentCount = await kv.get(userCountKey);
    const newCount = currentCount ? parseInt(currentCount) + 1 : 1;
    await kv.put(userCountKey, newCount.toString());
  } catch (error) {
    console.error("Error incrementing user count:", error);
  }
}

// Create the initial admin user if it doesn't exist
async function ensureAdminUser(kv: KVNamespace): Promise<void> {
  const adminEmail = "digitalalchemiststudios@gmail.com";
  const adminUsername = "admin";

  try {
    // Check if admin user already exists
    const existingAdminId = await kv.get(
      `user:email:${adminEmail.toLowerCase()}`
    );
    if (existingAdminId) {
      return; // Admin already exists
    }

    // Check if username is taken
    const existingUsernameId = await kv.get(
      `user:username:${adminUsername.toLowerCase()}`
    );
    if (existingUsernameId) {
      return; // Username taken, skip creation
    }

    // Create admin user
    const userId = generateUserId();
    const passwordHash = await hashPassword("admin123!"); // Default password - should be changed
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
    await incrementUserCount(kv);

    console.log("Admin user created successfully:", adminEmail);
  } catch (error) {
    console.error("Error creating admin user:", error);
  }
}

// Create user account
async function createUser(
  kv: KVNamespace,
  userData: RegisterRequest
): Promise<User> {
  const userId = generateUserId();
  const passwordHash = await hashPassword(userData.password);
  const now = new Date().toISOString();

  // Check if this is the first user - if so, make them admin
  const firstUser = await isFirstUser(kv);
  const role = firstUser ? "admin" : "viewer";

  const user: User = {
    id: userId,
    username: userData.username,
    email: userData.email,
    displayName: userData.displayName ?? userData.username,
    role,
    permissions: getUserPermissions(role),
    isGuest: false,
    passwordHash,
    createdAt: now,
    lastActiveAt: now,
  };

  // Store user data
  await kv.put(`user:${userId}`, JSON.stringify(user));

  // Store username mapping
  await kv.put(`user:username:${userData.username.toLowerCase()}`, userId);

  // Store email mapping if provided
  if (userData.email) {
    await kv.put(`user:email:${userData.email.toLowerCase()}`, userId);
  }

  // Increment user count
  await incrementUserCount(kv);

  return user;
}

// Create session
async function createSession(kv: KVNamespace, user: User): Promise<string> {
  const sessionToken = generateSessionToken();

  // Store session
  await kv.put(`session:${sessionToken}`, user.id, {
    expirationTtl: 30 * 24 * 60 * 60, // 30 days in seconds
  });

  return sessionToken;
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    // Ensure admin user exists on first request
    await ensureAdminUser(env.CACHE);

    const body = await request.json();

    if (!validateRegisterRequest(body)) {
      return createErrorResponse(
        "Invalid registration data. Username must be 3-30 alphanumeric characters, password must be 6-128 characters.",
        null,
        400
      );
    }

    const { username, email, password, displayName } = body;

    // Check username availability
    const usernameAvailable = await isUsernameAvailable(env.CACHE, username);
    if (!usernameAvailable) {
      return createErrorResponse(
        "Username is already taken",
        { field: "username" },
        409
      );
    }

    // Check email availability if provided
    if (email) {
      const emailAvailable = await isEmailAvailable(env.CACHE, email);
      if (!emailAvailable) {
        return createErrorResponse(
          "Email is already registered",
          { field: "email" },
          409
        );
      }
    }

    // Create user account
    const user = await createUser(env.CACHE, {
      username,
      email,
      password,
      displayName,
    });

    // Create session
    const sessionToken = await createSession(env.CACHE, user);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_registered", user.id],
        doubles: [Date.now()],
        indexes: ["auth"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    // Return user data without password hash
    const { passwordHash: _passwordHash, ...userWithoutPassword } = user;

    return createSuccessResponse({
      user: userWithoutPassword,
      sessionToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      message: "Registration successful",
    });
  } catch (error) {
    console.error("Error during registration:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Registration failed", null, 500);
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
