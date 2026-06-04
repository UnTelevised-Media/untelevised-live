/**
 * Cloudflare Pages Function for Admin Video Mode API
 * Handles GET /api/admin/video-mode, PUT /api/admin/video-mode
 * Requires admin authentication
 */

import { requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE"?: AnalyticsEngineDataset;
}

interface VideoMode {
  mode: "primary" | "stream-wall";
  primaryVideo?: {
    streamUrl: string;
    title: string;
    autoplay: boolean;
    controls: boolean;
    muted: boolean;
  };
  streamWall?: {
    layout: string;
    streams: Array<{
      id: string;
      url: string;
      title: string;
      position: { x: number; y: number; width: number; height: number };
    }>;
    overlays: Array<{
      type: string;
      content: string;
      position: { x: number; y: number };
    }>;
  };
  lastUpdated: string;
  updatedBy?: string;
}

interface UpdateVideoModeRequest {
  mode: "primary" | "stream-wall";
  primaryVideo?: VideoMode["primaryVideo"];
  streamWall?: VideoMode["streamWall"];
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
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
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
        "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

// Get current video mode from KV storage
async function getCurrentVideoMode(kv: KVNamespace): Promise<VideoMode> {
  try {
    const storedMode = await kv.get("video-mode:current");

    if (storedMode) {
      return JSON.parse(storedMode);
    }
  } catch (error) {
    console.error("Error fetching video mode from KV:", error);
  }

  // Return default primary video mode - no stream URL, will show offline placeholder
  return {
    mode: "primary",
    primaryVideo: {
      streamUrl: "",
      title: "UnTelevised Live",
      autoplay: true,
      controls: true,
      muted: false,
    },
    lastUpdated: new Date().toISOString(),
  };
}

// Save video mode to KV storage
async function saveVideoMode(kv: KVNamespace, mode: VideoMode): Promise<void> {
  await kv.put("video-mode:current", JSON.stringify(mode));
}

// Validate video mode request
function validateVideoModeRequest(body: any): body is UpdateVideoModeRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  if (!body.mode || !["primary", "stream-wall"].includes(body.mode)) {
    return false;
  }

  if (body.mode === "primary" && body.primaryVideo) {
    const pv = body.primaryVideo;
    if (
      typeof pv.streamUrl !== "string" ||
      typeof pv.title !== "string" ||
      typeof pv.autoplay !== "boolean" ||
      typeof pv.controls !== "boolean" ||
      typeof pv.muted !== "boolean"
    ) {
      return false;
    }
  }

  if (body.mode === "stream-wall" && body.streamWall) {
    const sw = body.streamWall;
    if (
      typeof sw.layout !== "string" ||
      !Array.isArray(sw.streams) ||
      !Array.isArray(sw.overlays)
    ) {
      return false;
    }
  }

  return true;
}

// GET /api/admin/video-mode - Get current video mode configuration
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Require admin access for video mode management
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const currentMode = await getCurrentVideoMode(env.CACHE);

    // Transform the mode to match frontend expectations (Date objects instead of strings)
    const transformedMode = {
      ...currentMode,
      lastUpdated: new Date(currentMode.lastUpdated),
    };

    return createSuccessResponse({
      mode: transformedMode,
    });
  } catch (error) {
    console.error("Error getting video mode:", error);
    return createErrorResponse(
      "Failed to get video mode configuration",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}

// PUT /api/admin/video-mode - Update video mode configuration
export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Require admin access for video mode management
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const body = await request.json();

    if (!validateVideoModeRequest(body)) {
      return createErrorResponse("Invalid video mode configuration", null, 400);
    }

    // Get current mode to preserve existing data
    const currentMode = await getCurrentVideoMode(env.CACHE);

    // Create updated mode
    const updatedMode: VideoMode = {
      ...currentMode,
      mode: body.mode,
      lastUpdated: new Date().toISOString(),
      updatedBy: authResult.auth.user.username,
    };

    // Update specific mode configuration
    if (body.mode === "primary" && body.primaryVideo) {
      updatedMode.primaryVideo = {
        ...currentMode.primaryVideo,
        ...body.primaryVideo,
      };
      // Remove stream wall config when switching to primary
      delete updatedMode.streamWall;
    } else if (body.mode === "stream-wall" && body.streamWall) {
      updatedMode.streamWall = {
        ...currentMode.streamWall,
        ...body.streamWall,
      };
      // Remove primary video config when switching to stream wall
      delete updatedMode.primaryVideo;
    }

    // Save to KV storage
    await saveVideoMode(env.CACHE, updatedMode);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"]?.writeDataPoint({
        blobs: ["video_mode_changed", body.mode, authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin", "video-mode"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    // Transform the mode to match frontend expectations (Date objects instead of strings)
    const transformedMode = {
      ...updatedMode,
      lastUpdated: new Date(updatedMode.lastUpdated),
    };

    return createSuccessResponse({
      mode: transformedMode,
      message: "Video mode updated successfully",
    });
  } catch (error) {
    console.error("Error updating video mode:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse(
      "Failed to update video mode configuration",
      null,
      500
    );
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
