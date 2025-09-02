import { NextRequest, NextResponse } from "next/server";
import { StreamManager } from "@/lib/stream-utils";
import {
  validateRequestBody,
  validatePathParams,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { UpdateStreamSchema } from "@/lib/validation/schemas";
import { z } from "zod";

const PathParamsSchema = z.object({
  streamId: z.string().min(1),
});

interface RouteParams {
  params: {
    streamId: string;
  };
}

// GET /api/streams/[streamId] - Get a specific stream
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    const { streamId } = pathValidation.data;

    const streamManager = StreamManager.getInstance();
    const stream = streamManager.getStream(streamId);

    if (!stream) {
      return createErrorResponse("Stream not found", undefined, 404);
    }

    return createSuccessResponse({ data: stream });
  } catch (error) {
    console.error("Error fetching stream:", error);
    return createErrorResponse("Failed to fetch stream");
  }
}

// PUT /api/streams/[streamId] - Update a stream
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    // Validate request body
    const bodyValidation = await validateRequestBody(
      request,
      UpdateStreamSchema
    );
    if ("error" in bodyValidation) {
      return bodyValidation.error;
    }

    const { streamId } = pathValidation.data;
    const updates = bodyValidation.data;

    const streamManager = StreamManager.getInstance();
    const existingStream = streamManager.getStream(streamId);

    if (!existingStream) {
      return createErrorResponse("Stream not found", undefined, 404);
    }

    // Update stream properties
    const updatedStream = {
      ...existingStream,
      ...updates,
      id: streamId, // Prevent ID changes
      updatedAt: new Date(),
    };

    // Update the stream status in the manager
    if (updatedStream.status) {
      await streamManager.updateStreamStatus(streamId, updatedStream.status);
    }

    // Log the action
    console.log(`Stream ${streamId} updated by anonymous user`);

    return createSuccessResponse({ data: updatedStream });
  } catch (error) {
    console.error("Error updating stream:", error);
    return createErrorResponse(
      error instanceof Error ? error.message : "Failed to update stream"
    );
  }
}

// DELETE /api/streams/[streamId] - Delete a stream
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    const { streamId } = pathValidation.data;

    const streamManager = StreamManager.getInstance();
    const stream = streamManager.getStream(streamId);

    if (!stream) {
      return createErrorResponse("Stream not found", undefined, 404);
    }

    // Remove the stream
    streamManager.removeStream(streamId);

    // Log the action
    console.log(`Stream ${streamId} deleted by anonymous user`);

    return createSuccessResponse({ data: { deletedStreamId: streamId } });
  } catch (error) {
    console.error("Error deleting stream:", error);
    return createErrorResponse("Failed to delete stream");
  }
}

// PATCH /api/streams/[streamId] - Partial update (status, metadata, etc.)
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    // Validate request body
    const bodyValidation = await validateRequestBody(
      request,
      UpdateStreamSchema
    );
    if ("error" in bodyValidation) {
      return bodyValidation.error;
    }

    const { streamId } = pathValidation.data;
    const updates = bodyValidation.data;

    const streamManager = StreamManager.getInstance();
    const existingStream = streamManager.getStream(streamId);

    if (!existingStream) {
      return createErrorResponse("Stream not found", undefined, 404);
    }

    // Handle status updates
    if (updates.status) {
      await streamManager.updateStreamStatus(streamId, updates.status);
    }

    // Update other properties
    const updatedStream = {
      ...existingStream,
      ...updates,
      updatedAt: new Date(),
    };

    // Update the stream status if provided
    if (updatedStream.status) {
      await streamManager.updateStreamStatus(streamId, updatedStream.status);
    }

    // Log the action
    console.log(
      `Stream ${streamId} patched by anonymous user:`,
      Object.keys(updates)
    );

    return createSuccessResponse({ data: updatedStream });
  } catch (error) {
    console.error("Error patching stream:", error);
    return createErrorResponse(
      error instanceof Error ? error.message : "Failed to patch stream"
    );
  }
}
