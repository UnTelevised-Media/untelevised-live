/**
 * Cloudflare Pages Function for User Logout API
 * Handles POST /api/auth/logout
 */

import { authenticate } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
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

// Extract token from Authorization header
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}

// Clean up guest token data from KV; JWT user tokens are stateless and expire on their own
async function invalidateSession(
  kv: KVNamespace,
  token: string
): Promise<void> {
  try {
    if (token.startsWith("gst_")) {
      const guestId = await kv.get(`guest:token:${token}`);
      if (guestId) {
        await kv.delete(`guest:token:${token}`);
        await kv.delete(`guest:${guestId}`);
      }
      await kv.delete(`session:${token}`);
    }
    // JWT user tokens: no server-side state to delete; client discards the token
  } catch (error) {
    console.error("Error invalidating session:", error);
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const token = extractToken(request);

    if (!token) {
      // No token provided, but logout should still succeed
      return createSuccessResponse({
        message: "Logged out successfully",
      });
    }

    // Authenticate to get user info for analytics
    const authResult = await authenticate(request, env);
    let userId = "unknown";
    if (authResult.success) {
      userId = authResult.auth.user.id;
    }

    // Invalidate the session
    await invalidateSession(env.CACHE, token);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_logout", userId],
        doubles: [Date.now()],
        indexes: ["auth"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    return createSuccessResponse({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Error during logout:", error);

    // Even if there's an error, logout should succeed from client perspective
    return createSuccessResponse({
      message: "Logged out successfully",
    });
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
