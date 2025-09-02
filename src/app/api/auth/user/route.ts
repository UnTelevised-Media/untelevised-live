import { NextRequest, NextResponse } from "next/server";
import { validateUserFromRequest } from "@/lib/auth/jwt-validation";
import { NeonAuthService } from "@/lib/auth/neon-auth";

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

    // Get full user data from database
    const fullUser = await NeonAuthService.getUserById(user.id);

    if (!fullUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userData = {
      id: fullUser.id,
      email: fullUser.email,
      username: fullUser.username,
      displayName: fullUser.displayName,
      role: fullUser.role,
      permissions: fullUser.permissions || [],
      avatar: fullUser.avatar,
      preferences: fullUser.preferences,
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
    const { role, permissions } = body;

    // Check if current user is admin (only admins can update roles)
    if (user.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required to update user roles" },
        { status: 403 }
      );
    }

    // Update user role and/or permissions in database
    let updatedUser;
    if (role) {
      updatedUser = await NeonAuthService.updateUserRole(user.id, role);
    }
    if (permissions) {
      updatedUser = await NeonAuthService.updateUserPermissions(
        user.id,
        permissions
      );
    }

    if (!updatedUser) {
      return NextResponse.json(
        { error: "Failed to update user" },
        { status: 500 }
      );
    }

    const userData = {
      id: updatedUser.id,
      email: updatedUser.email,
      username: updatedUser.username,
      displayName: updatedUser.displayName,
      role: updatedUser.role,
      permissions: updatedUser.permissions || [],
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
