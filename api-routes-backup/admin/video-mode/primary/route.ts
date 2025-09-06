import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import { PrimaryVideoConfig } from "@/types";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { PrimaryVideoConfigSchema } from "@/lib/validation/schemas";

// PATCH /api/admin/video-mode/primary - Update primary video configuration
export async function PATCH(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(
      request,
      PrimaryVideoConfigSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const body = validation.data;
    const currentMode = videoModeManager.getCurrentModeServerSafe();

    if (!currentMode) {
      return createErrorResponse(
        "No video mode is currently configured",
        undefined,
        400
      );
    }

    if (currentMode.mode !== "primary") {
      return createErrorResponse(
        `Current mode is ${currentMode.mode}, not primary`,
        undefined,
        400
      );
    }

    // Body is already validated by Zod schema, so we can use it directly
    const config: Partial<PrimaryVideoConfig> = body;

    // Merge with existing configuration
    const updatedConfig: PrimaryVideoConfig = {
      ...currentMode.primaryVideo!,
      ...config,
    };

    await videoModeManager.updatePrimaryVideo(updatedConfig);
    const updatedMode = videoModeManager.getCurrentMode();

    return createSuccessResponse(
      {
        mode: updatedMode,
        config: updatedMode.primaryVideo,
      },
      "Primary video configuration updated successfully"
    );
  } catch (error) {
    console.error("Error updating primary video configuration:", error);
    return createErrorResponse(
      "Failed to update primary video configuration",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// GET /api/admin/video-mode/primary - Get primary video configuration
export async function GET() {
  try {
    const currentMode = videoModeManager.getCurrentModeServerSafe();

    if (!currentMode) {
      return NextResponse.json(
        {
          success: false,
          error: "No video mode is currently configured",
        },
        { status: 400 }
      );
    }

    if (currentMode.mode !== "primary") {
      return NextResponse.json(
        {
          success: false,
          error: `Current mode is ${currentMode.mode}, not primary`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      config: currentMode.primaryVideo,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error getting primary video configuration:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get primary video configuration",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
