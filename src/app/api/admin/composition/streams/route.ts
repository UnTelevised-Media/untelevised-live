import { NextRequest, NextResponse } from "next/server";
import { getCompositionEngine } from "@/lib/composition-engine";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { CompositionStreamAssignmentSchema } from "@/lib/validation/schemas";

// POST /api/admin/composition/streams - Assign stream to cell
export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(
      request,
      CompositionStreamAssignmentSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const { cellId, streamUrl } = validation.data;

    const engine = getCompositionEngine();
    await engine.assignStream(cellId, streamUrl);

    return createSuccessResponse(
      {
        cellId,
        streamUrl,
      },
      `Stream assigned to cell ${cellId}`
    );
  } catch (error) {
    console.error("Error assigning stream:", error);
    return createErrorResponse(
      "Failed to assign stream",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// DELETE /api/admin/composition/streams - Remove stream from cell
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cellId = searchParams.get("cellId");

    if (!cellId) {
      return createErrorResponse(
        "cellId query parameter is required",
        undefined,
        400
      );
    }

    const engine = getCompositionEngine();
    await engine.removeStream(cellId);

    return createSuccessResponse(
      { cellId },
      `Stream removed from cell ${cellId}`
    );
  } catch (error) {
    console.error("Error removing stream:", error);
    return createErrorResponse(
      "Failed to remove stream",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
