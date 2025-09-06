import { NextRequest, NextResponse } from "next/server";
import { GuestModeManager } from "@/lib/auth/guest-mode";
import { z } from "zod";

// Validation schema for guest upgrade
const UpgradeGuestSchema = z.object({
  guestId: z.string().min(1, "Guest ID is required"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username too long")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username contains invalid characters"),
  email: z.string().email("Invalid email address").optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase, and number"
    ),
});

// Mock environment for development
const mockEnv = {
  CACHE: {
    get: async (key: string) => {
      const stored = globalThis.__mockKV?.get(key);
      return stored ?? null;
    },
    put: async (key: string, value: string, _options?: unknown) => {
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

/**
 * POST /api/auth/upgrade - Upgrade guest account to full user
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = UpgradeGuestSchema.safeParse(body);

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

    const { guestId, username, email, password } = validation.data;

    // Initialize guest manager
    const guestManager = new GuestModeManager(mockEnv);

    // Check if username is already taken (mock implementation)
    const existingUser = await checkUsernameAvailability(username);
    if (!existingUser.available) {
      return NextResponse.json(
        {
          success: false,
          error: "Username is already taken",
          field: "username",
        },
        { status: 409 }
      );
    }

    // Check email if provided
    if (email) {
      const existingEmail = await checkEmailAvailability(email);
      if (!existingEmail.available) {
        return NextResponse.json(
          {
            success: false,
            error: "Email is already registered",
            field: "email",
          },
          { status: 409 }
        );
      }
    }

    // Attempt to upgrade the guest account
    const upgradeResult = await guestManager.upgradeGuestToUser(guestId, {
      username,
      email,
      password,
    });

    if (!upgradeResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: upgradeResult.error ?? "Upgrade failed",
        },
        { status: 400 }
      );
    }

    // Create the new user account (mock implementation)
    const newUser = await createUserAccount({
      id: upgradeResult.userId!,
      username,
      email,
      password,
      displayName: username, // Use username as display name initially
    });

    // Generate access token for the new user
    const accessToken = generateAccessToken(newUser.id);

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        displayName: newUser.displayName,
        role: "viewer",
        permissions: ["chat.send"],
        isGuest: false,
        createdAt: newUser.createdAt,
      },
      token: accessToken,
      message: "Account upgraded successfully",
    });
  } catch (error) {
    console.error("Guest upgrade failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to upgrade guest account",
      },
      { status: 500 }
    );
  }
}

// Mock helper functions (in production, these would integrate with your user system)

async function checkUsernameAvailability(
  username: string
): Promise<{ available: boolean }> {
  // Mock implementation - always return available for demo
  // In production, this would check your user database
  const reservedUsernames = [
    "admin",
    "moderator",
    "system",
    "guest",
    "anonymous",
  ];

  if (reservedUsernames.includes(username.toLowerCase())) {
    return { available: false };
  }

  // Simulate database check
  return { available: true };
}

async function checkEmailAvailability(
  _email: string
): Promise<{ available: boolean }> {
  // Mock implementation - always return available for demo
  // In production, this would check your user database
  return { available: true };
}

interface CreateUserData {
  id: string;
  username: string;
  email?: string;
  password: string;
  displayName: string;
}

interface CreatedUser {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  createdAt: Date;
}

async function createUserAccount(
  userData: CreateUserData
): Promise<CreatedUser> {
  // Mock implementation - in production, this would:
  // 1. Hash the password
  // 2. Store user in database
  // 3. Set up user preferences
  // 4. Send welcome email
  // 5. Log the account creation

  await hashPassword(userData.password);

  // Simulate user creation
  const newUser: CreatedUser = {
    id: userData.id,
    username: userData.username,
    email: userData.email,
    displayName: userData.displayName,
    createdAt: new Date(),
  };

  // In production, save to database here
  console.warn("Created new user account:", {
    id: newUser.id,
    username: newUser.username,
    email: newUser.email,
  });

  return newUser;
}

async function hashPassword(password: string): Promise<string> {
  // Mock implementation - in production, use bcrypt or similar
  // This is just for demo purposes
  return `hashed_${password}`;
}

function generateAccessToken(userId: string): string {
  // Mock implementation - in production, use JWT or similar
  // This is just for demo purposes
  const token = `token_${userId}_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  return token;
}

/**
 * GET /api/auth/upgrade/check - Check if username/email is available
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username");
    const email = searchParams.get("email");

    if (!username && !email) {
      return NextResponse.json(
        {
          success: false,
          error: "Username or email parameter is required",
        },
        { status: 400 }
      );
    }

    const result: {
      username?: { available: boolean };
      email?: { available: boolean };
    } = {};

    if (username) {
      result.username = await checkUsernameAvailability(username);
    }

    if (email) {
      result.email = await checkEmailAvailability(email);
    }

    return NextResponse.json({
      success: true,
      availability: result,
    });
  } catch (error) {
    console.error("Availability check failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to check availability",
      },
      { status: 500 }
    );
  }
}
