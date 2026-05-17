/**
 * Cloudflare Pages Function for Moderation API
 * Handles GET /api/moderation, POST /api/moderation
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface ModerationAction {
  action:
    | "disable_stream"
    | "enable_stream"
    | "remove_stream"
    | "flag_stream"
    | "clear_flags";
  target: string;
  reason?: string;
  duration?: number;
}

interface ModerationStats {
  totalStreams: number;
  liveStreams: number;
  offlineStreams: number;
  errorStreams: number;
  totalViewers: number;
  streamsByType: Record<string, number>;
  // Chat moderation stats
  totalModerationActions: number;
  actionsToday: number;
  activeTimeouts: number;
  activeBans: number;
  pendingAppeals: number;
  actionsByType: Record<string, number>;
  topModerators: Array<{
    userId: string;
    username: string;
    actionCount: number;
  }>;
}

interface ActivityLog {
  id: string;
  type: string;
  message: string;
  timestamp: string;
  user: string;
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

async function getModerationStats(
  cache: KVNamespace
): Promise<ModerationStats> {
  // Get streams data
  const streamsData = await cache.get("streams:all");
  const streams = streamsData ? JSON.parse(streamsData) : [];

  // Get moderation log data
  const logData = await cache.get("moderation:log");
  const moderationLog = logData ? JSON.parse(logData) : [];

  // Calculate chat moderation stats
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayActions = moderationLog.filter(
    (action: any) => new Date(action.timestamp) >= today
  );

  const actionsByType = moderationLog.reduce(
    (acc: Record<string, number>, action: any) => {
      acc[action.type] = (acc[action.type] ?? 0) + 1;
      return acc;
    },
    {}
  );

  // Get active timeouts and bans
  const now = new Date();
  const activeTimeouts = moderationLog.filter(
    (action: any) =>
      action.type === "user.timeout" &&
      action.expiresAt &&
      new Date(action.expiresAt) > now
  ).length;

  const activeBans = moderationLog.filter(
    (action: any) =>
      action.type === "user.ban" &&
      (!action.expiresAt || new Date(action.expiresAt) > now)
  ).length;

  // Get pending appeals
  const appealsData = await cache.get("moderation:appeals");
  const appeals = appealsData ? JSON.parse(appealsData) : [];
  const pendingAppeals = appeals.filter(
    (appeal: any) => appeal.status === "pending"
  ).length;

  // Calculate top moderators
  const moderatorActions = moderationLog.reduce(
    (acc: Record<string, any>, action: any) => {
      const modId = action.moderatorId;
      if (!acc[modId]) {
        acc[modId] = {
          userId: modId,
          username: action.moderatorUsername ?? "Unknown",
          actionCount: 0,
        };
      }
      acc[modId].actionCount += 1;
      return acc;
    },
    {}
  );

  const topModerators = Object.values(moderatorActions)
    .sort((a: any, b: any) => b.actionCount - a.actionCount)
    .slice(0, 5) as Array<{
    userId: string;
    username: string;
    actionCount: number;
  }>;

  return {
    totalStreams: streams.length,
    liveStreams: streams.filter((s: any) => s.status === "live").length,
    offlineStreams: streams.filter((s: any) => s.status === "offline").length,
    errorStreams: streams.filter((s: any) => s.status === "error").length,
    totalViewers: streams.reduce(
      (sum: number, s: any) => sum + (s.viewerCount ?? 0),
      0
    ),
    streamsByType: streams.reduce((acc: Record<string, number>, s: any) => {
      acc[s.type] = (acc[s.type] ?? 0) + 1;
      return acc;
    }, {}),
    totalModerationActions: moderationLog.length,
    actionsToday: todayActions.length,
    activeTimeouts,
    activeBans,
    pendingAppeals,
    actionsByType,
    topModerators,
  };
}

async function getRecentActivity(cache: KVNamespace): Promise<ActivityLog[]> {
  const activityData = await cache.get("moderation:activity");
  if (!activityData) {
    // Return mock data if no activity exists
    return [
      {
        id: "1",
        type: "stream_created",
        message: "New stream added",
        timestamp: new Date(Date.now() - 300000).toISOString(), // 5 minutes ago
        user: "system",
      },
      {
        id: "2",
        type: "moderation_enabled",
        message: "Moderation system initialized",
        timestamp: new Date(Date.now() - 600000).toISOString(), // 10 minutes ago
        user: "system",
      },
    ];
  }
  return JSON.parse(activityData);
}

async function logActivity(
  cache: KVNamespace,
  activity: Omit<ActivityLog, "id">
): Promise<void> {
  const activities = await getRecentActivity(cache);
  const newActivity: ActivityLog = {
    id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...activity,
  };

  // Keep only last 50 activities
  activities.unshift(newActivity);
  const trimmedActivities = activities.slice(0, 50);

  await cache.put("moderation:activity", JSON.stringify(trimmedActivities));
}

async function getStreamById(
  cache: KVNamespace,
  streamId: string
): Promise<any | null> {
  const streamsData = await cache.get("streams:all");
  if (!streamsData) {
    return null;
  }

  const streams = JSON.parse(streamsData);
  return streams.find((s: any) => s.id === streamId) || null;
}

async function updateStreamStatus(
  cache: KVNamespace,
  streamId: string,
  status: string
): Promise<void> {
  const streamsData = await cache.get("streams:all");
  if (!streamsData) {
    return;
  }

  const streams = JSON.parse(streamsData);
  const streamIndex = streams.findIndex((s: any) => s.id === streamId);

  if (streamIndex !== -1) {
    streams[streamIndex].status = status;
    streams[streamIndex].updatedAt = new Date().toISOString();
    await cache.put("streams:all", JSON.stringify(streams));
  }
}

async function removeStream(
  cache: KVNamespace,
  streamId: string
): Promise<void> {
  const streamsData = await cache.get("streams:all");
  if (!streamsData) {
    return;
  }

  const streams = JSON.parse(streamsData);
  const filteredStreams = streams.filter((s: any) => s.id !== streamId);
  await cache.put("streams:all", JSON.stringify(filteredStreams));
}

// GET /api/moderation - Get moderation dashboard data
export async function onRequestGet(context: { env: Env }) {
  try {
    const stats = await getModerationStats(context.env.CACHE);
    const recentActivity = await getRecentActivity(context.env.CACHE);

    // Get all streams with moderation data
    const streamsData = await context.env.CACHE.get("streams:all");
    const streams = streamsData ? JSON.parse(streamsData) : [];

    const enhancedStreams = streams.map((stream: any) => ({
      ...stream,
      moderationFlags: stream.moderationFlags || [],
      lastModerated: stream.lastModerated || null,
    }));

    return createSuccessResponse({
      stats,
      recentActivity,
      streams: enhancedStreams,
    });
  } catch (error) {
    console.error("Error fetching moderation data:", error);
    return createErrorResponse("Failed to fetch moderation data");
  }
}

// POST /api/moderation - Perform moderation actions
export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const body = (await context.request.json()) as ModerationAction;

    if (!body.action || !body.target) {
      return createErrorResponse("Action and target are required", null, 400);
    }

    let result: Record<string, unknown> = {};
    let activityMessage = "";

    switch (body.action) {
      case "disable_stream":
        const stream = await getStreamById(context.env.CACHE, body.target);
        if (stream) {
          await updateStreamStatus(context.env.CACHE, body.target, "offline");
          result = { streamId: body.target, status: "disabled" };
          activityMessage = `Stream ${body.target} disabled`;
        } else {
          return createErrorResponse("Stream not found", null, 404);
        }
        break;

      case "enable_stream":
        const enableStream = await getStreamById(
          context.env.CACHE,
          body.target
        );
        if (enableStream) {
          await updateStreamStatus(context.env.CACHE, body.target, "live");
          result = { streamId: body.target, status: "enabled" };
          activityMessage = `Stream ${body.target} enabled`;
        } else {
          return createErrorResponse("Stream not found", null, 404);
        }
        break;

      case "remove_stream":
        const removeStreamData = await getStreamById(
          context.env.CACHE,
          body.target
        );
        if (removeStreamData) {
          await removeStream(context.env.CACHE, body.target);
          result = { streamId: body.target, status: "removed" };
          activityMessage = `Stream ${body.target} removed`;
        } else {
          return createErrorResponse("Stream not found", null, 404);
        }
        break;

      case "flag_stream":
        result = {
          streamId: body.target,
          status: "flagged",
          reason: body.reason,
        };
        activityMessage = `Stream ${body.target} flagged: ${body.reason}`;
        break;

      case "clear_flags":
        result = { streamId: body.target, status: "flags_cleared" };
        activityMessage = `Flags cleared for stream ${body.target}`;
        break;

      default:
        return createErrorResponse("Unknown moderation action", null, 400);
    }

    // Log the activity
    await logActivity(context.env.CACHE, {
      type: "moderation_action",
      message: activityMessage,
      timestamp: new Date().toISOString(),
      user: "moderator",
    });

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["moderation_action", body.action, body.target],
        doubles: [Date.now()],
        indexes: ["moderation"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      {
        action: body.action,
        target: body.target,
        reason: body.reason,
        duration: body.duration,
        result,
        moderator: "moderator",
      },
      `Moderation action completed: ${body.action}`
    );
  } catch (error) {
    console.error("Error performing moderation action:", error);
    return createErrorResponse(
      "Moderation action failed",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
