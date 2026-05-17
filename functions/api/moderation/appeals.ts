/**
 * Cloudflare Pages Function for Moderation Appeals API
 * Handles GET /api/moderation/appeals, POST /api/moderation/appeals, PUT /api/moderation/appeals/:id
 */

import {
  createSuccessResponse,
  createErrorResponse,
} from "../../lib/response-helpers";
import { authenticate, requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface ModerationAppeal {
  id: string;
  userId: string;
  username: string;
  banId: string;
  reason: string;
  message: string;
  status: "pending" | "approved" | "denied";
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewerNotes?: string;
}

interface CreateAppealRequest {
  banId: string;
  reason: string;
  message: string;
}

interface ReviewAppealRequest {
  status: "approved" | "denied";
  reviewerNotes?: string;
}

// Helper functions
async function generateAppealId(): Promise<string> {
  return `appeal_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

async function getAllAppeals(cache: KVNamespace): Promise<ModerationAppeal[]> {
  const appealsData = await cache.get("moderation:appeals");
  return appealsData ? JSON.parse(appealsData) : [];
}

async function saveAppeals(
  cache: KVNamespace,
  appeals: ModerationAppeal[]
): Promise<void> {
  await cache.put("moderation:appeals", JSON.stringify(appeals));
}

async function getAppealById(
  cache: KVNamespace,
  appealId: string
): Promise<ModerationAppeal | null> {
  const appeals = await getAllAppeals(cache);
  return appeals.find((a) => a.id === appealId) ?? null;
}

async function getBanById(
  cache: KVNamespace,
  banId: string
): Promise<any | null> {
  // Get ban from moderation log
  const logData = await cache.get("moderation:log");
  if (!logData) return null;

  const log = JSON.parse(logData);
  const banAction = log.find(
    (action: any) => action.id === banId && action.type === "user.ban"
  );

  return banAction ?? null;
}

async function getUserById(
  cache: KVNamespace,
  userId: string
): Promise<any | null> {
  const userData = await cache.get(`user:${userId}`);
  return userData ? JSON.parse(userData) : null;
}

async function unbanUser(
  cache: KVNamespace,
  userId: string,
  reviewerId: string
): Promise<void> {
  // Create unban action
  const unbanAction = {
    id: `unban_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
    type: "user.unban",
    targetType: "user",
    targetId: userId,
    moderatorId: reviewerId,
    moderatorUsername: "system", // Will be updated with actual username
    reason: "Appeal approved",
    timestamp: new Date().toISOString(),
  };

  // Add to moderation log
  const logData = await cache.get("moderation:log");
  const log = logData ? JSON.parse(logData) : [];
  log.unshift(unbanAction);

  // Keep only last 1000 actions
  if (log.length > 1000) {
    log.splice(1000);
  }

  await cache.put("moderation:log", JSON.stringify(log));

  // Update user moderation profile
  const profileKey = `moderation:profile:${userId}`;
  const existingProfile = await cache.get(profileKey);
  if (existingProfile) {
    const profile = JSON.parse(existingProfile);
    // Mark all active bans as inactive
    profile.bans = profile.bans.map((ban: any) => ({
      ...ban,
      isActive: false,
    }));
    await cache.put(profileKey, JSON.stringify(profile));
  }
}

// GET /api/moderation/appeals - Get all appeals (admin/moderator only)
export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    const url = new URL(context.request.url);
    const userId = url.searchParams.get("userId");

    if (userId) {
      // User requesting their own appeals
      const authResult = await authenticate(context.request, context.env);
      if (!authResult.success) {
        return authResult.response;
      }

      if (authResult.auth.user.id !== userId) {
        return createErrorResponse("Unauthorized", null, 403);
      }

      const appeals = await getAllAppeals(context.env.CACHE);
      const userAppeals = appeals.filter((a) => a.userId === userId);

      return createSuccessResponse({
        appeals: userAppeals,
        count: userAppeals.length,
      });
    } else {
      // Admin/moderator requesting all appeals
      const authResult = await requirePermission("moderation.appeals.manage")(
        context.request,
        context.env
      );

      if (!authResult.success) {
        return authResult.response;
      }

      const appeals = await getAllAppeals(context.env.CACHE);
      const status = url.searchParams.get("status");

      const filteredAppeals = status
        ? appeals.filter((a) => a.status === status)
        : appeals;

      return createSuccessResponse({
        appeals: filteredAppeals,
        count: filteredAppeals.length,
        pendingCount: appeals.filter((a) => a.status === "pending").length,
      });
    }
  } catch (error) {
    console.error("Error fetching appeals:", error);
    return createErrorResponse("Failed to fetch appeals");
  }
}

