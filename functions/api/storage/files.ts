/**
 * Cloudflare Pages Function for Storage Files API
 * Handles GET /api/storage/files, DELETE /api/storage/files
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  STORAGE: R2Bucket;
  R2_PUBLIC_URL?: string;
}

interface FileInfo {
  key: string;
  size: number;
  lastModified: string;
  etag: string;
  url: string;
  folder: string;
  filename: string;
  type: string;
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

function getPublicUrl(env: Env, key: string): string {
  const baseUrl = env.R2_PUBLIC_URL ?? "https://pub-4a8241ce12974c76a04af4ecce3c0863.r2.dev";
  return `${baseUrl}/${key}`;
}

function getFileType(key: string): string {
  const extension = key.split(".").pop()?.toLowerCase();

  if (!extension) {
    return "unknown";
  }

  const imageExtensions = ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"];
  const videoExtensions = ["mp4", "webm", "mov", "avi", "mkv", "flv", "m4v"];
  const audioExtensions = ["mp3", "wav", "ogg", "m4a", "aac", "flac"];
  const documentExtensions = ["pdf", "doc", "docx", "txt", "rtf"];

  if (imageExtensions.includes(extension)) {
    return "image";
  }
  if (videoExtensions.includes(extension)) {
    return "video";
  }
  if (audioExtensions.includes(extension)) {
    return "audio";
  }
  if (documentExtensions.includes(extension)) {
    return "document";
  }

  return "other";
}

// GET /api/storage/files - List files in storage
export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const prefix = url.searchParams.get("prefix") ?? "";
    const maxKeys = parseInt(url.searchParams.get("limit") ?? "100");
    const folder = url.searchParams.get("folder");

    const searchPrefix = folder ? `${folder}/${prefix}` : prefix;

    // List objects from R2
    const listResult = await context.env.STORAGE.list({
      prefix: searchPrefix,
      limit: Math.min(maxKeys, 1000), // R2 limit is 1000
    });

    // Enhance file data with public URLs
    const enhancedFiles: FileInfo[] = listResult.objects.map((obj) => ({
      key: obj.key,
      size: obj.size,
      lastModified: obj.uploaded.toISOString(),
      etag: obj.etag,
      url: getPublicUrl(context.env, obj.key),
      folder: obj.key.split("/").slice(0, -1).join("/"),
      filename: obj.key.split("/").pop() || obj.key,
      type: getFileType(obj.key),
    }));

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["files_listed", searchPrefix],
        doubles: [Date.now(), enhancedFiles.length],
        indexes: ["storage", "list"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse({
      files: enhancedFiles,
      total: enhancedFiles.length,
      prefix: searchPrefix,
      truncated: listResult.truncated,
    });

  } catch (error) {
    console.error("File listing error:", error);
    return createErrorResponse(
      "Failed to list files",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// DELETE /api/storage/files - Delete multiple files
export async function onRequestDelete(context: { request: Request; env: Env }) {
  try {
    const body = await context.request.json() as { keys: string[] };

    if (!body.keys || !Array.isArray(body.keys) || body.keys.length === 0) {
      return createErrorResponse("Keys array is required", null, 400);
    }

    if (body.keys.length > 100) {
      return createErrorResponse(
        "Cannot delete more than 100 files at once",
        null,
        400
      );
    }

    // Delete files in parallel
    const deleteResults = await Promise.allSettled(
      body.keys.map(async (key: string) => {
        await context.env.STORAGE.delete(key);
        return key;
      })
    );

    const successful = deleteResults
      .filter((result) => result.status === "fulfilled")
      .map((result) => (result as PromiseFulfilledResult<string>).value);

    const failed = deleteResults
      .filter((result) => result.status === "rejected")
      .map((result, index) => ({
        key: body.keys[index],
        error: (result as PromiseRejectedResult).reason?.message || "Unknown error",
      }));

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["files_deleted"],
        doubles: [Date.now(), successful.length, failed.length],
        indexes: ["storage", "delete"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse({
      deleted: successful,
      failed,
      totalDeleted: successful.length,
      totalFailed: failed.length,
    }, `Successfully deleted ${successful.length} files`);

  } catch (error) {
    console.error("File deletion error:", error);
    return createErrorResponse(
      "Failed to delete files",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
