import { NextRequest, NextResponse } from "next/server";
import { StreamService } from "@/lib/services/stream-service";
import { z } from "zod";

const approveStreamSchema = z.object({
  submissionId: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
  rejectionReason: z.string().optional(),
});

const streamWallSchema = z.object({
  streamId: z.string().uuid(),
  action: z.enum(["add", "remove"]),
  position: z.number().optional(),
});

export async function GET(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    switch (type) {
      case "pending":
        const pendingSubmissions = await StreamService.getPendingSubmissions();
        return NextResponse.json({
          success: true,
          submissions: pendingSubmissions,
        });

      case "approved":
        const approvedStreams = await StreamService.getApprovedStreams();
        return NextResponse.json({
          success: true,
          streams: approvedStreams,
        });

      case "stream-wall":
        const streamWallStreams = await StreamService.getStreamWallStreams();
        return NextResponse.json({
          success: true,
          streams: streamWallStreams,
        });

      default:
        return NextResponse.json(
          { success: false, error: "Invalid type parameter" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Error getting admin streams:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to get streams",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // TODO: Implement Stack Auth validation
    // For now, allow all requests (development only)

    const body = await request.json();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    switch (action) {
      case "review":
        const reviewData = approveStreamSchema.parse(body);

        if (reviewData.action === "approve") {
          const stream = await StreamService.approveSubmission(
            reviewData.submissionId
          );
          return NextResponse.json({
            success: true,
            stream,
            message: "Stream approved successfully",
          });
        } else {
          if (!reviewData.rejectionReason) {
            return NextResponse.json(
              { success: false, error: "Rejection reason is required" },
              { status: 400 }
            );
          }

          await StreamService.rejectSubmission(
            reviewData.submissionId,
            reviewData.rejectionReason
          );

          return NextResponse.json({
            success: true,
            message: "Stream rejected successfully",
          });
        }

      case "stream-wall":
        const wallData = streamWallSchema.parse(body);

        if (wallData.action === "add") {
          const stream = await StreamService.addToStreamWall(wallData.streamId);
          return NextResponse.json({
            success: true,
            stream,
            message: "Stream added to wall successfully",
          });
        } else {
          const stream = await StreamService.removeFromStreamWall(
            wallData.streamId
          );
          return NextResponse.json({
            success: true,
            stream,
            message: "Stream removed from wall successfully",
          });
        }

      default:
        return NextResponse.json(
          { success: false, error: "Invalid action parameter" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Error processing admin stream action:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid input data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to process action",
      },
      { status: 500 }
    );
  }
}
