/**
 * Cloudflare Pages Function for Video Mode API
 * Handles GET /api/video-mode, POST /api/video-mode
 */

interface Env {
  CACHE: KVNamespace;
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
}

// Helper function to create JSON responses
function createResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function createSuccessResponse(data: any) {
  return createResponse({
    success: true,
    ...data,
    timestamp: new Date().toISOString(),
  });
}

function createErrorResponse(error: string, details?: any, status = 500) {
  return createResponse(
    {
      success: false,
      error,
      details,
      timestamp: new Date().toISOString(),
    },
    status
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

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { env } = context;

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
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as Partial<VideoMode>;

    // Validate required fields
    if (!body.mode || !["primary", "stream-wall"].includes(body.mode)) {
      return createErrorResponse(
        'Invalid or missing mode. Must be "primary" or "stream-wall"',
        null,
        400
      );
    }

    // Get current mode to preserve existing data
    const currentMode = await getCurrentVideoMode(env.CACHE);

    // Create updated mode
    const updatedMode: VideoMode = {
      ...currentMode,
      mode: body.mode,
      lastUpdated: new Date().toISOString(),
    };

    // Update specific mode configuration
    if (body.mode === "primary" && body.primaryVideo) {
      updatedMode.primaryVideo = {
        ...currentMode.primaryVideo,
        ...body.primaryVideo,
      };
    } else if (body.mode === "stream-wall" && body.streamWall) {
      updatedMode.streamWall = {
        ...currentMode.streamWall,
        ...body.streamWall,
      };
    }

    // Save to KV storage
    await saveVideoMode(env.CACHE, updatedMode);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"]?.writeDataPoint({
        blobs: ["video_mode_changed", body.mode],
        doubles: [Date.now()],
        indexes: ["video-mode"],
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

    return createErrorResponse("Failed to update video mode configuration");
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
