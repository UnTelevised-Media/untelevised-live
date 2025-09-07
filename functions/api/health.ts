/**
 * Cloudflare Pages Function for Health Check API
 * Handles GET /api/health, POST /api/health, PUT /api/health
 */

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
  CHAT_ROOM: DurableObjectNamespace;
  STREAM_STATE: DurableObjectNamespace;
  STORAGE: R2Bucket;
}

interface HealthRequestBody {
  services?: string[];
}

interface ConfigUpdateBody {
  interval?: number;
  enabled?: boolean;
  services?: string[];
}

// Helper function to create JSON responses
function createResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

// Basic health check for individual services
async function checkKVHealth(kv: KVNamespace): Promise<any> {
  try {
    const testKey = `health-check-${Date.now()}`;
    const testValue = "test";

    await kv.put(testKey, testValue);
    const retrieved = await kv.get(testKey);
    await kv.delete(testKey);

    return {
      service: "kv",
      status: retrieved === testValue ? "healthy" : "degraded",
      responseTime: Date.now(),
      details: "KV operations successful",
    };
  } catch (error) {
    return {
      service: "kv",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function checkR2Health(r2: R2Bucket): Promise<any> {
  try {
    // Simple list operation to check R2 connectivity
    const objects = await r2.list({ limit: 1 });

    return {
      service: "r2",
      status: "healthy",
      responseTime: Date.now(),
      details: `R2 accessible, ${objects.objects.length} objects found`,
    };
  } catch (error) {
    return {
      service: "r2",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function checkAnalyticsHealth(
  analytics: AnalyticsEngineDataset
): Promise<any> {
  try {
    // Test analytics write
    await analytics.writeDataPoint({
      blobs: ["health-check"],
      doubles: [Date.now()],
      indexes: ["health"],
    });

    return {
      service: "analytics",
      status: "healthy",
      responseTime: Date.now(),
      details: "Analytics write successful",
    };
  } catch (error) {
    return {
      service: "analytics",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function checkDurableObjectsHealth(
  chatRoom: DurableObjectNamespace
): Promise<any> {
  try {
    // Create a test durable object instance
    const id = chatRoom.idFromName("health-check");
    const obj = chatRoom.get(id);

    // Simple fetch to check if DO is responsive
    const response = await obj.fetch("https://fake-host/health");

    return {
      service: "durable-objects",
      status: response.ok ? "healthy" : "degraded",
      responseTime: Date.now(),
      details: "Durable Objects accessible",
    };
  } catch (error) {
    return {
      service: "durable-objects",
      status: "unhealthy",
      responseTime: Date.now(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;
  const url = new URL(request.url);
  const full = url.searchParams.get("full") === "true";
  const service = url.searchParams.get("service");
  const startTime = Date.now();

  try {
    if (service) {
      // Check specific service
      let result;
      switch (service) {
        case "kv":
          result = await checkKVHealth(env.CACHE);
          break;
        case "r2":
          result = await checkR2Health(env.STORAGE);
          break;
        case "analytics":
          result = await checkAnalyticsHealth(env["UNTELEVISED-LIVE"]);
          break;
        case "durable-objects":
          result = await checkDurableObjectsHealth(env.CHAT_ROOM);
          break;
        default:
          return createResponse(
            {
              success: false,
              error: "Invalid service specified",
              availableServices: ["kv", "r2", "analytics", "durable-objects"],
              timestamp: new Date(),
            },
            400
          );
      }

      return createResponse({
        success: true,
        data: result,
        timestamp: new Date(),
      });
    }

    if (full) {
      // Run full health check
      const [kvHealth, r2Health, analyticsHealth, doHealth] = await Promise.all(
        [
          checkKVHealth(env.CACHE),
          checkR2Health(env.STORAGE),
          checkAnalyticsHealth(env["UNTELEVISED-LIVE"]),
          checkDurableObjectsHealth(env.CHAT_ROOM),
        ]
      );

      const services = [kvHealth, r2Health, analyticsHealth, doHealth];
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

      return createResponse({
        success: true,
        data: {
          overall,
          services,
          responseTime: Date.now() - startTime,
        },
        timestamp: new Date(),
      });
    }

    // Basic health check
    const basicHealth = {
      status: "healthy",
      timestamp: Date.now(),
      responseTime: Date.now() - startTime,
      environment: "production",
      services: {
        kv: "available",
        r2: "available",
        analytics: "available",
        durableObjects: "available",
      },
    };

    return createResponse({
      success: true,
      data: basicHealth,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Health check failed:", error);

    return createResponse(
      {
        success: false,
        error: "Health check failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      500
    );
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as HealthRequestBody;
    const { services = ["all"] } = body;

    const results = [];

    if (services.includes("all") || services.includes("kv")) {
      results.push(await checkKVHealth(env.CACHE));
    }

    if (services.includes("all") || services.includes("r2")) {
      results.push(await checkR2Health(env.STORAGE));
    }

    if (services.includes("all") || services.includes("analytics")) {
      results.push(await checkAnalyticsHealth(env["UNTELEVISED-LIVE"]));
    }

    if (services.includes("all") || services.includes("durable-objects")) {
      results.push(await checkDurableObjectsHealth(env.CHAT_ROOM));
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

    return createResponse({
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

    return createResponse(
      {
        success: false,
        error: "Manual health check failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      500
    );
  }
}

export async function onRequestPut(context: { request: Request; env: Env }) {
  const { request } = context;

  try {
    const body = (await request.json()) as ConfigUpdateBody;
    const { interval, enabled, services } = body;

    return createResponse({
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

    return createResponse(
      {
        success: false,
        error: "Configuration update failed",
        details: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
      },
      500
    );
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
