/**
 * Cloudflare Pages Function for Admin Users API
 * Handles GET /api/admin/users
 * Requires admin authentication
 */

import { requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface User {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  role: "viewer" | "moderator" | "admin";
  permissions: string[];
  isGuest: boolean;
  passwordHash?: string;
  createdAt: string;
  lastActiveAt: string;
}

interface UserListItem {
  id: string;
  username: string;
  email?: string;
  displayName: string;
  role: "viewer" | "moderator" | "admin";
  isGuest: boolean;
  createdAt: string;
  lastActiveAt: string;
}

// Helper functions
function createSuccessResponse(data: any) {
  return new Response(
    JSON.stringify({
      success: true,
      ...data,
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

function createErrorResponse(error: string, details?: any, status = 400) {
  return new Response(
    JSON.stringify({
      success: false,
      error,
      details,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    }
  );
}

// Get all users from KV storage
async function getAllUsers(kv: KVNamespace): Promise<UserListItem[]> {
  try {
    const users: UserListItem[] = [];
    
    // List all user keys
    const userKeys = await kv.list({ prefix: "user:" });
    
    for (const key of userKeys.keys) {
      // Skip username and email mapping keys
      if (key.name.includes(":username:") || key.name.includes(":email:")) {
        continue;
      }
      
      try {
        const userData = await kv.get(key.name);
        if (userData) {
          const user = JSON.parse(userData) as User;
          
          // Remove sensitive data
          const userListItem: UserListItem = {
            id: user.id,
            username: user.username,
            email: user.email,
            displayName: user.displayName,
            role: user.role,
            isGuest: user.isGuest,
            createdAt: user.createdAt,
            lastActiveAt: user.lastActiveAt,
          };
          
          users.push(userListItem);
        }
      } catch (error) {
        console.error(`Error parsing user data for key ${key.name}:`, error);
        // Skip invalid user data
      }
    }
    
    // Also get guest users
    const guestKeys = await kv.list({ prefix: "guest:" });
    
    for (const key of guestKeys.keys) {
      // Skip token mapping keys
      if (key.name.includes(":token:")) {
        continue;
      }
      
      try {
        const guestData = await kv.get(key.name);
        if (guestData) {
          const guest = JSON.parse(guestData);
          
          const guestUser: UserListItem = {
            id: guest.id,
            username: `guest_${guest.id.split('_')[1]}`,
            displayName: guest.displayName,
            role: "viewer",
            isGuest: true,
            createdAt: guest.createdAt,
            lastActiveAt: guest.lastActive || guest.createdAt,
          };
          
          users.push(guestUser);
        }
      } catch (error) {
        console.error(`Error parsing guest data for key ${key.name}:`, error);
        // Skip invalid guest data
      }
    }
    
    // Sort by last active time (most recent first)
    users.sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());
    
    return users;
  } catch (error) {
    console.error("Error getting all users:", error);
    return [];
  }
}

// GET /api/admin/users - Get all users (admin only)
export async function onRequestGet(context: { request: Request; env: Env }) {
  const { request, env } = context;

  // Require user role assignment permission
  const authResult = await requirePermission("user.role.assign")(request, env);
  if (!authResult.success) {
    return authResult.response;
  }

  try {
    const users = await getAllUsers(env.CACHE);

    // Log analytics event
    try {
      await env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["admin_users_viewed", authResult.auth.user.id],
        doubles: [Date.now()],
        indexes: ["admin"],
      });
    } catch (analyticsError) {
      console.error("Failed to log analytics:", analyticsError);
      // Don't fail the request if analytics fails
    }

    return createSuccessResponse({
      users,
      count: users.length,
      message: "Users retrieved successfully",
    });
  } catch (error) {
    console.error("Error getting users:", error);
    return createErrorResponse(
      "Failed to retrieve users",
      error instanceof Error ? error.message : "Unknown error",
      500
    );
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
