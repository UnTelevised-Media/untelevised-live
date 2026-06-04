/**
 * Cloudflare Pages Function for Streams API
 * Handles GET /api/streams, POST /api/streams
 */

interface Env {
  DB: D1Database;
  "UNTELEVISED-LIVE"?: AnalyticsEngineDataset;
}

interface Stream {
  id: string;
  title: string;
  url: string;
  type:
    | "hls"
    | "dash"
    | "rtmp"
    | "webrtc"
    | "social-stream"
    | "file-url"
    | "stream-wall";
  status: "live" | "offline" | "error" | "starting";
  viewerCount?: number;
  quality?: string;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
  metadata?: StreamMetadata;
}

interface StreamMetadata {
  platform?: string;
  originalUrl?: string;
  embedUrl?: string;
  channelId?: string;
  channelName?: string;
  fileType?: string;
  fileSize?: number;
  duration?: number;
  isLive?: boolean;
  extractedAt?: string;
}

interface CreateStreamRequest {
  title: string;
  url: string;
  type:
    | "hls"
    | "dash"
    | "rtmp"
    | "webrtc"
    | "social-stream"
    | "file-url"
    | "stream-wall";
  quality?: string;
  thumbnail?: string;
  metadata?: StreamMetadata;
}

interface DbStream {
  id: string;
  title: string;
  url: string;
  type: string;
  status: string;
  quality: string | null;
  thumbnail: string | null;
  metadata: string | null;
  submitted_by: string | null;
  approved_at: string | null;
  is_on_wall: number;
  wall_position: number | null;
  created_at: string;
  updated_at: string;
}

function rowToStream(row: DbStream): Stream {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    type: row.type as Stream["type"],
    status: row.status as Stream["status"],
    quality: row.quality ?? undefined,
    thumbnail: row.thumbnail ?? undefined,
    metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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
      case "social-stream":
        return isValidSocialStreamUrl(url);
      case "file-url":
        return isValidFileUrl(url);
      case "stream-wall":
        return true; // Stream wall is a placeholder for now
      default:
        return false;
    }
  } catch {
    return false;
  }
}

// Validate social media stream URLs
function isValidSocialStreamUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.toLowerCase();

    // YouTube live streams
    if (hostname.includes("youtube.com") || hostname.includes("youtu.be")) {
      return (
        url.includes("/live/") ||
        url.includes("watch?v=") ||
        url.includes("/embed/")
      );
    }

    // Twitch streams
    if (hostname.includes("twitch.tv")) {
      return parsedUrl.pathname.split("/").length >= 2;
    }

    // TikTok live streams
    if (hostname.includes("tiktok.com")) {
      return url.includes("/@") || url.includes("/live/");
    }

    // Facebook live streams
    if (hostname.includes("facebook.com") || hostname.includes("fb.com")) {
      return url.includes("/live/") || url.includes("/videos/");
    }

    return false;
  } catch {
    return false;
  }
}

// Validate direct file URLs
function isValidFileUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    const pathname = parsedUrl.pathname.toLowerCase();

    // Check for supported video file extensions
    const supportedExtensions = [
      ".mp4",
      ".webm",
      ".avi",
      ".mov",
      ".mkv",
      ".m4v",
      ".flv",
    ];
    return supportedExtensions.some((ext) => pathname.endsWith(ext));
  } catch {
    return false;
  }
}

// Extract metadata for new stream types
function extractStreamMetadata(url: string, type: string): StreamMetadata {
  const metadata: StreamMetadata = {
    originalUrl: url,
    extractedAt: new Date().toISOString(),
  };

  try {
    const parsedUrl = new URL(url);

    switch (type) {
      case "social-stream":
        return extractSocialStreamMetadata(parsedUrl, metadata);
      case "file-url":
        return extractFileUrlMetadata(parsedUrl, metadata);
      case "stream-wall":
        metadata.platform = "stream-wall";
        return metadata;
      default:
        return metadata;
    }
  } catch {
    return metadata;
  }
}

