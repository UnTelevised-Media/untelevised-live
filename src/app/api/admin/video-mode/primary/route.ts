import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";
import { PrimaryVideoConfig } from "@/types";

// PATCH /api/admin/video-mode/primary - Update primary video configuration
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

    if (currentMode.mode !== "primary") {
      return NextResponse.json(
        {
          success: false,
          error: `Current mode is ${currentMode.mode}, not primary`,
        },
        { status: 400 }
      );
    }

    // Validate required fields
    const config: Partial<PrimaryVideoConfig> = {};

    if (body.streamUrl !== undefined) {
      if (typeof body.streamUrl !== "string") {
        return NextResponse.json(
          {
            success: false,
            error: "streamUrl must be a string",
          },
          { status: 400 }
        );
      }
      config.streamUrl = body.streamUrl;
    }

    if (body.title !== undefined) {
      if (typeof body.title !== "string") {
        return NextResponse.json(
          {
            success: false,
            error: "title must be a string",
          },
          { status: 400 }
        );
      }
      config.title = body.title;
    }

    if (body.autoplay !== undefined) {
      if (typeof body.autoplay !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "autoplay must be a boolean",
          },
          { status: 400 }
        );
      }
      config.autoplay = body.autoplay;
    }

    if (body.controls !== undefined) {
      if (typeof body.controls !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "controls must be a boolean",
          },
          { status: 400 }
        );
      }
      config.controls = body.controls;
    }

    if (body.muted !== undefined) {
      if (typeof body.muted !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "muted must be a boolean",
          },
          { status: 400 }
        );
      }
      config.muted = body.muted;
    }

    // Merge with existing configuration
    const updatedConfig: PrimaryVideoConfig = {
      ...currentMode.primaryVideo!,
      ...config,
    };

    await videoModeManager.updatePrimaryVideo(updatedConfig);
    const updatedMode = videoModeManager.getCurrentMode();

    return NextResponse.json({
      success: true,
      mode: updatedMode,
      config: updatedMode.primaryVideo,
      message: "Primary video configuration updated successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error updating primary video configuration:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update primary video configuration",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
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
