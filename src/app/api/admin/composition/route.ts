import { NextRequest, NextResponse } from "next/server";
import { getCompositionEngine } from "@/lib/composition-engine";
import { LayoutTemplate, OverlayConfig, CompositeSettings } from "@/types";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { CompositionConfigSchema } from "@/lib/validation/schemas";

// GET /api/admin/composition - Get composition engine status
export async function GET() {
  try {
    const engine = getCompositionEngine();
    const status = engine.getStatus();
    const outputUrl = engine.getOutputUrl();

    return createSuccessResponse({
      status,
      outputUrl,
    });
  } catch (error) {
    console.error("Error getting composition engine status:", error);
    return createErrorResponse(
      "Failed to get composition engine status",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// POST /api/admin/composition/start - Start composition engine
export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const validation = await validateRequestBody(
      request,
      CompositionConfigSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const { layout, streams, overlayConfig, compositeSettings } =
      validation.data;

    const engine = getCompositionEngine();

    // Configure the engine before starting
    if (layout) {
      await engine.updateLayout(layout);
    }

    if (streams && streams.length > 0) {
      // Clear existing streams and assign new ones
      for (const streamUrl of streams) {
        // This would need to be updated based on your actual engine API
        // await engine.assignStream(cellId, streamUrl);
      }
    }

    if (overlayConfig) {
      await engine.updateOverlays(overlayConfig);
    }

    if (compositeSettings) {
      await engine.updateCompositeSettings(compositeSettings);
    }

    // Start the engine
    await engine.start();

    const status = engine.getStatus();
    const outputUrl = engine.getOutputUrl();

    return createSuccessResponse(
      {
        status,
        outputUrl,
      },
      "Composition engine started successfully"
    );
  } catch (error) {
    console.error("Error starting composition engine:", error);
    return createErrorResponse(
      "Failed to start composition engine",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// DELETE /api/admin/composition/stop - Stop composition engine
export async function DELETE() {
  try {
    const engine = getCompositionEngine();
    await engine.stop();

    return NextResponse.json({
      success: true,
      message: "Composition engine stopped successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error stopping composition engine:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to stop composition engine",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
