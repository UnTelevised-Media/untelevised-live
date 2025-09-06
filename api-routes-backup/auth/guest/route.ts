import { NextRequest, NextResponse } from "next/server";
import { GuestModeManager } from "@/lib/auth/guest-mode";
import { z } from "zod";

// Validation schemas
const CreateGuestSchema = z.object({
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(50, "Display name too long")
    .regex(/^[a-zA-Z0-9\s\-_]+$/, "Display name contains invalid characters"),
});

const ValidateGuestSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

// Mock environment for development
const mockEnv = {
  CACHE: {
    get: async (key: string) => {
      // Mock implementation - in production this would be Cloudflare KV
      const stored = globalThis.__mockKV?.get(key);
      return stored ?? null;
    },
    put: async (key: string, value: string, _options?: unknown) => {
      // Mock implementation
      globalThis.__mockKV ??= new Map();
      globalThis.__mockKV.set(key, value);
    },
    delete: async (key: string) => {
      globalThis.__mockKV?.delete(key);
    },
    list: async () => ({ keys: [], list_complete: true, cursor: "" }),
    getWithMetadata: async (key: string) => ({
      value: globalThis.__mockKV?.get(key) ?? null,
      metadata: null,
    }),
  } as unknown as KVNamespace,
  STORAGE: {} as R2Bucket,
  ANALYTICS: {} as AnalyticsEngineDataset,
};

// Declare global mock KV for development
declare global {
  var __mockKV: Map<string, string> | undefined;
}

/**
 * POST /api/auth/guest - Create a new guest session
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = CreateGuestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request data",
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const { displayName } = validation.data;

    // Get client information
    const ipAddress =
      request.headers.get("x-forwarded-for") ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const userAgent = request.headers.get("user-agent") ?? "unknown";

    // Create guest session
    const guestManager = new GuestModeManager(mockEnv);
    const guestUser = await guestManager.createGuestSession(displayName, {
      ipAddress,
      userAgent,
      expirationHours: 24,
    });

    // Convert to user info format
    const userInfo = guestManager.guestToUserInfo(guestUser);

    return NextResponse.json({
      success: true,
      user: guestUser,
      userInfo,
      token: guestUser.token,
      expiresAt: guestUser.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Guest session creation failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create guest session",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/guest?token=... - Validate guest session
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: "Token parameter is required",
        },
        { status: 400 }
      );
    }

    const validation = ValidateGuestSchema.safeParse({ token });
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid token format",
        },
        { status: 400 }
      );
    }

    // Validate guest session
    const guestManager = new GuestModeManager(mockEnv);
    const guestUser = await guestManager.validateGuestSession(token);

    if (!guestUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired guest session",
        },
        { status: 401 }
      );
    }

    // Convert to user info format
    const userInfo = guestManager.guestToUserInfo(guestUser);

    return NextResponse.json({
      success: true,
      user: guestUser,
      userInfo,
      valid: true,
      expiresAt: guestUser.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Guest session validation failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to validate guest session",
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/auth/guest - Extend guest session
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, additionalHours = 24 } = body as {
      token: string;
      additionalHours?: number;
    };

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: "Token is required",
        },
        { status: 400 }
      );
    }

    // First validate the session exists
    const guestManager = new GuestModeManager(mockEnv);
    const guestUser = await guestManager.validateGuestSession(token);

    if (!guestUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired guest session",
        },
        { status: 401 }
      );
    }

    // Extend the session
    const extended = await guestManager.extendGuestSession(
      guestUser.id,
      additionalHours
    );

    if (!extended) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to extend session",
        },
        { status: 500 }
      );
    }

    // Get updated session info
    const updatedGuest = await guestManager.validateGuestSession(token);

    return NextResponse.json({
      success: true,
      user: updatedGuest,
      extended: true,
      expiresAt: updatedGuest?.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Guest session extension failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to extend guest session",
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/auth/guest - End guest session
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: "Token parameter is required",
        },
        { status: 400 }
      );
    }

    // Validate and get guest session
    const guestManager = new GuestModeManager(mockEnv);
    const guestUser = await guestManager.validateGuestSession(token);

    if (!guestUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired guest session",
        },
        { status: 401 }
      );
    }

    // Clean up the session (this is a simplified cleanup)
    // In a real implementation, you'd call a cleanup method
    await mockEnv.CACHE.delete(`guest:session:${guestUser.id}`);
    await mockEnv.CACHE.delete(`guest:token:${token}`);

    return NextResponse.json({
      success: true,
      message: "Guest session ended",
    });
  } catch (error) {
    console.error("Guest session deletion failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to end guest session",
      },
      { status: 500 }
    );
  }
}
