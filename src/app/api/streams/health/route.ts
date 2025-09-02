import { NextRequest, NextResponse } from "next/server";
import { StreamManager, checkStreamHealth } from "@/lib/stream-utils";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { StreamHealthCheckSchema } from "@/lib/validation/schemas";

// GET /api/streams/health - Check health of all streams
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const streamId = url.searchParams.get("streamId");
    const includeDetails = url.searchParams.get("details") === "true";

    const streamManager = StreamManager.getInstance();

    if (streamId) {
      // Check health of specific stream
      const stream = streamManager.getStream(streamId);
      if (!stream) {
        return createErrorResponse("Stream not found", undefined, 404);
      }

      const health = await checkStreamHealth(stream);

      return createSuccessResponse({
        streamId,
        health,
        stream: includeDetails ? stream : undefined,
      });
    }

    // Check health of all streams
    const streams = streamManager.getAllStreams();
    const healthChecks = await Promise.all(
      streams.map(async (stream) => {
        const health = await checkStreamHealth(stream);
        return {
          streamId: stream.id,
          title: stream.title,
          type: stream.type,
          status: stream.status,
          health,
          stream: includeDetails ? stream : undefined,
        };
      })
    );

    // Calculate overall health statistics
    const healthyStreams = healthChecks.filter(
      (check) => check.health.isHealthy
    ).length;
    const unhealthyStreams = healthChecks.filter(
      (check) => !check.health.isHealthy
    ).length;
    const averageLatency =
      healthChecks
        .filter((check) => check.health.latency)
        .reduce((sum, check) => sum + (check.health.latency || 0), 0) /
        healthChecks.filter((check) => check.health.latency).length || 0;

    return createSuccessResponse({
      summary: {
        totalStreams: streams.length,
        healthyStreams,
        unhealthyStreams,
        averageLatency: Math.round(averageLatency),
      },
      streams: healthChecks,
    });
  } catch (error) {
    console.error("Error checking stream health:", error);
    return createErrorResponse("Failed to check stream health");
  }
}

// POST /api/streams/health - Force health check and update stream status
export async function POST(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    // Validate request body
    const validation = await validateRequestBody(
      request,
      StreamHealthCheckSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const { streamId, updateStatus = true } = validation.data;

    const streamManager = StreamManager.getInstance();

    if (streamId) {
      // Force health check for specific stream
      const stream = streamManager.getStream(streamId);
      if (!stream) {
        return createErrorResponse("Stream not found", undefined, 404);
      }

      const health = await checkStreamHealth(stream);

      // Update stream status based on health check
      if (updateStatus) {
        const newStatus = health.isHealthy ? "live" : "error";
        if (stream.status !== newStatus) {
          await streamManager.updateStreamStatus(streamId, newStatus);
        }
      }

      // Log the action
      console.log(
        `Health check forced by anonymous user for stream ${streamId}`
      );

      return createSuccessResponse({
        streamId,
        health,
        statusUpdated: updateStatus,
      });
    }

    // Force health check for all streams
    const streams = streamManager.getAllStreams();
    const results = [];

    for (const stream of streams) {
      const health = await checkStreamHealth(stream);

      // Update stream status based on health check
      if (updateStatus) {
        const newStatus = health.isHealthy ? "live" : "error";
        if (stream.status !== newStatus) {
          await streamManager.updateStreamStatus(stream.id, newStatus);
        }
      }

      results.push({
        streamId: stream.id,
        health,
        statusUpdated: updateStatus,
      });
    }

    // Log the action
    console.log(`Health check forced by anonymous user for all streams`);

    return createSuccessResponse({
      totalStreams: streams.length,
      results,
    });
  } catch (error) {
    console.error("Error forcing health check:", error);
    return createErrorResponse(
      error instanceof Error ? error.message : "Failed to force health check"
    );
  }
}
