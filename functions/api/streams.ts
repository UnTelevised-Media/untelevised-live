/**
 * Cloudflare Pages Function for Streams API
 * Handles GET /api/streams, POST /api/streams
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  STREAM_STATE: DurableObjectNamespace;
}

interface Stream {
  id: string;
  title: string;
  url: string;
  type: "hls" | "dash" | "rtmp" | "webrtc";
  status: "live" | "offline" | "error" | "starting";
  viewerCount?: number;
  quality?: string;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateStreamRequest {
  title: string;
  url: string;
  type: "hls" | "dash" | "rtmp" | "webrtc";
  quality?: string;
  thumbnail?: string;
}

// Helper function to create JSON responses
function createResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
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

// Generate a unique stream ID
function generateStreamId(): string {
  return `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Validate stream URL
function isValidStreamUrl(url: string, type: string): boolean {
  try {
    const parsedUrl = new URL(url);

    switch (type) {
      case "hls":
        return parsedUrl.pathname.endsWith(".m3u8");
      case "dash":
        return parsedUrl.pathname.endsWith(".mpd");
      case "rtmp":
        return parsedUrl.protocol === "rtmp:";
      case "webrtc":
        return parsedUrl.protocol === "https:" || parsedUrl.protocol === "wss:";
      default:
        return false;
    }
  } catch {
    return false;
  }
}

// Get all streams from KV storage
async function getAllStreams(kv: KVNamespace): Promise<Stream[]> {
  try {
    const streamsList = await kv.list({ prefix: "stream:" });
    const streams: Stream[] = [];

    for (const key of streamsList.keys) {
      const streamData = await kv.get(key.name);
      if (streamData) {
        try {
          streams.push(JSON.parse(streamData));
        } catch (e) {
          console.error(`Failed to parse stream data for ${key.name}:`, e);
        }
      }
    }

    return streams.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (error) {
    console.error("Error fetching streams from KV:", error);
    return [];
  }
}

// Save stream to KV storage
async function saveStream(kv: KVNamespace, stream: Stream): Promise<void> {
  await kv.put(`stream:${stream.id}`, JSON.stringify(stream));
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");
    const limit = parseInt(url.searchParams.get("limit") ?? "50");
    const offset = parseInt(url.searchParams.get("offset") ?? "0");

    let streams = await getAllStreams(env.CACHE);

    // Apply filters
    if (status) {
      streams = streams.filter((stream) => stream.status === status);
    }

    if (type) {
      streams = streams.filter((stream) => stream.type === type);
    }

    // Apply pagination
    const paginatedStreams = streams.slice(offset, offset + limit);

    return createSuccessResponse({
      data: paginatedStreams,
      pagination: {
        total: streams.length,
        limit,
        offset,
        hasNext: offset + limit < streams.length,
        hasPrev: offset > 0,
      },
    });
  } catch (error) {
    console.error("Error fetching streams:", error);
    return createErrorResponse("Failed to fetch streams");
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as CreateStreamRequest;
    const { title, url, type, quality, thumbnail } = body;

    // Validate required fields
    if (!title || !url || !type) {
      return createErrorResponse(
        "Missing required fields: title, url, type",
        null,
        400
      );
    }

    // Validate stream URL
    if (!isValidStreamUrl(url, type)) {
      return createErrorResponse(
        "Invalid stream URL for the specified type",
        null,
        400
      );
    }

    // Create new stream
    const stream: Stream = {
      id: generateStreamId(),
      title: title.trim(),
      url: url.trim(),
      type,
      status: "offline",
      quality: quality ?? "auto",
      thumbnail,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save to KV storage
    await saveStream(env.CACHE, stream);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["stream_created", stream.type, stream.id],
        doubles: [Date.now()],
        indexes: ["streams"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    return createSuccessResponse({
      data: stream,
      message: "Stream created successfully",
    });
  } catch (error) {
    console.error("Error creating stream:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Failed to create stream");
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
