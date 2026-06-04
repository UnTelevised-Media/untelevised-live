/**
 * Cloudflare Pages Function for Admin Primary Video Configuration API
 * Handles GET /api/admin/primary-video, PATCH /api/admin/primary-video
 * Requires admin authentication
 */

import { requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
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

interface UpdatePrimaryVideoRequest {
  streamUrl?: string;
  title?: string;
  autoplay?: boolean;
  controls?: boolean;
  muted?: boolean;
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
        "Access-Control-Allow-Methods": "GET, PATCH, OPTIONS",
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
        "Access-Control-Allow-Methods": "GET, PATCH, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

// Get current video mode from KV storage
async function getCurrentVideoMode(kv: KVNamespace): Promise<VideoMode | null> {
  try {
    const storedMode = await kv.get("video-mode:current");
    if (storedMode) {
      return JSON.parse(storedMode);
    }
    return null;
  } catch (error) {
    console.error("Error fetching video mode from KV:", error);
    return null;
  }
}

// Save video mode to KV storage
async function saveVideoMode(kv: KVNamespace, mode: VideoMode): Promise<void> {
  await kv.put("video-mode:current", JSON.stringify(mode));
}

// Validate primary video update request
function validatePrimaryVideoRequest(body: any): body is UpdatePrimaryVideoRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  if (body.streamUrl !== undefined && typeof body.streamUrl !== "string") {
    return false;
  }

  if (body.title !== undefined && typeof body.title !== "string") {
    return false;
  }

  if (body.autoplay !== undefined && typeof body.autoplay !== "boolean") {
    return false;
  }

  if (body.controls !== undefined && typeof body.controls !== "boolean") {
    return false;
  }

  if (body.muted !== undefined && typeof body.muted !== "boolean") {
    return false;
  }

  return true;
}

// GET /api/admin/primary-video - Get primary video configuration
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Require video mode switch permission
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const currentMode = await getCurrentVideoMode(env.CACHE);

    if (!currentMode) {
      return createErrorResponse("No video mode is currently configured", null, 404);
    }

    if (currentMode.mode !== "primary") {
      return createErrorResponse(
        `Current mode is ${currentMode.mode}, not primary`,
        null,
        400
      );
    }

    if (!currentMode.primaryVideo) {
      return createErrorResponse("Primary video configuration not found", null, 404);
    }

    return createSuccessResponse({
      config: currentMode.primaryVideo,
      lastUpdated: new Date(currentMode.lastUpdated),
      updatedBy: currentMode.updatedBy,
    });
  } catch (error) {
    console.error("Error getting primary video config:", error);
    return createErrorResponse(
      "Failed to get primary video configuration",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}

// PATCH /api/admin/primary-video - Update primary video configuration
export async function onRequestPatch(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Require video mode switch permission
  const authResult = await requirePermission("video.mode.switch")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const body = await request.json();

    if (!validatePrimaryVideoRequest(body)) {
      return createErrorResponse(
        "Invalid primary video configuration",
        null,
        400
      );
    }

    const currentMode = await getCurrentVideoMode(env.CACHE);

    if (!currentMode) {
      return createErrorResponse("No video mode is currently configured", null, 404);
    }

    if (currentMode.mode !== "primary") {
      return createErrorResponse(
        `Current mode is ${currentMode.mode}, not primary`,
        null,
        400
      );
    }

    if (!currentMode.primaryVideo) {
      return createErrorResponse("Primary video configuration not found", null, 404);
    }

    // Update primary video configuration
    const updatedPrimaryVideo = {
      ...currentMode.primaryVideo,
      ...body,
    };

    const updatedMode: VideoMode = {
      ...currentMode,
      primaryVideo: updatedPrimaryVideo,
      lastUpdated: new Date().toISOString(),
      updatedBy: authResult.auth.user.username,
    };

    // Save to KV storage
    await saveVideoMode(env.CACHE, updatedMode);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["primary_video_updated", authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin", "video-mode"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    return createSuccessResponse({
      config: updatedPrimaryVideo,
      lastUpdated: new Date(updatedMode.lastUpdated),
      updatedBy: updatedMode.updatedBy,
      message: "Primary video configuration updated successfully",
    });
  } catch (error) {
    console.error("Error updating primary video config:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Failed to update primary video configuration", null, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
