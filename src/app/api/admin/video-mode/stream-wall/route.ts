import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import { StreamWallConfig } from "@/types";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { StreamWallConfigSchema } from "@/lib/validation/schemas";

// PATCH /api/admin/video-mode/stream-wall - Update stream wall configuration
export async function PATCH(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(
      request,
      StreamWallConfigSchema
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

    if (currentMode.mode !== "stream-wall") {
      return createErrorResponse(
        `Current mode is ${currentMode.mode}, not stream-wall`,
        undefined,
        400
      );
    }

    // Body is already validated by Zod schema
    const config: Partial<StreamWallConfig> = body;

    await videoModeManager.updateStreamWall(config);
    const updatedMode = videoModeManager.getCurrentMode();

    return createSuccessResponse(
      {
        mode: updatedMode,
        config: updatedMode.streamWall,
      },
      "Stream wall configuration updated successfully"
    );
  } catch (error) {
    console.error("Error updating stream wall configuration:", error);
    return createErrorResponse(
      "Failed to update stream wall configuration",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// GET /api/admin/video-mode/stream-wall - Get stream wall configuration
export async function GET() {
  try {
    const currentMode = videoModeManager.getCurrentModeServerSafe();

    if (!currentMode) {
      return createErrorResponse(
        "No video mode is currently configured",
        undefined,
        400
      );
    }

    if (currentMode.mode !== "stream-wall") {
      return createErrorResponse(
        `Current mode is ${currentMode.mode}, not stream-wall`,
        undefined,
        400
      );
    }

    return createSuccessResponse({
      config: currentMode.streamWall,
    });
  } catch (error) {
    console.error("Error getting stream wall configuration:", error);
    return createErrorResponse(
      "Failed to get stream wall configuration",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
