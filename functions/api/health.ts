/**
 * Cloudflare Pages Function for Health Check API
 * Handles GET /api/health, POST /api/health, PUT /api/health
 */

interface Env {
  // Basic environment - no external services for now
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

// Simplified health check - no external services for now

export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request } = context;
  const url = new URL(request.url);
  const startTime = Date.now();

  try {
    // Basic health check
    const basicHealth = {
      status: "healthy",
      timestamp: Date.now(),
      responseTime: Date.now() - startTime,
      environment: "production",
      version: "1.0.0",
      platform: "cloudflare-pages",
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
  try {
    return createResponse({
      success: true,
      data: {
        message: "Health check POST endpoint",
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
  try {
    return createResponse({
      success: true,
      data: {
        message: "Health check PUT endpoint",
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
