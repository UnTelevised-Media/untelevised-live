import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import {
  validateRequestBody,
  validatePathParams,
} from "@/lib/validation/utils";
import { UpdateLayoutTemplateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

// Helper functions for consistent API responses
function createSuccessResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

function createErrorResponse(error: string, details?: unknown, status = 400) {
  return NextResponse.json({ success: false, error, details }, { status });
}

const PathParamsSchema = z.object({
  id: z.string().min(1),
});

// GET /api/admin/layouts/[id] - Get a specific layout template
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    const { id } = pathValidation.data;
    const layouts = videoModeManager.getAvailableLayouts();
    const layout = layouts.find((l) => l.id === id);

    if (!layout) {
      return createErrorResponse("Layout template not found", undefined, 404);
    }

    return createSuccessResponse({ layout });
  } catch (error) {
    console.error("Error getting layout:", error);
    return createErrorResponse(
      "Failed to get layout template",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// PATCH /api/admin/layouts/[id] - Update a layout template
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    // Validate request body
    const bodyValidation = await validateRequestBody(
      request,
      UpdateLayoutTemplateSchema
    );
    if ("error" in bodyValidation) {
      return bodyValidation.error;
    }

    const { id } = pathValidation.data;
    const updates = bodyValidation.data;

    const layouts = videoModeManager.getAvailableLayouts();
    const existingLayout = layouts.find((l) => l.id === id);

    if (!existingLayout) {
      return createErrorResponse("Layout template not found", undefined, 404);
    }

    // Updates are already validated by Zod schema
    await videoModeManager.updateLayout(id, updates);

    // Get updated layout
    const updatedLayouts = videoModeManager.getAvailableLayouts();
    const updatedLayout = updatedLayouts.find((l) => l.id === id);

    return createSuccessResponse({ layout: updatedLayout });
  } catch (error) {
    console.error("Error updating layout:", error);
    return createErrorResponse(
      "Failed to update layout template",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// DELETE /api/admin/layouts/[id] - Delete a layout template
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Validate path parameters
    const pathValidation = validatePathParams(params, PathParamsSchema);
    if ("error" in pathValidation) {
      return pathValidation.error;
    }

    const { id } = pathValidation.data;
    const layouts = videoModeManager.getAvailableLayouts();
    const layout = layouts.find((l) => l.id === id);

    if (!layout) {
      return createErrorResponse("Layout template not found", undefined, 404);
    }

    await videoModeManager.deleteLayout(id);

    return createSuccessResponse({ deletedLayout: layout });
  } catch (error) {
    console.error("Error deleting layout:", error);
    return createErrorResponse(
      "Failed to delete layout template",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
