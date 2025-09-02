import { NextRequest, NextResponse } from "next/server";
import { StreamManager } from "@/lib/stream-utils";
import { validateAuth, hasPermission } from "@/lib/auth";
import { Stream, StreamConfig } from "@/types";

// GET /api/streams - Get all streams (public endpoint, no auth required)
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const offset = parseInt(url.searchParams.get("offset") || "0");

    const streamManager = StreamManager.getInstance();
    let streams = streamManager.getAllStreams();

    // Apply filters
    if (status) {
      streams = streams.filter((stream) => stream.status === status);
    }

    if (type) {
      streams = streams.filter((stream) => stream.type === type);
    }

    // Apply pagination
    const paginatedStreams = streams.slice(offset, offset + limit);

    return NextResponse.json({
      success: true,
      data: paginatedStreams,
      pagination: {
        total: streams.length,
        limit,
        offset,
        hasNext: offset + limit < streams.length,
        hasPrev: offset > 0,
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Error fetching streams:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch streams",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

// POST /api/streams - Create a new stream
export async function POST(request: NextRequest) {
  try {
    // Validate authentication
    const authResult = await validateAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required",
          timestamp: new Date(),
        },
        { status: 401 }
      );
    }

    // Check permissions
    if (!hasPermission(authResult.user, "stream.create")) {
      return NextResponse.json(
        {
          success: false,
          error: "Insufficient permissions",
          timestamp: new Date(),
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      url,
      title,
      type,
      autoplay = true,
      muted = true,
      lowLatency = true,
    } = body;

    if (!url) {
      return NextResponse.json(
        {
          success: false,
          error: "Stream URL is required",
          timestamp: new Date(),
        },
        { status: 400 }
      );
    }

    const streamConfig: StreamConfig = {
      url,
      title,
      type,
      autoplay,
      muted,
      lowLatency,
    };

    const streamManager = StreamManager.getInstance();
    const stream = await streamManager.createStream(streamConfig);

    // Log the action
    console.log(`Stream created by ${authResult.user.username}:`, stream.id);

    return NextResponse.json({
      success: true,
      data: stream,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Error creating stream:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to create stream",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}

// DELETE /api/streams - Delete all streams (admin only)
export async function DELETE(request: NextRequest) {
  try {
    // Validate authentication
    const authResult = await validateAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required",
          timestamp: new Date(),
        },
        { status: 401 }
      );
    }

    // Check admin permissions
    if (authResult.user.role !== "admin") {
      return NextResponse.json(
        {
          success: false,
          error: "Admin access required",
          timestamp: new Date(),
        },
        { status: 403 }
      );
    }

    const streamManager = StreamManager.getInstance();
    const streams = streamManager.getAllStreams();

    // Remove all streams
    streams.forEach((stream) => {
      streamManager.removeStream(stream.id);
    });

    // Log the action
    console.log(`All streams deleted by ${authResult.user.username}`);

    return NextResponse.json({
      success: true,
      data: { deletedCount: streams.length },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Error deleting streams:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete streams",
        timestamp: new Date(),
      },
      { status: 500 }
    );
  }
}
