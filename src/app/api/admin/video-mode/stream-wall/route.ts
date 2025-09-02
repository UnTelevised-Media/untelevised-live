import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import { StreamWallConfig } from "@/types";

// PATCH /api/admin/video-mode/stream-wall - Update stream wall configuration
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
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

    if (currentMode.mode !== "stream-wall") {
      return NextResponse.json(
        {
          success: false,
          error: `Current mode is ${currentMode.mode}, not stream-wall`,
        },
        { status: 400 }
      );
    }

    // Validate and build configuration update
    const config: Partial<StreamWallConfig> = {};

    if (body.layoutTemplate !== undefined) {
      if (!body.layoutTemplate || typeof body.layoutTemplate !== "object") {
        return NextResponse.json(
          {
            success: false,
            error: "layoutTemplate must be a valid layout object",
          },
          { status: 400 }
        );
      }
      config.layoutTemplate = body.layoutTemplate;
    }

    if (body.selectedStreams !== undefined) {
      if (!Array.isArray(body.selectedStreams)) {
        return NextResponse.json(
          {
            success: false,
            error: "selectedStreams must be an array",
          },
          { status: 400 }
        );
      }
      config.selectedStreams = body.selectedStreams;
    }

    if (body.showOverlays !== undefined) {
      if (typeof body.showOverlays !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "showOverlays must be a boolean",
          },
          { status: 400 }
        );
      }
      config.showOverlays = body.showOverlays;
    }

    if (body.overlayConfig !== undefined) {
      if (!body.overlayConfig || typeof body.overlayConfig !== "object") {
        return NextResponse.json(
          {
            success: false,
            error: "overlayConfig must be a valid overlay configuration object",
          },
          { status: 400 }
        );
      }
      config.overlayConfig = body.overlayConfig;
    }

    if (body.compositeSettings !== undefined) {
      if (
        !body.compositeSettings ||
        typeof body.compositeSettings !== "object"
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "compositeSettings must be a valid composite settings object",
          },
          { status: 400 }
        );
      }
      config.compositeSettings = body.compositeSettings;
    }

    await videoModeManager.updateStreamWall(config);
    const updatedMode = videoModeManager.getCurrentMode();

    return NextResponse.json({
      success: true,
      mode: updatedMode,
      config: updatedMode.streamWall,
      message: "Stream wall configuration updated successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error updating stream wall configuration:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update stream wall configuration",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// GET /api/admin/video-mode/stream-wall - Get stream wall configuration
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

    if (currentMode.mode !== "stream-wall") {
      return NextResponse.json(
        {
          success: false,
          error: `Current mode is ${currentMode.mode}, not stream-wall`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      config: currentMode.streamWall,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error getting stream wall configuration:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get stream wall configuration",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
