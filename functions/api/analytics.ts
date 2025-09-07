/**
 * Cloudflare Pages Function for Analytics API
 * Handles GET /api/analytics, POST /api/analytics
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  timestamp?: number;
  userId?: string;
  sessionId?: string;
}

// Helper function to create JSON responses
function createResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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

// Generate mock analytics data for demonstration
function generateMockAnalytics(service: string, timeRange: string) {
  const baseMultiplier =
    timeRange === "1h"
      ? 1
      : timeRange === "24h"
        ? 24
        : timeRange === "7d"
          ? 168
          : 720;

  switch (service) {
    case "streams":
      return {
        total: Math.floor(Math.random() * 200 * baseMultiplier) + 50,
        active: Math.floor(Math.random() * 20) + 5,
        errors: Math.floor(Math.random() * 10),
        avgQuality: "1080p",
        totalWatchTime:
          Math.floor(Math.random() * 10000 * baseMultiplier) + 1000,
        topStreams: [
          { id: "stream_1", title: "Main Stream", viewers: 150 },
          { id: "stream_2", title: "Secondary Stream", viewers: 89 },
          { id: "stream_3", title: "Backup Stream", viewers: 45 },
        ],
      };

    case "chat":
      return {
        totalMessages: Math.floor(Math.random() * 5000 * baseMultiplier) + 100,
        activeUsers: Math.floor(Math.random() * 100) + 10,
        messagesPerMinute: Math.floor(Math.random() * 50) + 5,
        moderationActions: Math.floor(Math.random() * 20),
        topUsers: [
          { username: "user123", messages: 45 },
          { username: "streamer_fan", messages: 32 },
          { username: "chat_master", messages: 28 },
        ],
      };

    case "viewers":
      return {
        concurrent: Math.floor(Math.random() * 500) + 50,
        peak: Math.floor(Math.random() * 1000) + 200,
        total: Math.floor(Math.random() * 10000 * baseMultiplier) + 500,
        averageWatchTime: Math.floor(Math.random() * 1800) + 300, // 5-35 minutes
        bounceRate: Math.random() * 0.3 + 0.1, // 10-40%
        topCountries: [
          { country: "US", viewers: 45 },
          { country: "UK", viewers: 23 },
          { country: "CA", viewers: 18 },
        ],
      };

    case "performance":
      return {
        avgLoadTime: Math.random() * 2 + 1, // 1-3 seconds
        errorRate: Math.random() * 0.05, // 0-5%
        uptime: 99.5 + Math.random() * 0.5, // 99.5-100%
        bandwidth: Math.floor(Math.random() * 1000) + 500, // 500-1500 Mbps
        latency: Math.floor(Math.random() * 100) + 50, // 50-150ms
      };

    default:
      return {
        message: "Service not found",
        availableServices: ["streams", "chat", "viewers", "performance"],
      };
  }
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const url = new URL(request.url);
  const timeRange = (url.searchParams.get("timeRange") ?? "24h") as
    | "1h"
    | "24h"
    | "7d"
    | "30d";
  const service = url.searchParams.get("service");

  try {
    if (service) {
      // Get analytics for specific service
      const data = generateMockAnalytics(service, timeRange);

      return createSuccessResponse({
        data,
        service,
        timeRange,
      });
    }

    // Get overall analytics summary
    const summary = {
      overview: {
        totalStreams: Math.floor(Math.random() * 50) + 10,
        activeStreams: Math.floor(Math.random() * 20) + 5,
        totalViewers: Math.floor(Math.random() * 1000) + 100,
        totalChatMessages: Math.floor(Math.random() * 10000) + 1000,
      },
      streams: generateMockAnalytics("streams", timeRange),
      chat: generateMockAnalytics("chat", timeRange),
      viewers: generateMockAnalytics("viewers", timeRange),
      performance: generateMockAnalytics("performance", timeRange),
    };

    return createSuccessResponse({
      data: summary,
      timeRange,
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return createErrorResponse("Failed to fetch analytics data");
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const events = (await request.json()) as AnalyticsEvent | AnalyticsEvent[];
    const eventArray = Array.isArray(events) ? events : [events];

    // Validate events
    for (const event of eventArray) {
      if (!event.event || typeof event.event !== "string") {
        return createErrorResponse(
          "Invalid event: missing or invalid event name",
          null,
          400
        );
      }
    }

    // Process each event
    const results = [];
    for (const event of eventArray) {
      try {
        // Prepare data for Analytics Engine
        const dataPoint = {
          blobs: [
            event.event,
            event.userId ?? "anonymous",
            event.sessionId ?? "unknown",
            JSON.stringify(event.properties ?? {}),
          ],
          doubles: [
            event.timestamp ?? Date.now(),
            1, // Event count
          ],
          indexes: ["events", event.event],
        };

        // Write to Analytics Engine
        await env["UNTELEVISED-LIVE"].writeDataPoint(dataPoint);

        results.push({
          event: event.event,
          status: "recorded",
          timestamp: event.timestamp ?? Date.now(),
        });
      } catch (eventError) {
        console.error(`Failed to record event ${event.event}:`, eventError);
        results.push({
          event: event.event,
          status: "failed",
          error:
            eventError instanceof Error ? eventError.message : "Unknown error",
        });
      }
    }

    return createSuccessResponse({
      data: {
        recorded: results.filter((r) => r.status === "recorded").length,
        failed: results.filter((r) => r.status === "failed").length,
        results,
      },
      message: `Processed ${eventArray.length} event(s)`,
    });
  } catch (error) {
    console.error("Error recording analytics events:", error);

    if (error instanceof SyntaxError) {
      return createErrorResponse("Invalid JSON in request body", null, 400);
    }

    return createErrorResponse("Failed to record analytics events");
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
