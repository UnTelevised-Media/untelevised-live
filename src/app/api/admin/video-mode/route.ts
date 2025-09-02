import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import { VideoDisplayMode, VideoModeConfig } from "@/types";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import {
  VideoModeSchema,
  VideoModeUpdateSchema,
} from "@/lib/validation/schemas";

// GET /api/admin/video-mode - Get current video mode configuration
export async function GET() {
  try {
    const currentMode = videoModeManager.getCurrentMode();

    return createSuccessResponse({ mode: currentMode });
  } catch (error) {
    console.error("Error getting video mode:", error);
    return createErrorResponse(
      "Failed to get video mode configuration",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// PUT /api/admin/video-mode - Switch video mode
export async function PUT(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(request, VideoModeSchema);
    if ("error" in validation) {
      return validation.error;
    }

    const { mode, ...config } = validation.data;

    // Ensure config has proper types for the video mode manager
    const processedConfig = {
      ...config,
      primaryVideo: config.primaryVideo
        ? {
            ...config.primaryVideo,
            autoplay: config.primaryVideo.autoplay ?? true,
            controls: config.primaryVideo.controls ?? true,
            muted: config.primaryVideo.muted ?? true,
          }
        : undefined,
      streamWall:
        config.streamWall && config.streamWall.layoutTemplate
          ? {
              ...config.streamWall,
              layoutTemplate: {
                ...config.streamWall.layoutTemplate,
                cells:
                  config.streamWall.layoutTemplate.cells?.map((cell) => ({
                    ...cell,
                    overlayPosition: cell.overlayPosition ?? "bottom-right",
                  })) || [],
              },
              selectedStreams: config.streamWall.selectedStreams || [],
              showOverlays: config.streamWall.showOverlays ?? true,
            }
          : undefined,
    };

    await videoModeManager.switchMode(
      mode as VideoDisplayMode,
      processedConfig as Partial<VideoModeConfig>
    );
    const updatedMode = videoModeManager.getCurrentMode();

    return createSuccessResponse(
      { mode: updatedMode },
      `Successfully switched to ${mode} mode`
    );
  } catch (error) {
    console.error("Error switching video mode:", error);
    return createErrorResponse(
      "Failed to switch video mode",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// PATCH /api/admin/video-mode - Update current mode configuration
export async function PATCH(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(
      request,
      VideoModeUpdateSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const body = validation.data;
    const currentMode = videoModeManager.getCurrentMode();

    if (!currentMode) {
      return createErrorResponse(
        "No video mode is currently configured",
        undefined,
        400
      );
    }

    // Update based on current mode
    if (currentMode.mode === "primary" && body.primaryVideo) {
      // Ensure the primary video config has required fields
      const processedPrimaryVideo = {
        ...body.primaryVideo,
        streamUrl:
          body.primaryVideo.streamUrl ||
          currentMode.primaryVideo?.streamUrl ||
          "",
        autoplay: body.primaryVideo.autoplay ?? true,
        controls: body.primaryVideo.controls ?? true,
        muted: body.primaryVideo.muted ?? true,
      };
      await videoModeManager.updatePrimaryVideo(processedPrimaryVideo);
    } else if (currentMode.mode === "stream-wall" && body.streamWall) {
      await videoModeManager.updateStreamWall(body.streamWall);
    } else {
      return createErrorResponse(
        "Invalid configuration for current mode",
        undefined,
        400
      );
    }

    const updatedMode = videoModeManager.getCurrentMode();

    return createSuccessResponse(
      { mode: updatedMode },
      "Configuration updated successfully"
    );
  } catch (error) {
    console.error("Error updating video mode configuration:", error);
    return createErrorResponse(
      "Failed to update configuration",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