// POST /api/moderation/appeals - Submit a new appeal
export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    // Authenticate user
    const authResult = await authenticate(context.request, context.env);
    if (!authResult.success) {
      return authResult.response;
    }

    const { user } = authResult.auth;
    const body = (await context.request.json()) as CreateAppealRequest;

    // Validate request
    if (!body.banId || !body.reason || !body.message) {
      return createErrorResponse(
        "Missing required fields: banId, reason, message",
        null,
        400
      );
    }

    // Verify the ban exists and belongs to this user
    const ban = await getBanById(context.env.CACHE, body.banId);
    if (!ban) {
      return createErrorResponse("Ban not found", null, 404);
    }

    if (ban.targetId !== user.id) {
      return createErrorResponse(
        "You can only appeal your own bans",
        null,
        403
      );
    }

    // Check if user already has a pending appeal for this ban
    const existingAppeals = await getAllAppeals(context.env.CACHE);
    const existingAppeal = existingAppeals.find(
      (a) => a.banId === body.banId && a.status === "pending"
    );

    if (existingAppeal) {
      return createErrorResponse(
        "You already have a pending appeal for this ban",
        { appealId: existingAppeal.id },
        409
      );
    }

    // Create new appeal
    const newAppeal: ModerationAppeal = {
      id: await generateAppealId(),
      userId: user.id,
      username: user.username,
      banId: body.banId,
      reason: body.reason,
      message: body.message.trim(),
      status: "pending",
      submittedAt: new Date().toISOString(),
    };

    // Save appeal
    existingAppeals.push(newAppeal);
    await saveAppeals(context.env.CACHE, existingAppeals);

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["moderation_appeal_submitted", user.id],
        doubles: [Date.now()],
        indexes: ["moderation", "appeals"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(newAppeal, "Appeal submitted successfully");
  } catch (error) {
    console.error("Error submitting appeal:", error);
    return createErrorResponse("Failed to submit appeal");
  }
}

// PUT /api/moderation/appeals/:id - Review an appeal (admin/moderator only)
export async function onRequestPut(context: {
  request: Request;
  env: Env;
  params: { id: string };
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("moderation.appeals.manage")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const { user } = authResult.auth;
    const appealId = context.params.id;
    const body = (await context.request.json()) as ReviewAppealRequest;

    // Validate request
    if (!body.status || !["approved", "denied"].includes(body.status)) {
      return createErrorResponse(
        "Invalid status. Must be 'approved' or 'denied'",
        null,
        400
      );
    }

    // Get existing appeals
    const appeals = await getAllAppeals(context.env.CACHE);
    const appealIndex = appeals.findIndex((a) => a.id === appealId);

    if (appealIndex === -1) {
      return createErrorResponse("Appeal not found", null, 404);
    }

    const appeal = appeals[appealIndex];
    if (!appeal) {
      return createErrorResponse("Appeal not found", {}, 404);
    }

    if (appeal.status !== "pending") {
      return createErrorResponse(
        "Appeal has already been reviewed",
        { currentStatus: appeal.status },
        409
      );
    }

    // Update appeal
    const updatedAppeal: ModerationAppeal = {
      id: appeal.id,
      userId: appeal.userId,
      username: appeal.username,
      banId: appeal.banId,
      reason: appeal.reason,
      message: appeal.message,
      status: body.status,
      submittedAt: appeal.submittedAt,

      reviewedAt: new Date().toISOString(),
      reviewedBy: user.id,
      reviewerNotes: body.reviewerNotes,
    };

    appeals[appealIndex] = updatedAppeal;
    await saveAppeals(context.env.CACHE, appeals);

    // If approved, unban the user
    if (body.status === "approved") {
      await unbanUser(context.env.CACHE, updatedAppeal.userId, user.id);
    }

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: [
          "moderation_appeal_reviewed",
          body.status,
          updatedAppeal.userId,
        ],
        doubles: [Date.now()],
        indexes: ["moderation", "appeals"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      updatedAppeal,
      `Appeal ${body.status} successfully`
    );
  } catch (error) {
    console.error("Error reviewing appeal:", error);
    return createErrorResponse("Failed to review appeal");
  }
}