function extractSocialStreamMetadata(
  parsedUrl: URL,
  metadata: StreamMetadata
): StreamMetadata {
  const hostname = parsedUrl.hostname.toLowerCase();

  if (hostname.includes("youtube.com") || hostname.includes("youtu.be")) {
    metadata.platform = "youtube";
    metadata.isLive = parsedUrl.pathname.includes("/live/");

    // Extract video/channel ID
    if (hostname.includes("youtu.be")) {
      metadata.channelId = parsedUrl.pathname.slice(1);
    } else if (parsedUrl.searchParams.has("v")) {
      metadata.channelId = parsedUrl.searchParams.get("v") ?? undefined;
    }

    metadata.embedUrl = `https://www.youtube.com/embed/${metadata.channelId ?? ""}`;
  } else if (hostname.includes("twitch.tv")) {
    metadata.platform = "twitch";
    metadata.isLive = true;

    const pathParts = parsedUrl.pathname.split("/");
    metadata.channelName = pathParts[1];
    metadata.embedUrl = `https://player.twitch.tv/?channel=${metadata.channelName}&parent=${hostname}`;
  } else if (hostname.includes("tiktok.com")) {
    metadata.platform = "tiktok";
    metadata.isLive = parsedUrl.pathname.includes("/live/");

    const userMatch = parsedUrl.pathname.match(/@([^\/]+)/);
    if (userMatch) {
      metadata.channelName = userMatch[1];
    }
  } else if (hostname.includes("facebook.com") || hostname.includes("fb.com")) {
    metadata.platform = "facebook";
    metadata.isLive = parsedUrl.pathname.includes("/live/");
    metadata.embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(parsedUrl.toString())}`;
  }

  return metadata;
}

function extractFileUrlMetadata(
  parsedUrl: URL,
  metadata: StreamMetadata
): StreamMetadata {
  metadata.platform = "file-url";
  metadata.isLive = false;

  const pathname = parsedUrl.pathname.toLowerCase();
  const extension = pathname.split(".").pop();

  if (extension) {
    metadata.fileType = extension;
  }

  return metadata;
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");
    const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "50"), 100);
    const offset = Math.max(parseInt(url.searchParams.get("offset") ?? "0"), 0);

    // Build WHERE clause dynamically
    const conditions: string[] = [];
    const bindings: (string | number)[] = [];

    if (status) {
      conditions.push("status = ?");
      bindings.push(status);
    }
    if (type) {
      conditions.push("type = ?");
      bindings.push(type);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rowsResult, countResult] = await Promise.all([
      env.DB.prepare(`SELECT * FROM streams ${where} ORDER BY updated_at DESC LIMIT ? OFFSET ?`)
        .bind(...bindings, limit, offset)
        .all<DbStream>(),
      env.DB.prepare(`SELECT COUNT(*) as total FROM streams ${where}`)
        .bind(...bindings)
        .first<{ total: number }>(),
    ]);

    const streams = (rowsResult.results ?? []).map(rowToStream);
    const total = countResult?.total ?? 0;

    return createSuccessResponse({
      data: streams,
      pagination: {
        total,
        limit,
        offset,
        hasNext: offset + limit < total,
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

    // Extract metadata for new stream types
    const extractedMetadata = extractStreamMetadata(url, type);
    const finalMetadata = { ...extractedMetadata, ...body.metadata };

    const now = new Date().toISOString();
    const stream: Stream = {
      id: generateStreamId(),
      title: title.trim(),
      url: url.trim(),
      type,
      status: "offline",
      quality: quality ?? "auto",
      thumbnail,
      metadata: finalMetadata,
      createdAt: now,
      updatedAt: now,
    };

    await env.DB.prepare(`
      INSERT INTO streams (id, title, url, type, status, quality, thumbnail, metadata, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      stream.id,
      stream.title,
      stream.url,
      stream.type,
      stream.status,
      stream.quality ?? null,
      stream.thumbnail ?? null,
      JSON.stringify(stream.metadata),
      stream.createdAt,
      stream.updatedAt
    ).run();

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"]?.writeDataPoint({
        blobs: ["stream_created", stream.type, stream.id],
        doubles: [Date.now()],
        indexes: ["streams"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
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
