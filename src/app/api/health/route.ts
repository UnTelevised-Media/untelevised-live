import { NextRequest, NextResponse } from "next/server";
import { createHealthMonitor } from "@/lib/monitoring/health-checks";
import { createAnalytics } from "@/lib/analytics/cloudflare-analytics";

// Type for Analytics Engine Dataset
interface AnalyticsEngineDataset {
  writeDataPoint: (...args: unknown[]) => Promise<void>;
}

/**
 * Health Check API Endpoint
 *
 * Provides comprehensive health monitoring for all Cloudflare services
 * GET /api/health - Basic health check
 * GET /api/health?full=true - Full service health check
 * GET /api/health?service=kv - Specific service health check
 */

// Mock environment for development
const mockEnv = {
  CACHE: {
    get: async (key: string) => {
      const stored = globalThis.__mockKV?.get(key);
      return stored ?? null;
    },
    put: async (key: string, value: string, _options?: unknown) => {
      globalThis.__mockKV ??= new Map();
      globalThis.__mockKV.set(key, value);
    },
    delete: async (key: string) => {
      globalThis.__mockKV?.delete(key);
    },
    list: async () => ({ keys: [], list_complete: true, cursor: "" }),
    getWithMetadata: async (key: string) => ({
      value: globalThis.__mockKV?.get(key) ?? null,
      metadata: null,
    }),
  } as unknown as KVNamespace,
  ANALYTICS: {
    writeDataPoint: async () => {},
  } as unknown as AnalyticsEngineDataset,
  CHAT_ROOM: undefined as DurableObjectNamespace | undefined,
};

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const full = url.searchParams.get("full") === "true";
  const service = url.searchParams.get("service");
  const startTime = Date.now();

  try {
    // Create analytics and health monitor instances
    const analytics = createAnalytics(mockEnv);
    const healthMonitor = createHealthMonitor(analytics);

    if (service) {
      // Check specific service
      let result;
      switch (service) {
        case "kv":
          result = await healthMonitor.checkKVHealth(mockEnv.CACHE);
          break;
        case "r2":
          result = await healthMonitor.checkR2Health();
          break;
        case "analytics":
          result = await healthMonitor.checkAnalyticsHealth();
          break;
        case "durable-objects":
          result = await healthMonitor.checkDurableObjectsHealth(
            mockEnv.CHAT_ROOM
          );
          break;
        default:
          return NextResponse.json(
            {
              success: false,
              error: "Invalid service specified",
              availableServices: ["kv", "r2", "analytics", "durable-objects"],
              timestamp: new Date(),
            },
            { status: 400 }
          );
      }

      return NextResponse.json({
        success: true,
        data: result,
        timestamp: new Date(),
      });
    }

    if (full) {
      // Run full health check
      const healthSummary = await healthMonitor.runFullHealthCheck(mockEnv);

      return NextResponse.json({
        success: true,
        data: {
          ...healthSummary,
          history: healthMonitor.getHealthHistory().slice(-10), // Last 10 checks
          uptime: {
            kv: healthMonitor.getServiceUptime("cloudflare-kv"),
            r2: healthMonitor.getServiceUptime("cloudflare-r2"),
            analytics: healthMonitor.getServiceUptime("cloudflare-analytics"),
            durableObjects: healthMonitor.getServiceUptime(
              "cloudflare-durable-objects"
            ),
          },
        },
        timestamp: new Date(),
      });
    }

    // Basic health check
    const basicHealth = {
      status: "healthy",
      uptime: process.uptime(),
      timestamp: Date.now(),
      responseTime: Date.now() - startTime,
      version: process.env.npm_package_version ?? "unknown",
      environment: process.env.NODE_ENV ?? "unknown",
      services: {
        kv: "available",
        r2: "available",
        analytics: "available",
        durableObjects: mockEnv.CHAT_ROOM ? "available" : "unavailable",
      },
    };

    return NextResponse.json({
      success: true,
      data: basicHealth,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Health check failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Health check failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/health - Trigger manual health check
 */
interface HealthRequestBody {
  services?: string[];
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as HealthRequestBody;
    const { services = ["all"] } = body;

    const analytics = createAnalytics(mockEnv);
    const healthMonitor = createHealthMonitor(analytics);

    const results = [];

    if (services.includes("all") || services.includes("kv")) {
      results.push(await healthMonitor.checkKVHealth(mockEnv.CACHE));
    }

    if (services.includes("all") || services.includes("r2")) {
      results.push(await healthMonitor.checkR2Health());
    }

    if (services.includes("all") || services.includes("analytics")) {
      results.push(await healthMonitor.checkAnalyticsHealth());
    }

    if (services.includes("all") || services.includes("durable-objects")) {
      if (mockEnv.CHAT_ROOM) {
        results.push(
          await healthMonitor.checkDurableObjectsHealth(mockEnv.CHAT_ROOM)
        );
      }
    }

    // Determine overall status
    const unhealthyCount = results.filter(
      (r) => r.status === "unhealthy"
    ).length;
    const degradedCount = results.filter((r) => r.status === "degraded").length;

    let overall: "healthy" | "degraded" | "unhealthy";
    if (unhealthyCount > 0) {
      overall = "unhealthy";
    } else if (degradedCount > 0) {
      overall = "degraded";
    } else {
      overall = "healthy";
    }

    return NextResponse.json({
      success: true,
      data: {
        overall,
        services: results,
        requestedServices: services,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error("Manual health check failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Manual health check failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/health - Update health check configuration
 */
interface ConfigUpdateBody {
  interval?: number;
  enabled?: boolean;
  services?: string[];
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as ConfigUpdateBody;
    const { interval, enabled, services } = body;

    // In a real implementation, this would update health check configuration
    // For now, return the configuration that would be set

    return NextResponse.json({
      success: true,
      data: {
        interval: interval ?? 60000, // 1 minute default
        enabled: enabled ?? true,
        services: services ?? ["kv", "r2", "analytics", "durable-objects"],
        updated: new Date(),
      },
    });
  } catch (error) {
    console.error("Health check configuration update failed:", error);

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
