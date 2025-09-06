import { AnalyticsEngineDataset } from "@cloudflare/workers-types";

/**
 * Cloudflare Analytics Engine Integration
 *
 * Provides real-time analytics collection for UnTelevised Live platform
 * including stream metrics, user behavior, chat activity, and performance data.
 */

export interface AnalyticsEvent {
  timestamp: number;
  event: string;
  userId?: string;
  sessionId?: string;
  streamId?: string;
  roomId?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface StreamAnalytics {
  streamId: string;
  event:
    | "stream_start"
    | "stream_end"
    | "stream_error"
    | "quality_change"
    | "buffer_event";
  userId?: string;
  quality?: string;
  duration?: number;
  errorMessage?: string;
  bufferDuration?: number;
}

export interface ChatAnalytics {
  roomId: string;
  event: "message_sent" | "user_joined" | "user_left" | "command_executed";
  userId?: string;
  messageLength?: number;
  commandType?: string;
}

export interface UserAnalytics {
  userId: string;
  event: "login" | "logout" | "guest_created" | "guest_upgraded" | "page_view";
  userType?: "guest" | "registered" | "moderator" | "admin";
  page?: string;
  referrer?: string;
}

export interface PerformanceAnalytics {
  event: "api_request" | "page_load" | "error" | "websocket_connection";
  endpoint?: string;
  method?: string;
  statusCode?: number;
  duration?: number;
  errorType?: string;
  userAgent?: string;
}

export class CloudflareAnalytics {
  private analytics: AnalyticsEngineDataset;
  private batchSize: number = 25;
  private batchTimeout: number = 5000; // 5 seconds
  private eventQueue: AnalyticsEvent[] = [];
  private batchTimer: NodeJS.Timeout | null = null;

  constructor(analytics: AnalyticsEngineDataset) {
    this.analytics = analytics;
  }

  /**
   * Track stream-related events
   */
  async trackStream(data: StreamAnalytics): Promise<void> {
    const event: AnalyticsEvent = {
      timestamp: Date.now(),
      event: `stream.${data.event}`,
      userId: data.userId,
      streamId: data.streamId,
      metadata: {
        quality: data.quality ?? "",
        duration: data.duration ?? 0,
        errorMessage: data.errorMessage ?? "",
        bufferDuration: data.bufferDuration ?? 0,
      },
    };

    await this.queueEvent(event);
  }

  /**
   * Track chat-related events
   */
  async trackChat(data: ChatAnalytics): Promise<void> {
    const event: AnalyticsEvent = {
      timestamp: Date.now(),
      event: `chat.${data.event}`,
      userId: data.userId,
      roomId: data.roomId,
      metadata: {
        messageLength: data.messageLength ?? 0,
        commandType: data.commandType ?? "",
      },
    };

    await this.queueEvent(event);
  }

  /**
   * Track user-related events
   */
  async trackUser(data: UserAnalytics): Promise<void> {
    const event: AnalyticsEvent = {
      timestamp: Date.now(),
      event: `user.${data.event}`,
      userId: data.userId,
      metadata: {
        userType: data.userType ?? "guest",
        page: data.page ?? "",
        referrer: data.referrer ?? "",
      },
    };

    await this.queueEvent(event);
  }

  /**
   * Track performance-related events
   */
  async trackPerformance(data: PerformanceAnalytics): Promise<void> {
    const event: AnalyticsEvent = {
      timestamp: Date.now(),
      event: `performance.${data.event}`,
      metadata: {
        endpoint: data.endpoint ?? "",
        method: data.method ?? "",
        statusCode: data.statusCode ?? 0,
        duration: data.duration ?? 0,
        errorType: data.errorType ?? "",
        userAgent: data.userAgent ?? "",
      },
    };

    await this.queueEvent(event);
  }

