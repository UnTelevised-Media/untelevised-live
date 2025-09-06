import { NextRequest, NextResponse } from "next/server";
import { createAnalytics } from "@/lib/analytics/cloudflare-analytics";

/**
 * Analytics API Endpoint
 *
 * Provides analytics data collection and retrieval for the platform
 * GET /api/analytics - Get analytics summary
 * POST /api/analytics - Track custom events
 */

// Mock environment for development
const mockEnv = {
  ANALYTICS: {
    writeDataPoint: async (...dataPoints: unknown[]) => {
      console.log("Analytics data points:", dataPoints);
    },
  },
};

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const timeRange = (url.searchParams.get("timeRange") ?? "24h") as
    | "1h"
    | "24h"
    | "7d"
    | "30d";
  const service = url.searchParams.get("service");

  try {
    const analytics = createAnalytics(mockEnv);

    if (service) {
      // Get analytics for specific service
      switch (service) {
        case "streams":
          return NextResponse.json({
            success: true,
            data: {
              total: Math.floor(Math.random() * 200) + 50,
              active: Math.floor(Math.random() * 20) + 5,
              errors: Math.floor(Math.random() * 10),
              avgQuality: "1080p",
              totalWatchTime: Math.floor(Math.random() * 10000) + 1000,
            },
            timeRange,
            timestamp: new Date(),
          });

        case "chat":
          return NextResponse.json({
            success: true,
            data: {
              messages: Math.floor(Math.random() * 5000) + 1000,
              activeUsers: Math.floor(Math.random() * 200) + 50,
              rooms: Math.floor(Math.random() * 10) + 3,
              avgMessageLength: Math.floor(Math.random() * 30) + 20,
              commandsExecuted: Math.floor(Math.random() * 100) + 10,
            },
            timeRange,
            timestamp: new Date(),
          });

        case "users":
          return NextResponse.json({
            success: true,
            data: {
              total: Math.floor(Math.random() * 500) + 100,
              guests: Math.floor(Math.random() * 300) + 60,
              registered: Math.floor(Math.random() * 200) + 40,
              newRegistrations: Math.floor(Math.random() * 20) + 5,
              guestUpgrades: Math.floor(Math.random() * 10) + 2,
            },
            timeRange,
            timestamp: new Date(),
          });

        case "performance":
          return NextResponse.json({
            success: true,
            data: {
              avgResponseTime: Math.floor(Math.random() * 200) + 100,
              errorRate: Math.random() * 0.05,
              uptime: 99.9 - Math.random() * 0.5,
              requestsPerSecond: Math.floor(Math.random() * 100) + 20,
              cacheHitRate: 0.8 + Math.random() * 0.15,
            },
            timeRange,
            timestamp: new Date(),
          });

        default:
          return NextResponse.json(
            {
              success: false,
              error: "Invalid service specified",
              availableServices: ["streams", "chat", "users", "performance"],
              timestamp: new Date(),
            },
            { status: 400 }
          );
      }
    }

    // Get comprehensive analytics summary
    const summary = await analytics.getAnalyticsSummary(timeRange);

    // Enhance with realistic mock data
    const enhancedSummary = {
      ...summary,
      streams: {
        total: Math.floor(Math.random() * 200) + 50,
        active: Math.floor(Math.random() * 20) + 5,
        errors: Math.floor(Math.random() * 10),
      },
      chat: {
        messages: Math.floor(Math.random() * 5000) + 1000,
        activeUsers: Math.floor(Math.random() * 200) + 50,
        rooms: Math.floor(Math.random() * 10) + 3,
      },
      users: {
        total: Math.floor(Math.random() * 500) + 100,
        guests: Math.floor(Math.random() * 300) + 60,
        registered: Math.floor(Math.random() * 200) + 40,
      },
      performance: {
        avgResponseTime: Math.floor(Math.random() * 200) + 100,
        errorRate: Math.random() * 0.05,
      },
      trends: {
        viewerGrowth: (Math.random() - 0.5) * 0.4,
        chatActivity: (Math.random() - 0.5) * 0.6,
        streamHealth: (Math.random() - 0.5) * 0.2,
        userGrowth: (Math.random() - 0.5) * 0.3,
      },
      realTime: {
        concurrentViewers: Math.floor(Math.random() * 100) + 20,
        activeChatUsers: Math.floor(Math.random() * 50) + 10,
        liveStreams: Math.floor(Math.random() * 5) + 2,
        systemLoad: Math.random() * 0.8 + 0.1,
      },
    };

    return NextResponse.json({
      success: true,
      data: enhancedSummary,
      timeRange,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Analytics retrieval failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to retrieve analytics",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

interface AnalyticsRequestBody {
  events: Array<{
    type: string;
    data?: Record<string, unknown>;
  }>;
  userId?: string;
  sessionId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AnalyticsRequestBody;
    const { events = [], userId, sessionId } = body;

    if (!Array.isArray(events) || events.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Events array is required and must not be empty",
          timestamp: new Date(),
        },
        { status: 400 }
      );
    }

    const analytics = createAnalytics(mockEnv);

    // Track each event
    const trackingPromises = events.map(
      async (event: { type: string; data?: Record<string, unknown> }) => {
        const { type, data = {} } = event;

        switch (type) {
          case "stream":
            await analytics.trackStream({
              streamId: data.streamId as string,
              event: data.event as
                | "stream_start"
                | "stream_end"
                | "stream_error"
                | "quality_change"
                | "buffer_event",
              userId: userId ?? (data.userId as string),
              quality: data.quality as string,
              duration: data.duration as number,
              errorMessage: data.errorMessage as string,
              bufferDuration: data.bufferDuration as number,
            });
            break;

          case "chat":
            await analytics.trackChat({
              roomId: data.roomId as string,
              event: data.event as
                | "message_sent"
                | "user_joined"
                | "user_left"
                | "command_executed",
              userId: userId ?? (data.userId as string),
              messageLength: data.messageLength as number,
              commandType: data.commandType as string,
            });
            break;

          case "user":
            await analytics.trackUser({
              userId: userId ?? (data.userId as string),
              event: data.event as
                | "login"
                | "logout"
                | "guest_created"
                | "guest_upgraded"
                | "page_view",
              userType: data.userType as
                | "guest"
                | "registered"
                | "moderator"
                | "admin",
              page: data.page as string,
              referrer: data.referrer as string,
            });
            break;

          case "performance":
            await analytics.trackPerformance({
              event: data.event as
                | "api_request"
                | "page_load"
                | "error"
                | "websocket_connection",
              endpoint: data.endpoint as string,
              method: data.method as string,
              statusCode: data.statusCode as number,
              duration: data.duration as number,
              errorType: data.errorType as string,
              userAgent: data.userAgent as string,
            });
            break;

          case "custom":
            await analytics.trackCustom(
              data.event as string,
              (data.metadata as Record<string, string | number | boolean>) ??
                {},
              userId ?? (data.userId as string),
              sessionId ?? (data.sessionId as string)
            );
            break;

          default:
            console.warn(`Unknown analytics event type: ${type}`);
        }
      }
    );

    await Promise.all(trackingPromises);

    return NextResponse.json({
      success: true,
      data: {
        eventsTracked: events.length,
        userId,
        sessionId,
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Analytics tracking failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to track analytics events",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

interface ConfigRequestBody {
  config?: {
    batchSize?: number;
    batchTimeout?: number;
    enabledEvents?: string[];
    retentionDays?: number;
  };
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as ConfigRequestBody;
    const { config } = body;

    // In a real implementation, this would update analytics configuration
    // For now, return the configuration that would be set

    return NextResponse.json({
      success: true,
      data: {
        batchSize: config?.batchSize ?? 25,
        batchTimeout: config?.batchTimeout ?? 5000,
        enabledEvents: config?.enabledEvents ?? [
          "stream",
          "chat",
          "user",
          "performance",
        ],
        retentionDays: config?.retentionDays ?? 90,
        updated: new Date(),
      },
    });
  } catch (error) {
    console.error("Analytics configuration update failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Configuration update failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}
