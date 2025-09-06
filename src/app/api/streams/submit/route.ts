import { NextRequest, NextResponse } from "next/server";
import { StreamService } from "@/lib/services/stream-service";
import {
  validateRequestBody,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/validation/utils";
import { StreamSubmissionSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  try {
    // Validate authentication
    // Using simple authentication for development
    // For now, allow anonymous submissions (development only)
    const userId = "anonymous";

    // Parse and validate request body
    const validation = await validateRequestBody(
      request,
      StreamSubmissionSchema
    );
    if ("error" in validation) {
      return validation.error;
    }

    const validatedData = validation.data;

    // Submit stream
    const submissionData = {
      ...validatedData,
      originalUrl: validatedData.url, // Add the required originalUrl field
      submittedBy: userId,
    };
    const submission = await StreamService.submitStream(submissionData);

    return createSuccessResponse({ submission }, "Stream submitted for review");
  } catch (error) {
    console.error("Error submitting stream:", error);
    return createErrorResponse(
      error instanceof Error ? error.message : "Failed to submit stream"
    );
  }
}

export async function GET(_request: NextRequest) {
  try {
    // Using simple authentication for development
    // For now, return empty submissions (development only)
    const submissions: unknown[] = [];

    return NextResponse.json({
      success: true,
      submissions,
    });
  } catch (error) {
    console.error("Error getting user submissions:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to get submissions",
      },
      { status: 500 }
    );
  }
}