  /**
   * Track custom events
   */
  async trackCustom(
    event: string,
    metadata: Record<string, string | number | boolean> = {},
    userId?: string,
    sessionId?: string
  ): Promise<void> {
    const analyticsEvent: AnalyticsEvent = {
      timestamp: Date.now(),
      event,
      userId,
      sessionId,
      metadata,
    };

    await this.queueEvent(analyticsEvent);
  }

  /**
   * Queue event for batch processing
   */
  private async queueEvent(event: AnalyticsEvent): Promise<void> {
    this.eventQueue.push(event);

    // Send immediately if batch is full
    if (this.eventQueue.length >= this.batchSize) {
      await this.flushEvents();
      return;
    }

    // Set timer for batch timeout if not already set
    this.batchTimer ??= setTimeout(() => {
      this.flushEvents();
    }, this.batchTimeout);
  }

  /**
   * Flush queued events to Analytics Engine
   */
  private async flushEvents(): Promise<void> {
    if (this.eventQueue.length === 0) {
      return;
    }

    const eventsToSend = [...this.eventQueue];
    this.eventQueue = [];

    // Clear timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    try {
      // Convert events to Analytics Engine format
      const dataPoints = eventsToSend.map((event) => ({
        blobs: [
          event.event,
          event.userId ?? "",
          event.sessionId ?? "",
          event.streamId ?? "",
          event.roomId ?? "",
        ],
        doubles: [event.timestamp],
        indexes: [event.event],
      }));

      // Send to Analytics Engine
      await this.analytics.writeDataPoint(...dataPoints);
    } catch (error) {
      console.error("Failed to send analytics events:", error);

      // Re-queue events on failure (with limit to prevent infinite growth)
      if (this.eventQueue.length < this.batchSize * 2) {
        this.eventQueue.unshift(...eventsToSend);
      }
    }
  }

  /**
   * Force flush all queued events
   */
  async flush(): Promise<void> {
    await this.flushEvents();
  }

  /**
   * Get analytics summary for dashboard
   */
  async getAnalyticsSummary(
    _timeRange: "1h" | "24h" | "7d" | "30d" = "24h"
  ): Promise<{
    streams: { total: number; active: number; errors: number };
    chat: { messages: number; activeUsers: number; rooms: number };
    users: { total: number; guests: number; registered: number };
    performance: { avgResponseTime: number; errorRate: number };
  }> {
    // Note: This would typically query the Analytics Engine
    // For now, return mock data structure
    return {
      streams: { total: 0, active: 0, errors: 0 },
      chat: { messages: 0, activeUsers: 0, rooms: 0 },
      users: { total: 0, guests: 0, registered: 0 },
      performance: { avgResponseTime: 0, errorRate: 0 },
    };
  }
}

/**
 * Analytics middleware for API routes
 */
export function createAnalyticsMiddleware(analytics: CloudflareAnalytics) {
  return async (
    request: Request,
    response: Response,
    next: () => Promise<void>
  ): Promise<void> => {
    const startTime = Date.now();
    const url = new URL(request.url);

    try {
      await next();

      // Track successful API request
      await analytics.trackPerformance({
        event: "api_request",
        endpoint: url.pathname,
        method: request.method,
        statusCode: response.status,
        duration: Date.now() - startTime,
        userAgent: request.headers.get("user-agent") ?? "",
      });
    } catch (error) {
      // Track API error
      await analytics.trackPerformance({
        event: "error",
        endpoint: url.pathname,
        method: request.method,
        statusCode: 500,
        duration: Date.now() - startTime,
        errorType: error instanceof Error ? error.name : "UnknownError",
        userAgent: request.headers.get("user-agent") ?? "",
      });

      throw error;
    }
  };
}

/**
 * Create analytics instance for Cloudflare Workers environment
 */
export function createAnalytics(env: {
  ANALYTICS: AnalyticsEngineDataset;
}): CloudflareAnalytics {
  return new CloudflareAnalytics(env.ANALYTICS);
}
