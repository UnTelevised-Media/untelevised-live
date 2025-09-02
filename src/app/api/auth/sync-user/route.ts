import { NextRequest, NextResponse } from "next/server";
import { UserService } from "@/lib/services/user-service";
import { validateUserFromRequest } from "@/lib/auth/jwt-validation";

export async function POST(request: NextRequest) {
  try {
    // Validate the user from the JWT token
    const stackUser = await validateUserFromRequest(request);

    if (!stackUser) {
      return NextResponse.json(
        { success: false, error: "Invalid or missing authentication token" },
        { status: 401 }
      );
    }

    // Sync user with our database
    const user = await UserService.syncUserFromStackAuth(stackUser);

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Error syncing user:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to sync user",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get auth token from cookie
    const authToken = request.cookies.get("auth-token")?.value;

    if (!authToken) {
      return NextResponse.json(
        {
          success: false,
          error: "No authentication token found",
        },
        { status: 401 }
      );
    }

    // Validate session and get user
    const { AuthService } = await import("@/lib/auth/auth-service");
    const user = await AuthService.validateSession(authToken);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired session",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        avatar: user.avatar,
        permissions: user.permissions,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    console.error("Error getting user:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to get user",
      },
      { status: 500 }
    );
  }
}
