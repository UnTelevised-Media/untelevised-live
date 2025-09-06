import { getR2Storage } from "@/lib/r2-storage";
import { CloudflareAnalytics } from "@/lib/analytics/cloudflare-analytics";

/**
 * Cloudflare Services Health Monitoring
 *
 * Provides comprehensive health checks for all Cloudflare services
 * including KV, R2, Analytics Engine, and Durable Objects.
 */

export interface HealthCheckResult {
  service: string;
  status: "healthy" | "degraded" | "unhealthy";
  responseTime: number;
  error?: string;
  details?: Record<string, unknown>;
  timestamp: number;
}

export interface HealthSummary {
  overall: "healthy" | "degraded" | "unhealthy";
  services: HealthCheckResult[];
  timestamp: number;
  uptime: number;
}

export class CloudflareHealthMonitor {
  private analytics?: CloudflareAnalytics;
  private healthHistory: HealthCheckResult[] = [];
  private maxHistorySize = 100;

  constructor(analytics?: CloudflareAnalytics) {
    this.analytics = analytics;
  }

  /**
   * Check KV namespace health
   */
  async checkKVHealth(kv: KVNamespace): Promise<HealthCheckResult> {
    const startTime = Date.now();
    const testKey = `health-check-${Date.now()}`;
    const testValue = "health-check-value";

    try {
      // Test write operation
      await kv.put(testKey, testValue, { expirationTtl: 60 });

      // Test read operation
      const retrievedValue = await kv.get(testKey);

      if (retrievedValue !== testValue) {
        throw new Error("KV read/write mismatch");
      }

      // Test delete operation
      await kv.delete(testKey);

      const responseTime = Date.now() - startTime;

      const result: HealthCheckResult = {
        service: "cloudflare-kv",
        status: responseTime < 1000 ? "healthy" : "degraded",
        responseTime,
        timestamp: Date.now(),
        details: {
          operations: ["put", "get", "delete"],
          testKey,
        },
      };

      await this.recordHealthCheck(result);
      return result;
    } catch (error) {
      const result: HealthCheckResult = {
        service: "cloudflare-kv",
        status: "unhealthy",
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown KV error",
        timestamp: Date.now(),
      };

      await this.recordHealthCheck(result);
      return result;
    }
  }

  /**
   * Check R2 storage health
   */
  async checkR2Health(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    const testKey = `health-check-${Date.now()}.txt`;
    const testContent = "health-check-content";

    try {
      const r2Storage = getR2Storage();

      // Test upload operation
      await r2Storage.upload(testKey, Buffer.from(testContent), {
        contentType: "text/plain",
        metadata: { purpose: "health-check" },
      });

      // Test exists operation
      const exists = await r2Storage.exists(testKey);
      if (!exists) {
        throw new Error("R2 file not found after upload");
      }

      // Test download operation
      const downloadedContent = await r2Storage.download(testKey);
      if (!downloadedContent || downloadedContent.toString() !== testContent) {
        throw new Error("R2 download content mismatch");
      }

      // Test delete operation
      await r2Storage.delete(testKey);

      const responseTime = Date.now() - startTime;

      const result: HealthCheckResult = {
        service: "cloudflare-r2",
        status: responseTime < 2000 ? "healthy" : "degraded",
        responseTime,
        timestamp: Date.now(),
        details: {
          operations: ["upload", "exists", "download", "delete"],
          testKey,
          contentSize: testContent.length,
        },
      };

      await this.recordHealthCheck(result);
      return result;
    } catch (error) {
      const result: HealthCheckResult = {
        service: "cloudflare-r2",
        status: "unhealthy",
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : "Unknown R2 error",
        timestamp: Date.now(),
      };

      await this.recordHealthCheck(result);
      return result;
    }
  }

  /**
   * Check Analytics Engine health
   */
  async checkAnalyticsHealth(): Promise<HealthCheckResult> {
    const startTime = Date.now();

    try {
      if (!this.analytics) {
        throw new Error("Analytics service not initialized");
      }

      // Test analytics event tracking
      await this.analytics.trackCustom("health-check", {
        timestamp: Date.now(),
        source: "health-monitor",
      });

      const responseTime = Date.now() - startTime;

      const result: HealthCheckResult = {
        service: "cloudflare-analytics",
        status: responseTime < 500 ? "healthy" : "degraded",
        responseTime,
        timestamp: Date.now(),
        details: {
          operations: ["trackCustom"],
          eventSent: true,
        },
      };

      await this.recordHealthCheck(result);
      return result;
    } catch (error) {
      const result: HealthCheckResult = {
        service: "cloudflare-analytics",
        status: "unhealthy",
        responseTime: Date.now() - startTime,
        error:
          error instanceof Error ? error.message : "Unknown Analytics error",
        timestamp: Date.now(),
      };

      await this.recordHealthCheck(result);
      return result;
    }
  }

