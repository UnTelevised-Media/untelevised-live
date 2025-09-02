import { NextRequest, NextResponse } from "next/server";
import { StreamManager, StreamConfig } from "@/lib/stream-utils";
import { Stream } from "@/types";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { CreateStreamSchema } from "@/lib/validation/schemas";

// GET /api/streams - Get all streams (public endpoint, no auth required)
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const offset = parseInt(url.searchParams.get("offset") || "0");

    const streamManager = StreamManager.getInstance();
    let streams = streamManager.getAllStreams();

    // Apply filters
    if (status) {
      streams = streams.filter((stream) => stream.status === status);
    }

    if (type) {
      streams = streams.filter((stream) => stream.type === type);
    }

    // Apply pagination
    const paginatedStreams = streams.slice(offset, offset + limit);

    return createSuccessResponse({
      data: paginatedStreams,
      pagination: {
        total: streams.length,
        limit,
        offset,
        hasNext: offset + limit < streams.length,
        hasPrev: offset > 0,
      },
    });
  } catch (error) {
    console.error("Error fetching streams:", error);
    return createErrorResponse("Failed to fetch streams");
  }
}

// POST /api/streams - Create a new stream
export async function POST(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    // Validate request body
    const validation = await validateRequestBody(request, CreateStreamSchema);
    if ("error" in validation) {
      return validation.error;
    }

    const {
      url,
      title,
      type,
      autoplay = true,
      muted = true,
      lowLatency = true,
    } = validation.data;

    const streamConfig: StreamConfig = {
      url,
      title,
      type,
      autoplay,
      muted,
      lowLatency,
    };

    const streamManager = StreamManager.getInstance();
    const stream = await streamManager.createStream(streamConfig);

    // Log the action
    console.log(`Stream created by anonymous user:`, stream.id);

    return createSuccessResponse({ data: stream });
  } catch (error) {
    console.error("Error creating stream:", error);
    return createErrorResponse(
      error instanceof Error ? error.message : "Failed to create stream"
    );
  }
}

// DELETE /api/streams - Delete all streams (admin only)
export async function DELETE(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    const streamManager = StreamManager.getInstance();
    const streams = streamManager.getAllStreams();

    // Remove all streams
    streams.forEach((stream) => {
      streamManager.removeStream(stream.id);
    });

    // Log the action
    console.log(`All streams deleted by anonymous user`);

    return createSuccessResponse({ data: { deletedCount: streams.length } });
  } catch (error) {
    console.error("Error deleting streams:", error);
    return createErrorResponse("Failed to delete streams");
  }
}
