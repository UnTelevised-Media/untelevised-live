/**
 * Cloudflare Pages Function for Admin Streams API
 * Handles GET /api/admin/streams, POST /api/admin/streams
 */

import { requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  DB: D1Database;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE"?: AnalyticsEngineDataset;
}

interface StreamSubmission {
  id: string;
  title: string;
  url: string;
  type: "hls" | "rtmp" | "webrtc";
  submittedBy: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

interface ApprovedStream {
  id: string;
  title: string;
  url: string;
  type: "hls" | "rtmp" | "webrtc";
  status: "live" | "offline" | "error";
  approvedAt: string;
  isOnStreamWall: boolean;
  streamWallPosition?: number;
}

interface ReviewAction {
  submissionId: string;
  action: "approve" | "reject";
  rejectionReason?: string;
}

interface StreamWallAction {
  streamId: string;
  action: "add" | "remove";
  position?: number;
}

// Helper functions
function createSuccessResponse(data: any, message?: string) {
  return new Response(
    JSON.stringify({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
}

function createErrorResponse(message: string, details?: any, status = 500) {
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      details,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: { "Content-Type": "application/json" },
    }
  );
}

async function getPendingSubmissions(
  cache: KVNamespace
): Promise<StreamSubmission[]> {
  const submissionsData = await cache.get("admin:submissions:pending");
  return submissionsData ? JSON.parse(submissionsData) : [];
}

async function getApprovedStreams(
  cache: KVNamespace
): Promise<ApprovedStream[]> {
  const streamsData = await cache.get("admin:streams:approved");
  return streamsData ? JSON.parse(streamsData) : [];
}

async function getStreamWallStreams(
  cache: KVNamespace
): Promise<ApprovedStream[]> {
  const streams = await getApprovedStreams(cache);
  return streams
    .filter((stream) => stream.isOnStreamWall)
    .sort((a, b) => (a.streamWallPosition ?? 0) - (b.streamWallPosition ?? 0));
}

async function savePendingSubmissions(
  cache: KVNamespace,
  submissions: StreamSubmission[]
): Promise<void> {
  await cache.put("admin:submissions:pending", JSON.stringify(submissions));
}

async function saveApprovedStreams(
  cache: KVNamespace,
  streams: ApprovedStream[]
): Promise<void> {
  await cache.put("admin:streams:approved", JSON.stringify(streams));
}

async function approveSubmission(
  cache: KVNamespace,
  submissionId: string
): Promise<ApprovedStream | null> {
  const submissions = await getPendingSubmissions(cache);
  const submissionIndex = submissions.findIndex((s) => s.id === submissionId);

  if (submissionIndex === -1) {
    return null;
  }

  const submission = submissions[submissionIndex];
  if (!submission) {
    return null;
  }

  // Remove from pending
  submissions.splice(submissionIndex, 1);
  await savePendingSubmissions(cache, submissions);

  // Add to approved
  const approvedStream: ApprovedStream = {
    id: submission.id,
    title: submission.title,
    url: submission.url,
    type: submission.type,
    status: "offline",
    approvedAt: new Date().toISOString(),
    isOnStreamWall: false,
  };

  const approvedStreams = await getApprovedStreams(cache);
  approvedStreams.push(approvedStream);
  await saveApprovedStreams(cache, approvedStreams);

  return approvedStream;
}

async function rejectSubmission(
  cache: KVNamespace,
  submissionId: string,
  reason: string
): Promise<boolean> {
  const submissions = await getPendingSubmissions(cache);
  const submissionIndex = submissions.findIndex((s) => s.id === submissionId);

  if (submissionIndex === -1) {
    return false;
  }

  const submission = submissions[submissionIndex];
  if (!submission) {
    return false;
  }

  // Update submission status
  submission.status = "rejected";
  submission.rejectionReason = reason;
  submission.reviewedAt = new Date().toISOString();

  await savePendingSubmissions(cache, submissions);
  return true;
}

async function addToStreamWall(
  cache: KVNamespace,
  streamId: string
): Promise<ApprovedStream | null> {
  const streams = await getApprovedStreams(cache);
  const streamIndex = streams.findIndex((s) => s.id === streamId);

  if (streamIndex === -1) {
    return null;
  }

  const stream = streams[streamIndex];
  if (!stream) {
    return null;
  }

  // Find next available position
  const wallStreams = streams.filter((s) => s.isOnStreamWall);
  const nextPosition =
    wallStreams.length > 0
      ? Math.max(...wallStreams.map((s) => s.streamWallPosition ?? 0)) + 1
      : 1;

  stream.isOnStreamWall = true;
  stream.streamWallPosition = nextPosition;

  await saveApprovedStreams(cache, streams);
  return stream;
}

async function removeFromStreamWall(
  cache: KVNamespace,
  streamId: string
): Promise<ApprovedStream | null> {
  const streams = await getApprovedStreams(cache);
  const streamIndex = streams.findIndex((s) => s.id === streamId);

  if (streamIndex === -1) {
    return null;
  }

  const stream = streams[streamIndex];
  if (!stream) {
    return null;
  }

  stream.isOnStreamWall = false;
  stream.streamWallPosition = undefined;

  await saveApprovedStreams(cache, streams);
  return stream;
}

// GET /api/admin/streams - Get admin stream data
export async function onRequestGet(context: { request: Request; env: Env }) {
  const authResult = await requirePermission("stream.manage")(context.request, context.env);
  if (!authResult.success) { return authResult.response; }

  try {
    const url = new URL(context.request.url);
    const type = url.searchParams.get("type");

    switch (type) {
      case "pending":
        const pendingSubmissions = await getPendingSubmissions(
          context.env.CACHE
        );
        return createSuccessResponse({ submissions: pendingSubmissions });

      case "approved":
        const approvedStreams = await getApprovedStreams(context.env.CACHE);
        return createSuccessResponse({ streams: approvedStreams });

      case "stream-wall":
        const streamWallStreams = await getStreamWallStreams(context.env.CACHE);
        return createSuccessResponse({ streams: streamWallStreams });

      default:
        return createErrorResponse("Invalid type parameter", null, 400);
    }
  } catch (error) {
    console.error("Error getting admin streams:", error);
    return createErrorResponse(
      "Failed to get streams",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// POST /api/admin/streams - Process admin stream actions
export async function onRequestPost(context: { request: Request; env: Env }) {
  const authResult = await requirePermission("stream.manage")(context.request, context.env);
  if (!authResult.success) { return authResult.response; }

  try {
    const body = await context.request.json();
    const url = new URL(context.request.url);
    const action = url.searchParams.get("action");

    switch (action) {
      case "review":
        const reviewData = body as ReviewAction;

        if (!reviewData.submissionId || !reviewData.action) {
          return createErrorResponse(
            "Submission ID and action are required",
            null,
            400
          );
        }

        if (reviewData.action === "approve") {
          const stream = await approveSubmission(
            context.env.CACHE,
            reviewData.submissionId
          );
          if (!stream) {
            return createErrorResponse("Submission not found", null, 404);
          }

          // Log analytics event
          try {
            await context.env["UNTELEVISED-LIVE"]?.writeDataPoint({
              blobs: ["stream_approved", reviewData.submissionId],
              doubles: [Date.now()],
              indexes: ["admin", "streams"],
            });
          } catch (analyticsError) {
            console.warn("Failed to log analytics:", analyticsError);
          }

          return createSuccessResponse(
            { stream },
            "Stream approved successfully"
          );
        } else {
          if (!reviewData.rejectionReason) {
            return createErrorResponse(
              "Rejection reason is required",
              null,
              400
            );
          }

          const success = await rejectSubmission(
            context.env.CACHE,
            reviewData.submissionId,
            reviewData.rejectionReason
          );
          if (!success) {
            return createErrorResponse("Submission not found", null, 404);
          }

          // Log analytics event
          try {
            await context.env["UNTELEVISED-LIVE"]?.writeDataPoint({
              blobs: ["stream_rejected", reviewData.submissionId],
              doubles: [Date.now()],
              indexes: ["admin", "streams"],
            });
          } catch (analyticsError) {
            console.warn("Failed to log analytics:", analyticsError);
          }

          return createSuccessResponse({}, "Stream rejected successfully");
        }

      case "stream-wall":
        const wallData = body as StreamWallAction;

        if (!wallData.streamId || !wallData.action) {
          return createErrorResponse(
            "Stream ID and action are required",
            null,
            400
          );
        }

        if (wallData.action === "add") {
          const stream = await addToStreamWall(
            context.env.CACHE,
            wallData.streamId
          );
          if (!stream) {
            return createErrorResponse("Stream not found", null, 404);
          }
          return createSuccessResponse(
            { stream },
            "Stream added to wall successfully"
          );
        } else {
          const stream = await removeFromStreamWall(
            context.env.CACHE,
            wallData.streamId
          );
          if (!stream) {
            return createErrorResponse("Stream not found", null, 404);
          }
          return createSuccessResponse(
            { stream },
            "Stream removed from wall successfully"
          );
        }

      default:
        return createErrorResponse("Invalid action parameter", null, 400);
    }
  } catch (error) {
    console.error("Error processing admin stream action:", error);
    return createErrorResponse(
      "Failed to process action",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
