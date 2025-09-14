/**
 * Cloudflare Pages Function for Admin Composition API
 * Handles GET /api/admin/composition, POST /api/admin/composition, DELETE /api/admin/composition
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  STREAM_STATE: DurableObjectNamespace;
}

interface CompositionConfig {
  layout?: {
    id: string;
    name: string;
    cells: Array<{
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
  };
  streams?: string[];
  overlayConfig?: {
    showChat: boolean;
    showViewerCount: boolean;
    showStreamInfo: boolean;
    position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  };
  compositeSettings?: {
    resolution: "1080p" | "720p" | "480p";
    framerate: 30 | 60;
    bitrate: number;
  };
}

interface CompositionStatus {
  status: "stopped" | "starting" | "running" | "stopping" | "error";
  outputUrl?: string;
  startedAt?: string;
  error?: string;
}

// Helper functions
function createSuccessResponse(data: any, message?: string) {
  return new Response(JSON.stringify({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  }), {
    headers: { "Content-Type": "application/json" },
  });
}

function createErrorResponse(message: string, details?: any, status = 500) {
  return new Response(JSON.stringify({
    success: false,
    error: message,
    details,
    timestamp: new Date().toISOString(),
  }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function getCompositionStatus(cache: KVNamespace): Promise<CompositionStatus> {
  const statusData = await cache.get("composition:status");
  if (!statusData) {
    return { status: "stopped" };
  }
  return JSON.parse(statusData);
}

async function saveCompositionStatus(cache: KVNamespace, status: CompositionStatus): Promise<void> {
  await cache.put("composition:status", JSON.stringify(status));
}

async function getCompositionConfig(cache: KVNamespace): Promise<CompositionConfig | null> {
  const configData = await cache.get("composition:config");
  if (!configData) {
    return null;
  }
  return JSON.parse(configData);
}

async function saveCompositionConfig(cache: KVNamespace, config: CompositionConfig): Promise<void> {
  await cache.put("composition:config", JSON.stringify(config));
}

// GET /api/admin/composition - Get composition engine status
export async function onRequestGet(context: { env: Env }) {
  try {
    const status = await getCompositionStatus(context.env.CACHE);
    const config = await getCompositionConfig(context.env.CACHE);

    return createSuccessResponse({
      status: status.status,
      outputUrl: status.outputUrl,
      startedAt: status.startedAt,
      error: status.error,
      config,
    });
  } catch (error) {
    console.error("Error getting composition engine status:", error);
    return createErrorResponse(
      "Failed to get composition engine status",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// POST /api/admin/composition - Start composition engine
export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const body = await context.request.json() as CompositionConfig;

    // Validate required fields
    if (!body.layout || !body.streams || body.streams.length === 0) {
      return createErrorResponse(
        "Missing required fields: layout and streams are required",
        null,
        400
      );
    }

    // Save configuration
    await saveCompositionConfig(context.env.CACHE, body);

    // Update status to starting
    const status: CompositionStatus = {
      status: "starting",
      startedAt: new Date().toISOString(),
    };
    await saveCompositionStatus(context.env.CACHE, status);

    // In a real implementation, this would start the actual composition engine
    // For now, we'll simulate it by updating the status to running
    setTimeout(async () => {
      const runningStatus: CompositionStatus = {
        status: "running",
        outputUrl: "https://stream.untelevised.live/composite.m3u8",
        startedAt: status.startedAt,
      };
      await saveCompositionStatus(context.env.CACHE, runningStatus);
    }, 2000);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["composition_started", body.layout.id],
        doubles: [Date.now()],
        indexes: ["admin", "composition"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      {
        status: status.status,
        startedAt: status.startedAt,
        config: body,
      },
      "Composition engine starting"
    );
  } catch (error) {
    console.error("Error starting composition engine:", error);
    return createErrorResponse(
      "Failed to start composition engine",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// DELETE /api/admin/composition - Stop composition engine
export async function onRequestDelete(context: { env: Env }) {
  try {
    // Update status to stopping
    const stoppingStatus: CompositionStatus = {
      status: "stopping",
    };
    await saveCompositionStatus(context.env.CACHE, stoppingStatus);

    // In a real implementation, this would stop the actual composition engine
    // For now, we'll simulate it by updating the status to stopped
    setTimeout(async () => {
      const stoppedStatus: CompositionStatus = {
        status: "stopped",
      };
      await saveCompositionStatus(context.env.CACHE, stoppedStatus);
    }, 1000);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["composition_stopped"],
        doubles: [Date.now()],
        indexes: ["admin", "composition"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      { status: "stopping" },
      "Composition engine stopping"
    );
  } catch (error) {
    console.error("Error stopping composition engine:", error);
    return createErrorResponse(
      "Failed to stop composition engine",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
