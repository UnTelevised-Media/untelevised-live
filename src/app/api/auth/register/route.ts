import { NextRequest, NextResponse } from "next/server";
import { NeonAuthService } from "@/lib/auth/neon-auth";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be less than 20 characters"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  displayName: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input
    const validationResult = registerSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid input data",
          errors: validationResult.error.errors,
        },
        { status: 400 }
      );
    }

    const { email, username, password, displayName } = validationResult.data;

    // Register user
    const newUser = await NeonAuthService.register({
      email,
      username,
      password,
      displayName,
    });

    // Return success response (user will need to login separately)
    const response = NextResponse.json({
      success: true,
      message: "Registration successful. Please log in.",
      user: {
        id: newUser.id,
        email: newUser.email,
        username: newUser.username,
        displayName: newUser.displayName,
        role: newUser.role,
      },
    });

    return response;
  } catch (error) {
    console.error("Registration API error:", error);

    // Handle specific registration errors
    if (error instanceof Error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
