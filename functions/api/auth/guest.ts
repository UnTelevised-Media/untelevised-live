/**
 * Cloudflare Pages Function for Guest Authentication API
 * Handles POST /api/auth/guest, GET /api/auth/guest
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface GuestUser {
  id: string;
  displayName: string;
  role: "viewer";
  createdAt: string;
  lastActive: string;
  sessionToken: string;
  isGuest: boolean;
  permissions: string[];
}

interface CreateGuestRequest {
  displayName: string;
}

interface ValidateGuestRequest {
  token: string;
}

// Helper function to create JSON responses
function createResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function createSuccessResponse(data: any) {
  return createResponse({
    success: true,
    ...data,
    timestamp: new Date(),
  });
}

function createErrorResponse(error: string, details?: any, status = 500) {
  return createResponse(
    {
      success: false,
      error,
      details,
      timestamp: new Date(),
    },
    status
  );
}

// Generate a unique guest ID
function generateGuestId(): string {
  return `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Generate a session token
function generateSessionToken(): string {
  return `gst_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}

// Validate display name
function isValidDisplayName(name: string): boolean {
  if (!name || name.length < 1 || name.length > 50) {
    return false;
  }

  // Check for valid characters (alphanumeric, spaces, hyphens, underscores)
  const validPattern = /^[a-zA-Z0-9\s\-_]+$/;
  return validPattern.test(name);
}

// Save guest user to KV storage
async function saveGuestUser(kv: KVNamespace, user: GuestUser): Promise<void> {
  await Promise.all([
    kv.put(`guest:${user.id}`, JSON.stringify(user), { expirationTtl: 86400 }), // 24 hours
    kv.put(`session:${user.sessionToken}`, user.id, { expirationTtl: 86400 }), // 24 hours
  ]);
}

// Get guest user by ID
async function getGuestUser(
  kv: KVNamespace,
  userId: string
): Promise<GuestUser | null> {
  try {
    const userData = await kv.get(`guest:${userId}`);
    return userData ? JSON.parse(userData) : null;
  } catch {
    return null;
  }
}

// Get guest user by session token
async function getGuestUserByToken(
  kv: KVNamespace,
  token: string
): Promise<GuestUser | null> {
  try {
    const userId = await kv.get(`session:${token}`);
    if (!userId) {
      return null;
    }

    return await getGuestUser(kv, userId);
  } catch {
    return null;
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as CreateGuestRequest;
    const { displayName } = body;

    // Validate display name
    if (!displayName || !isValidDisplayName(displayName)) {
      return createErrorResponse(
        "Invalid display name. Must be 1-50 characters and contain only letters, numbers, spaces, hyphens, and underscores.",
        null,
        400
      );
    }

    // Create new guest user
    const guestUser: GuestUser = {
      id: generateGuestId(),
      displayName: displayName.trim(),
      role: "viewer",
      createdAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      sessionToken: generateSessionToken(),
      isGuest: true,
      permissions: ["chat.send"],
    };

    // Save to KV storage
    await saveGuestUser(env.CACHE, guestUser);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["guest_created", guestUser.id],
        doubles: [Date.now()],
        indexes: ["auth"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    // Return user data without sensitive information
    return createSuccessResponse({
      user: {
        id: guestUser.id,
        displayName: guestUser.displayName,
        role: guestUser.role,
        createdAt: guestUser.createdAt,
      },
      sessionToken: guestUser.sessionToken,
      expiresAt: new Date(Date.now() + 86400000).toISOString(), // 24 hours
      message: "Guest session created successfully",
    });
  } catch (error) {
    console.error("Error creating guest session:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Failed to create guest session");
  }
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const url = new URL(request.url);
  const token = url.searchParams.get("token");

  if (!token) {
    return createErrorResponse("Missing session token", null, 400);
  }

  try {
    const guestUser = await getGuestUserByToken(env.CACHE, token);

    if (!guestUser) {
      return createErrorResponse("Invalid or expired session token", null, 401);
    }

    // Only write back if lastActive is stale (> 5 minutes) to avoid per-request KV writes
    const FIVE_MINUTES = 5 * 60 * 1000;
    if (Date.now() - new Date(guestUser.lastActive).getTime() > FIVE_MINUTES) {
      guestUser.lastActive = new Date().toISOString();
      await saveGuestUser(env.CACHE, guestUser);
    }

    // Return user data without sensitive information
    return createSuccessResponse({
      user: {
        id: guestUser.id,
        displayName: guestUser.displayName,
        role: guestUser.role,
        createdAt: guestUser.createdAt,
        lastActive: guestUser.lastActive,
      },
      valid: true,
    });
  } catch (error) {
    console.error("Error validating guest session:", error);
    return createErrorResponse("Failed to validate guest session");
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
