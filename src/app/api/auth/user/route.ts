import { NextRequest, NextResponse } from "next/server";
import { validateUserFromRequest } from "@/lib/auth/jwt-validation";

export async function GET(request: NextRequest) {
  try {
    // Validate user from request
    const user = await validateUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Check if user has admin privileges using the same logic as middleware
    const isAdmin =
      user.email?.includes("admin") ||
      user.email?.endsWith("@admin.com") ||
      user.sub?.includes("admin");

    const userData = {
      id: user.sub,
      email: user.email,
      name: user.name || user.email,
      role: isAdmin ? "admin" : "user",
      isAuthenticated: true,
    };

    return NextResponse.json({
      success: true,
      user: userData,
    });
  } catch (error) {
    console.error("Error fetching user data:", error);
    return NextResponse.json(
      { error: "Failed to fetch user data" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Validate user from request
    const user = await validateUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { role } = body;

    // Only allow setting admin role for specific users
    // In a real implementation, you'd update the database
    if (role === "admin") {
      const isAllowedAdmin =
        user.email?.includes("admin") ||
        user.email?.endsWith("@admin.com") ||
        user.sub?.includes("admin");

      if (!isAllowedAdmin) {
        return NextResponse.json(
          { error: "Not authorized to set admin role" },
          { status: 403 }
        );
      }
    }

    // For demo purposes, we'll just return success
    // In a real implementation, you'd update the user role in the database
    const userData = {
      id: user.sub,
      email: user.email,
      name: user.name || user.email,
      role: role || "user",
      isAuthenticated: true,
    };

    return NextResponse.json({
      success: true,
      user: userData,
      message: "User role updated successfully",
    });
  } catch (error) {
    console.error("Error updating user role:", error);
    return NextResponse.json(
      { error: "Failed to update user role" },
      { status: 500 }
    );
  }
}
