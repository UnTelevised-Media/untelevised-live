import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import { LayoutTemplate } from "@/types";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { CreateLayoutTemplateSchema } from "@/lib/validation/schemas";

// GET /api/admin/layouts - Get all available layout templates
export async function GET() {
  try {
    const layouts = videoModeManager.getAvailableLayouts();

    return createSuccessResponse({
      layouts,
      count: layouts.length,
    });
  } catch (error) {
    console.error("Error getting layouts:", error);
    return createErrorResponse(
      "Failed to get layout templates",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// POST /api/admin/layouts - Create a new layout template
export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(
      request,
      CreateLayoutTemplateSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const body = validation.data;

    // Body is already validated by Zod schema
    const templateData: Omit<LayoutTemplate, "id"> = body;

    const newLayout = await videoModeManager.createLayout(templateData);

    return createSuccessResponse(
      { layout: newLayout },
      "Layout template created successfully"
    );
  } catch (error) {
    console.error("Error creating layout:", error);
    return createErrorResponse(
      "Failed to create layout template",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
