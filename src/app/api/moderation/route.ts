import { NextRequest, NextResponse } from "next/server";
import { StreamManager } from "@/lib/stream-utils";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { ModerationActionSchema } from "@/lib/validation/schemas";

// GET /api/moderation - Get moderation dashboard data
export async function GET(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    const streamManager = StreamManager.getInstance();
    const streams = streamManager.getAllStreams();

    // Get moderation statistics
    const stats = {
      totalStreams: streams.length,
      liveStreams: streams.filter((s) => s.status === "live").length,
      offlineStreams: streams.filter((s) => s.status === "offline").length,
      errorStreams: streams.filter((s) => s.status === "error").length,
      totalViewers: streams.reduce((sum, s) => sum + (s.viewerCount || 0), 0),
      streamsByType: streams.reduce(
        (acc, s) => {
          acc[s.type] = (acc[s.type] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      ),
    };

    // Get recent activity (mock data for now)
    const recentActivity = [
      {
        id: "1",
        type: "stream_created",
        message: "New stream added",
        timestamp: new Date(Date.now() - 300000), // 5 minutes ago
        user: "streamer1",
      },
      {
        id: "2",
        type: "stream_updated",
        message: "Stream status changed to live",
        timestamp: new Date(Date.now() - 600000), // 10 minutes ago
        user: "moderator",
      },
    ];

    return NextResponse.json({
      success: true,
      data: {
        stats,
        recentActivity,
        streams: streams.map((stream) => ({
          ...stream,
          // Add moderation-specific fields
          moderationFlags: [],
          lastModerated: null,
        })),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Error fetching moderation data:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch moderation data",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

// POST /api/moderation - Perform moderation actions
export async function POST(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    // Validate request body
    const validation = await validateRequestBody(
      request,
      ModerationActionSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const { action, target, reason, duration } = validation.data;

    if (!action || !target) {
      return NextResponse.json(
        {
          success: false,
          error: "Action and target are required",
          timestamp: new Date(),
        },
        { status: 400 }
      );
    }

    const streamManager = StreamManager.getInstance();
    let result: any = {};

    switch (action) {
      case "disable_stream":
        const stream = streamManager.getStream(target);
        if (stream) {
          await streamManager.updateStreamStatus(target, "offline");
          result = { streamId: target, status: "disabled" };
        } else {
          return NextResponse.json(
            {
              success: false,
              error: "Stream not found",
              timestamp: new Date(),
            },
            { status: 404 }
          );
        }
        break;

      case "enable_stream":
        const enableStream = streamManager.getStream(target);
        if (enableStream) {
          await streamManager.updateStreamStatus(target, "live");
          result = { streamId: target, status: "enabled" };
        } else {
          return NextResponse.json(
            {
              success: false,
              error: "Stream not found",
              timestamp: new Date(),
            },
            { status: 404 }
          );
        }
        break;

      case "remove_stream":
        const removeStream = streamManager.getStream(target);
        if (removeStream) {
          streamManager.removeStream(target);
          result = { streamId: target, status: "removed" };
        } else {
          return NextResponse.json(
            {
              success: false,
              error: "Stream not found",
              timestamp: new Date(),
            },
            { status: 404 }
          );
        }
        break;

      case "flag_stream":
        // Add moderation flag to stream
        result = { streamId: target, status: "flagged", reason };
        break;

      case "clear_flags":
        // Clear moderation flags from stream
        result = { streamId: target, status: "flags_cleared" };
        break;

      default:
        return NextResponse.json(
          {
            success: false,
            error: "Unknown moderation action",
            timestamp: new Date(),
          },
          { status: 400 }
        );
    }

    // Log the moderation action
    console.log(`Moderation action by anonymous user:`, {
      action,
      target,
      reason,
      duration,
    });

    return NextResponse.json({
      success: true,
      data: {
        action,
        target,
        reason,
        duration,
        result,
        moderator: "anonymous",
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Error performing moderation action:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Moderation action failed",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}
