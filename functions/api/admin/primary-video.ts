/**
 * Cloudflare Pages Function for Admin Primary Video Configuration API
 * Handles GET /api/admin/primary-video, PATCH /api/admin/primary-video
 * Requires admin authentication
 */

import { requirePermission } from "../../lib/auth-middleware";
import { getVideoModeConfig, setVideoModeConfig } from "../../lib/db";

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE"?: AnalyticsEngineDataset;
}

interface VideoMode {
  mode: "primary" | "offline" | "scheduler" | "stream-intake" | "stream-wall" | "music-video";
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

const DEFAULT_VIDEO_MODE: VideoMode = {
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

// Get current video mode from D1, returning a default if none exists
async function getCurrentVideoMode(db: D1Database): Promise<VideoMode> {
  try {
    const stored = await getVideoModeConfig(db);
    if (stored) { return JSON.parse(stored); }
  } catch (error) {
    console.error("Error fetching video mode from D1:", error);
  }
  return { ...DEFAULT_VIDEO_MODE, lastUpdated: new Date().toISOString() };
}

// Save video mode to D1
async function saveVideoMode(db: D1Database, mode: VideoMode, updatedBy?: string): Promise<void> {
  await setVideoModeConfig(db, JSON.stringify(mode), updatedBy);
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
    const currentMode = await getCurrentVideoMode(env.DB);

    const primaryVideo = currentMode.primaryVideo ?? DEFAULT_VIDEO_MODE.primaryVideo!;

    return createSuccessResponse({
      config: primaryVideo,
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

    const currentMode = await getCurrentVideoMode(env.DB);

    // Merge update onto existing (or default) primary video config
    const existingPrimaryVideo = currentMode.primaryVideo ?? DEFAULT_VIDEO_MODE.primaryVideo!;
    const updatedPrimaryVideo = {
      ...existingPrimaryVideo,
      ...body,
    };

    // Preserve the current mode; only default to "primary" if no mode is stored
    const resolvedMode: VideoMode["mode"] =
      currentMode.mode === "stream-wall" ? "stream-intake" : (currentMode.mode || "primary");

    const updatedMode: VideoMode = {
      ...currentMode,
      mode: resolvedMode,
      primaryVideo: updatedPrimaryVideo,
      lastUpdated: new Date().toISOString(),
      updatedBy: authResult.auth.user.username,
    };

    // Save to D1
    await saveVideoMode(env.DB, updatedMode, authResult.auth.user.username);

    // Log analytics event (optional binding)
    try {
      await env["UNTELEVISED-LIVE"]?.writeDataPoint({
        blobs: ["primary_video_updated", authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin", "video-mode"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse({
      config: updatedPrimaryVideo,
      lastUpdated: new Date(updatedMode.lastUpdated),
      updatedBy: updatedMode.updatedBy,
      message: "Primary video configuration updated successfully",
    });
  } catch (error) {
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error("Error updating primary video config:", detail);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse(`Failed to update primary video configuration: ${detail}`, null, 500);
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
