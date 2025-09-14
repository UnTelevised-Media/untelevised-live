/**
 * Cloudflare Pages Function for Auth Upgrade API
 * Handles POST /api/auth/upgrade, GET /api/auth/upgrade
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface UpgradeRequest {
  guestId: string;
  username: string;
  email?: string;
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
  createdAt: string;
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

function validateUsername(username: string): {
  valid: boolean;
  error?: string;
} {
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

function validatePassword(password: string): {
  valid: boolean;
  error?: string;
} {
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

async function checkUsernameAvailability(
  cache: KVNamespace,
  username: string
): Promise<boolean> {
  const reservedUsernames = [
    "admin",
    "moderator",
    "system",
    "guest",
    "anonymous",
  ];

  if (reservedUsernames.includes(username.toLowerCase())) {
    return false;
  }

  // Check if username exists in cache
  const existingUser = await cache.get(
    `user:username:${username.toLowerCase()}`
  );
  return !existingUser;
}

async function checkEmailAvailability(
  cache: KVNamespace,
  email: string
): Promise<boolean> {
  if (!email) {
    return true;
  }

  // Check if email exists in cache
  const existingUser = await cache.get(`user:email:${email.toLowerCase()}`);
  return !existingUser;
}

async function getGuestUser(
  cache: KVNamespace,
  guestId: string
): Promise<any | null> {
  const guestData = await cache.get(`guest:${guestId}`);
  return guestData ? JSON.parse(guestData) : null;
}

function generateUserId(): string {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateAccessToken(userId: string): string {
  return `token_${userId}_${Date.now()}_${Math.random().toString(36).substring(2)}`;
}

async function createUserAccount(
  cache: KVNamespace,
  userData: UpgradeRequest
): Promise<User> {
  const userId = generateUserId();

  const user: User = {
    id: userId,
    username: userData.username,
    email: userData.email,
    displayName: userData.username,
    role: "viewer",
    permissions: ["chat.send", "stream.view"],
    isGuest: false,
    createdAt: new Date().toISOString(),
  };

  // Store user data
  await cache.put(`user:${userId}`, JSON.stringify(user));
  await cache.put(`user:username:${userData.username.toLowerCase()}`, userId);
  if (userData.email) {
    await cache.put(`user:email:${userData.email.toLowerCase()}`, userId);
  }

  return user;
}

// POST /api/auth/upgrade - Upgrade guest account to full user
export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const body = (await context.request.json()) as UpgradeRequest;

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
      return createErrorResponse(
        usernameValidation.error!,
        { field: "username" },
        400
      );
    }

    // Validate password
    const passwordValidation = validatePassword(body.password);
    if (!passwordValidation.valid) {
      return createErrorResponse(
        passwordValidation.error!,
        { field: "password" },
        400
      );
    }

    // Validate email if provided
    if (body.email) {
      const emailValidation = validateEmail(body.email);
      if (!emailValidation.valid) {
        return createErrorResponse(
          emailValidation.error!,
          { field: "email" },
          400
        );
      }
    }

    // Check if guest exists
    const guestUser = await getGuestUser(context.env.CACHE, body.guestId);
    if (!guestUser) {
      return createErrorResponse("Guest user not found", null, 404);
    }

    // Check username availability
    const usernameAvailable = await checkUsernameAvailability(
      context.env.CACHE,
      body.username
    );
    if (!usernameAvailable) {
      return createErrorResponse(
        "Username is already taken",
        { field: "username" },
        409
      );
    }

    // Check email availability if provided
    if (body.email) {
      const emailAvailable = await checkEmailAvailability(
        context.env.CACHE,
        body.email
      );
      if (!emailAvailable) {
        return createErrorResponse(
          "Email is already registered",
          { field: "email" },
          409
        );
      }
    }

    // Create user account
    const newUser = await createUserAccount(context.env.CACHE, body);

    // Generate access token
    const accessToken = generateAccessToken(newUser.id);

    // Store token
    await context.env.CACHE.put(`token:${accessToken}`, newUser.id, {
      expirationTtl: 86400 * 30,
    }); // 30 days

    // Remove guest user
    await context.env.CACHE.delete(`guest:${body.guestId}`);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["guest_upgraded", newUser.id, body.username],
        doubles: [Date.now()],
        indexes: ["auth", "upgrade"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      {
        user: newUser,
        token: accessToken,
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
      const available = await checkUsernameAvailability(
        context.env.CACHE,
        username
      );
      result.username = { available };
    }

    if (email) {
      const available = await checkEmailAvailability(context.env.CACHE, email);
      result.email = { available };
    }

    return createSuccessResponse({ availability: result });
  } catch (error) {
    console.error("Availability check failed:", error);
    return createErrorResponse("Failed to check availability");
  }
}
