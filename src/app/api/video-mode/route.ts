import { NextRequest, NextResponse } from "next/server";
import { videoModeManager } from "@/lib/video-mode-manager";

// GET /api/video-mode - Public endpoint to get current video mode configuration
// This endpoint is accessible to anonymous users for viewing video content
export async function GET() {
  try {
    // Use server-safe method to avoid localStorage issues on server
    let currentMode = videoModeManager.getCurrentModeServerSafe();

    // If no mode is configured, return a default primary video mode
    if (!currentMode) {
      currentMode = {
        mode: "primary",
        primaryVideo: {
          streamUrl:
            process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ||
            "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
          title: "UnTelevised Live",
          autoplay: true,
          controls: true,
          muted: false,
        },
        lastUpdated: new Date(),
      };
    }

    return NextResponse.json({
      success: true,
      mode: currentMode,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error getting video mode:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get video mode configuration",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