  /**
   * Check Durable Objects health
   */
  async checkDurableObjectsHealth(
    chatRoomNamespace?: DurableObjectNamespace
  ): Promise<HealthCheckResult> {
    const startTime = Date.now();

    try {
      if (!chatRoomNamespace) {
        throw new Error("Durable Objects namespace not available");
      }

      // Test Durable Object creation and communication
      const testRoomId = `health-check-${Date.now()}`;
      const id = chatRoomNamespace.idFromName(testRoomId);
      const chatRoom = chatRoomNamespace.get(id);

      // Test basic fetch to Durable Object
      const response = await (
        chatRoom as { fetch: (url: string) => Promise<Response> }
      ).fetch("https://test.example.com/health");

      const responseTime = Date.now() - startTime;

      const result: HealthCheckResult = {
        service: "cloudflare-durable-objects",
        status: response.ok && responseTime < 1000 ? "healthy" : "degraded",
        responseTime,
        timestamp: Date.now(),
        details: {
          testRoomId,
          responseStatus: response.status,
        },
      };

      await this.recordHealthCheck(result);
      return result;
    } catch (error) {
      const result: HealthCheckResult = {
        service: "cloudflare-durable-objects",
        status: "unhealthy",
        responseTime: Date.now() - startTime,
        error:
          error instanceof Error
            ? error.message
            : "Unknown Durable Objects error",
        timestamp: Date.now(),
      };

      await this.recordHealthCheck(result);
      return result;
    }
  }

  /**
   * Run comprehensive health check on all services
   */
  async runFullHealthCheck(env?: {
    CACHE?: KVNamespace;
    CHAT_ROOM?: DurableObjectNamespace;
    ANALYTICS?: unknown;
  }): Promise<HealthSummary> {
    const startTime = Date.now();
    const checks: Promise<HealthCheckResult>[] = [];

    // Check KV if available
    if (env?.CACHE) {
      checks.push(this.checkKVHealth(env.CACHE));
    }

    // Check R2 (always available via environment variables)
    checks.push(this.checkR2Health());

    // Check Analytics if available
    if (this.analytics) {
      checks.push(this.checkAnalyticsHealth());
    }

    // Check Durable Objects if available
    if (env?.CHAT_ROOM) {
      checks.push(this.checkDurableObjectsHealth(env.CHAT_ROOM));
    }

    const results = await Promise.allSettled(checks);
    const services: HealthCheckResult[] = results.map((result, index) => {
      if (result.status === "fulfilled") {
        return result.value;
      } else {
        return {
          service: `unknown-service-${index}`,
          status: "unhealthy" as const,
          responseTime: 0,
          error: result.reason?.message ?? "Health check failed",
          timestamp: Date.now(),
        };
      }
    });

    // Determine overall health
    const unhealthyCount = services.filter(
      (s) => s.status === "unhealthy"
    ).length;
    const degradedCount = services.filter(
      (s) => s.status === "degraded"
    ).length;

    let overall: "healthy" | "degraded" | "unhealthy";
    if (unhealthyCount > 0) {
      overall = "unhealthy";
    } else if (degradedCount > 0) {
      overall = "degraded";
    } else {
      overall = "healthy";
    }

    const summary: HealthSummary = {
      overall,
      services,
      timestamp: Date.now(),
      uptime: Date.now() - startTime,
    };

    // Track health check in analytics
    if (this.analytics) {
      await this.analytics.trackCustom("health-check.full", {
        overall,
        serviceCount: services.length,
        unhealthyCount,
        degradedCount,
        totalResponseTime: services.reduce((sum, s) => sum + s.responseTime, 0),
      });
    }

    return summary;
  }

  /**
   * Get health check history
   */
  getHealthHistory(): HealthCheckResult[] {
    return [...this.healthHistory];
  }

  /**
   * Get service uptime percentage
   */
  getServiceUptime(service: string, hours: number = 24): number {
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    const serviceChecks = this.healthHistory.filter(
      (check) => check.service === service && check.timestamp > cutoff
    );

    if (serviceChecks.length === 0) {
      return 0;
    }

    const healthyChecks = serviceChecks.filter(
      (check) => check.status === "healthy"
    );
    return (healthyChecks.length / serviceChecks.length) * 100;
  }

  /**
   * Record health check result
   */
  private async recordHealthCheck(result: HealthCheckResult): Promise<void> {
    this.healthHistory.push(result);

    // Trim history to max size
    if (this.healthHistory.length > this.maxHistorySize) {
      this.healthHistory = this.healthHistory.slice(-this.maxHistorySize);
    }

    // Track in analytics if available
    if (this.analytics) {
      await this.analytics.trackCustom(`health-check.${result.service}`, {
        status: result.status,
        responseTime: result.responseTime,
        hasError: !!result.error,
      });
    }
  }
}

/**
 * Create health monitor instance
 */
export function createHealthMonitor(
  analytics?: CloudflareAnalytics
): CloudflareHealthMonitor {
  return new CloudflareHealthMonitor(analytics);
}
