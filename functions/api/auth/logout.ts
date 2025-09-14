/**
 * Cloudflare Pages Function for User Logout API
 * Handles POST /api/auth/logout
 */

import { authenticate } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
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

// Extract token from Authorization header
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}

// Invalidate session token
async function invalidateSession(kv: KVNamespace, token: string): Promise<void> {
  try {
    // Remove session from KV storage
    await kv.delete(`session:${token}`);
    
    // If it's a guest token, also remove guest data
    if (token.startsWith("gst_")) {
      const guestId = await kv.get(`guest:token:${token}`);
      if (guestId) {
        await kv.delete(`guest:token:${token}`);
        await kv.delete(`guest:${guestId}`);
      }
    }
  } catch (error) {
    console.error("Error invalidating session:", error);
    // Don't throw error - logout should succeed even if cleanup fails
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
