/**
 * Cloudflare Pages Function for Storage Upload API
 * Handles POST /api/storage/upload, GET /api/storage/upload
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  STORAGE: R2Bucket;
  R2_PUBLIC_URL?: string;
}

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/mov",
  "video/avi",
];
const ALLOWED_AUDIO_TYPES = [
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
  "audio/m4a",
];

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

// Keep uploads out of the video library folders and avoid odd key characters
function cleanFolder(folder: string | null): string {
  const name = (folder ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
  return name && name !== "uploads" ? `uploads/${name}` : "uploads";
}

function cleanExtension(filename: string): string {
  return (filename.split(".").pop() ?? "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "bin";
}

function generateUniqueId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getPublicUrl(env: Env, key: string): string {
  const baseUrl = env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";
  return `${baseUrl}/${key}`;
}

// POST /api/storage/upload - Upload files to R2
export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const formData = await context.request.formData();
    const file = formData.get("file") as File;
    const type = (formData.get("type") as string) ?? "general";
    const folder = cleanFolder(formData.get("folder") as string | null);

    if (!file) {
      return createErrorResponse("No file provided", null, 400);
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return createErrorResponse(
        `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
        null,
        400
      );
    }

    // Validate file type
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES,
    ];

    if (!allowedTypes.includes(file.type)) {
      return createErrorResponse("File type not allowed", null, 400);
    }

    // Generate unique filename
    const fileExtension = cleanExtension(file.name);
    const uniqueId = generateUniqueId();
    const timestamp = new Date().toISOString().split("T")[0];
    const key = `${folder}/${timestamp}/${uniqueId}.${fileExtension}`;

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();

    // Upload to R2
    await context.env.STORAGE.put(key, arrayBuffer, {
      httpMetadata: {
        contentType: file.type,
      },
      customMetadata: {
        originalName: file.name,
        uploadedBy: "admin",
        uploadedAt: new Date().toISOString(),
        type,
        size: file.size.toString(),
      },
    });

    const publicUrl = getPublicUrl(context.env, key);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["file_uploaded", type, file.type],
        doubles: [Date.now(), file.size],
        indexes: ["storage", "uploads"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse({
      key,
      url: publicUrl,
      size: file.size,
      type: file.type,
      originalName: file.name,
      uploadedAt: new Date().toISOString(),
    }, "File uploaded successfully");

  } catch (error) {
    console.error("Upload error:", error);
    return createErrorResponse(
      "Upload failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// GET /api/storage/upload - Get signed upload URL for direct uploads
export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const contentType = url.searchParams.get("contentType");
    const folder = cleanFolder(url.searchParams.get("folder"));
    const filename = url.searchParams.get("filename");

    if (!contentType || !filename) {
      return createErrorResponse(
        "contentType and filename are required",
        null,
        400
      );
    }

    // Validate content type
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES,
    ];

    if (!allowedTypes.includes(contentType)) {
      return createErrorResponse("Content type not allowed", null, 400);
    }

    // Generate unique key
    const fileExtension = cleanExtension(filename);
    const uniqueId = generateUniqueId();
    const timestamp = new Date().toISOString().split("T")[0];
    const key = `${folder}/${timestamp}/${uniqueId}.${fileExtension}`;

    // For Cloudflare R2, we'll return a presigned URL
    // Note: R2 presigned URLs require additional setup
    const publicUrl = getPublicUrl(context.env, key);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["upload_url_requested", contentType],
        doubles: [Date.now()],
        indexes: ["storage", "presigned"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse({
      uploadUrl: publicUrl, // In production, this would be a presigned URL
      key,
      publicUrl,
      expiresIn: 3600,
      note: "Direct upload to R2 requires presigned URL implementation",
    }, "Upload URL generated");

  } catch (error) {
    console.error("Signed URL generation error:", error);
    return createErrorResponse(
      "Failed to generate upload URL",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
