/**
 * Cloudflare Pages Function for Admin Streams API
 * Handles GET /api/admin/streams, POST /api/admin/streams
 */

import { requirePermission } from "../../lib/auth-middleware";

interface Env {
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

interface DbSubmission {
  id: string;
  url: string;
  title: string;
  type: string;
  submitted_by: string | null;
  submitted_at: string;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
}

interface DbStream {
  id: string;
  title: string;
  url: string;
  type: string;
  status: string;
  approved_at: string | null;
  is_on_wall: number;
  wall_position: number | null;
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

function rowToSubmission(row: DbSubmission): StreamSubmission {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    type: row.type as StreamSubmission["type"],
    submittedBy: row.submitted_by ?? "",
    submittedAt: row.submitted_at,
    status: row.status as StreamSubmission["status"],
    rejectionReason: row.rejection_reason ?? undefined,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
  };
}

function rowToApprovedStream(row: DbStream): ApprovedStream {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    type: row.type as ApprovedStream["type"],
    status: row.status as ApprovedStream["status"],
    approvedAt: row.approved_at!,
    isOnStreamWall: row.is_on_wall === 1,
    streamWallPosition: row.wall_position ?? undefined,
  };
}

async function getPendingSubmissions(db: D1Database): Promise<StreamSubmission[]> {
  const result = await db
    .prepare("SELECT * FROM stream_submissions WHERE status = 'pending' ORDER BY submitted_at DESC")
    .all<DbSubmission>();
  return (result.results ?? []).map(rowToSubmission);
}

async function getApprovedStreams(db: D1Database): Promise<ApprovedStream[]> {
  const result = await db
    .prepare("SELECT * FROM streams WHERE approved_at IS NOT NULL ORDER BY approved_at DESC")
    .all<DbStream>();
  return (result.results ?? []).map(rowToApprovedStream);
}

async function getStreamWallStreams(db: D1Database): Promise<ApprovedStream[]> {
  const result = await db
    .prepare("SELECT * FROM streams WHERE is_on_wall = 1 ORDER BY wall_position ASC")
    .all<DbStream>();
  return (result.results ?? []).map(rowToApprovedStream);
}

async function approveSubmission(
  db: D1Database,
  submissionId: string,
  reviewedBy: string
): Promise<ApprovedStream | null> {
  const submission = await db
    .prepare("SELECT * FROM stream_submissions WHERE id = ? AND status = 'pending'")
    .bind(submissionId)
    .first<DbSubmission>();

  if (!submission) {
    return null;
  }

  const now = new Date().toISOString();
  const streamId = submission.id;

  await db.batch([
    db.prepare(`
      UPDATE stream_submissions
      SET status = 'approved', reviewed_by = ?, reviewed_at = ?
      WHERE id = ?
    `).bind(reviewedBy, now, submissionId),

    db.prepare(`
      INSERT INTO streams (id, title, url, type, status, submitted_by, approved_at, is_on_wall, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'offline', ?, ?, 0, ?, ?)
    `).bind(streamId, submission.title, submission.url, submission.type, submission.submitted_by, now, now, now),
  ]);

  return {
    id: streamId,
    title: submission.title,
    url: submission.url,
    type: submission.type as ApprovedStream["type"],
    status: "offline",
    approvedAt: now,
    isOnStreamWall: false,
  };
}

async function rejectSubmission(
  db: D1Database,
  submissionId: string,
  reason: string,
  reviewedBy: string
): Promise<boolean> {
  const result = await db
    .prepare(`
      UPDATE stream_submissions
      SET status = 'rejected', rejection_reason = ?, reviewed_by = ?, reviewed_at = ?
      WHERE id = ? AND status = 'pending'
    `)
    .bind(reason, reviewedBy, new Date().toISOString(), submissionId)
    .run();

  return (result.meta.changes ?? 0) > 0;
}

async function addToStreamWall(
  db: D1Database,
  streamId: string
): Promise<ApprovedStream | null> {
  const stream = await db
    .prepare("SELECT * FROM streams WHERE id = ? AND approved_at IS NOT NULL")
    .bind(streamId)
    .first<DbStream>();

  if (!stream) {
    return null;
  }

  // Find next available position
  const maxRow = await db
    .prepare("SELECT MAX(wall_position) as max_pos FROM streams WHERE is_on_wall = 1")
    .first<{ max_pos: number | null }>();

  const nextPosition = (maxRow?.max_pos ?? 0) + 1;

  await db
    .prepare("UPDATE streams SET is_on_wall = 1, wall_position = ?, updated_at = ? WHERE id = ?")
    .bind(nextPosition, new Date().toISOString(), streamId)
    .run();

  return {
    id: stream.id,
    title: stream.title,
    url: stream.url,
    type: stream.type as ApprovedStream["type"],
    status: stream.status as ApprovedStream["status"],
    approvedAt: stream.approved_at!,
    isOnStreamWall: true,
    streamWallPosition: nextPosition,
  };
}

async function removeFromStreamWall(
  db: D1Database,
  streamId: string
): Promise<ApprovedStream | null> {
  const stream = await db
    .prepare("SELECT * FROM streams WHERE id = ? AND approved_at IS NOT NULL")
    .bind(streamId)
    .first<DbStream>();

  if (!stream) {
    return null;
  }

  await db
    .prepare("UPDATE streams SET is_on_wall = 0, wall_position = NULL, updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), streamId)
    .run();

  return {
    id: stream.id,
    title: stream.title,
    url: stream.url,
    type: stream.type as ApprovedStream["type"],
    status: stream.status as ApprovedStream["status"],
    approvedAt: stream.approved_at!,
    isOnStreamWall: false,
  };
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
        const pendingSubmissions = await getPendingSubmissions(context.env.DB);
        return createSuccessResponse({ submissions: pendingSubmissions });

      case "approved":
        const approvedStreams = await getApprovedStreams(context.env.DB);
        return createSuccessResponse({ streams: approvedStreams });

      case "stream-wall":
        const streamWallStreams = await getStreamWallStreams(context.env.DB);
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

  const reviewerId = authResult.auth.user.id;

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
            context.env.DB,
            reviewData.submissionId,
            reviewerId
          );
          if (!stream) {
            return createErrorResponse("Submission not found", null, 404);
          }

          try {
            await context.env["UNTELEVISED-LIVE"]?.writeDataPoint({
              blobs: ["stream_approved", reviewData.submissionId],
              doubles: [Date.now()],
              indexes: ["admin", "streams"],
            });
          } catch (analyticsError) {
            console.warn("Failed to log analytics:", analyticsError);
          }

          return createSuccessResponse({ stream }, "Stream approved successfully");
        } else {
          if (!reviewData.rejectionReason) {
            return createErrorResponse(
              "Rejection reason is required",
              null,
              400
            );
          }

          const success = await rejectSubmission(
            context.env.DB,
            reviewData.submissionId,
            reviewData.rejectionReason,
            reviewerId
          );
          if (!success) {
            return createErrorResponse("Submission not found", null, 404);
          }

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
          const stream = await addToStreamWall(context.env.DB, wallData.streamId);
          if (!stream) {
            return createErrorResponse("Stream not found", null, 404);
          }
          return createSuccessResponse({ stream }, "Stream added to wall successfully");
        } else {
          const stream = await removeFromStreamWall(context.env.DB, wallData.streamId);
          if (!stream) {
            return createErrorResponse("Stream not found", null, 404);
          }
          return createSuccessResponse({ stream }, "Stream removed from wall successfully");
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
