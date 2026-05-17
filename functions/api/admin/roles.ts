/**
 * Cloudflare Pages Function for User Role Management API
 * Handles POST /api/admin/roles - Promote/demote users between roles
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { authenticate, requirePermission } from "../../lib/auth-middleware";

interface Env {
  CACHE: KVNamespace;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

interface RoleChangeRequest {
  userId: string;
  newRole: UserRole;
  reason?: string;
}

type UserRole = "viewer" | "trusted" | "curator" | "moderator" | "streamer" | "admin" | "owner";

interface User {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: UserRole;
  permissions: string[];
  createdAt: string;
  lastActiveAt: string;
  isGuest: boolean;
}

// Role hierarchy and permissions mapping
const ROLE_HIERARCHY: Record<UserRole, number> = {
  viewer: 1,
  trusted: 2,
  curator: 3,
  moderator: 4,
  streamer: 5,
  admin: 6,
  owner: 7
};

const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  viewer: [
    "chat.send",
    "stream.view",
    "reaction.add"
  ],
  trusted: [
    "chat.send",
    "stream.view",
    "stream.suggest",
    "stream.vote",
    "reaction.add"
  ],
  curator: [
    "chat.send",
    "stream.view",
    "stream.suggest",
    "stream.vote",
    "stream.create",
    "reaction.add"
  ],
  moderator: [
    "chat.send",
    "chat.moderate",
    "chat.delete",
    "chat.timeout",
    "chat.ban",
    "chat.slowmode",
    "stream.view",
    "stream.suggest",
    "stream.vote",
    "user.timeout",
    "user.kick",
    "user.ban",
    "user.profile.moderate",
    "user.history.view",
    "moderation.log.view",
    "reaction.add"
  ],
  streamer: [
    "chat.send",
    "chat.moderate",
    "stream.view",
    "stream.create",
    "stream.manage",
    "stream.suggest",
    "stream.vote",
    "user.timeout",
    "user.kick",
    "announcement.suggest",
    "reaction.add"
  ],
  admin: [
    "chat.send",
    "chat.moderate",
    "chat.delete",
    "chat.timeout",
    "chat.ban",
    "chat.slowmode",
    "chat.filter.manage",
    "stream.view",
    "stream.create",
    "stream.manage",
    "stream.suggest",
    "stream.vote",
    "user.ban",
    "user.kick",
    "user.timeout",
    "user.role.assign",
    "user.profile.moderate",
    "user.history.view",
    "moderation.log.view",
    "moderation.appeals.manage",
    "admin.access",
    "video.mode.switch",
    "video.layout.manage",
    "video.streams.assign",
    "layout.create",
    "announcement.manage",
    "settings.manage",
    "reaction.add"
  ],
  owner: [
    "chat.send",
    "chat.moderate",
    "chat.delete",
    "chat.timeout",
    "chat.ban",
    "chat.slowmode",
    "chat.filter.manage",
    "stream.view",
    "stream.create",
    "stream.manage",
    "stream.suggest",
    "stream.vote",
    "user.ban",
    "user.kick",
    "user.timeout",
    "user.role.assign",
    "user.profile.moderate",
    "user.history.view",
    "moderation.log.view",
    "moderation.appeals.manage",
    "admin.access",
    "video.mode.switch",
    "video.layout.manage",
    "video.streams.assign",
    "video.composite.control",
    "layout.create",
    "announcement.manage",
    "settings.manage",
    "reaction.add"
  ]
};

// Helper functions
async function getUserById(cache: KVNamespace, userId: string): Promise<User | null> {
  const userData = await cache.get(`user:${userId}`);
  return userData ? JSON.parse(userData) : null;
}

async function updateUser(cache: KVNamespace, user: User): Promise<void> {
  await cache.put(`user:${user.id}`, JSON.stringify(user));
}

function canAssignRole(assignerRole: UserRole, targetCurrentRole: UserRole, targetNewRole: UserRole): boolean {
  const assignerLevel = ROLE_HIERARCHY[assignerRole];
  const targetCurrentLevel = ROLE_HIERARCHY[targetCurrentRole];
  const targetNewLevel = ROLE_HIERARCHY[targetNewRole];

  // Can't assign roles to users with equal or higher hierarchy level
  if (targetCurrentLevel >= assignerLevel) {
    return false;
  }

  // Can't assign roles equal or higher than your own
  if (targetNewLevel >= assignerLevel) {
    return false;
  }

  return true;
}

async function logRoleChange(
  cache: KVNamespace,
  userId: string,
  oldRole: UserRole,
  newRole: UserRole,
  assignerId: string,
  reason?: string
): Promise<void> {
  const roleChangeAction = {
    id: `role_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
    type: ROLE_HIERARCHY[newRole] > ROLE_HIERARCHY[oldRole] ? "role.promote" : "role.demote",
    targetType: "user",
    targetId: userId,
    moderatorId: assignerId,
    moderatorUsername: "admin", // Will be updated with actual username
    reason: reason ?? `Role changed from ${oldRole} to ${newRole}`,
    timestamp: new Date().toISOString(),
    metadata: {
      oldRole,
      newRole,
      oldPermissions: ROLE_PERMISSIONS[oldRole],
      newPermissions: ROLE_PERMISSIONS[newRole]
    }
  };

  // Add to moderation log
  const logData = await cache.get("moderation:log");
  const log = logData ? JSON.parse(logData) : [];
  log.unshift(roleChangeAction);
  
  // Keep only last 1000 actions
  if (log.length > 1000) {
    log.splice(1000);
  }
  
  await cache.put("moderation:log", JSON.stringify(log));
}

// POST /api/admin/roles - Change user role
export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("user.role.assign")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    const { user: assigner } = authResult.auth;
    const body = (await context.request.json()) as RoleChangeRequest;

    // Validate request
    if (!body.userId || !body.newRole) {
      return createErrorResponse(
        "Missing required fields: userId, newRole",
        null,
        400
      );
    }

    // Validate role
    if (!Object.keys(ROLE_HIERARCHY).includes(body.newRole)) {
      return createErrorResponse(
        "Invalid role",
        { validRoles: Object.keys(ROLE_HIERARCHY) },
        400
      );
    }

    // Get target user
    const targetUser = await getUserById(context.env.CACHE, body.userId);
    if (!targetUser) {
      return createErrorResponse("User not found", null, 404);
    }

    // Check if assigner can assign this role
    if (!canAssignRole(assigner.role as UserRole, targetUser.role, body.newRole)) {
      return createErrorResponse(
        "Insufficient permissions to assign this role",
        {
          assignerRole: assigner.role,
          targetCurrentRole: targetUser.role,
          targetNewRole: body.newRole,
          reason: "Cannot assign roles to users with equal or higher hierarchy level, or assign roles equal or higher than your own"
        },
        403
      );
    }

    // Prevent self-demotion for owners and admins
    if (assigner.id === targetUser.id && ROLE_HIERARCHY[body.newRole] < ROLE_HIERARCHY[targetUser.role]) {
      return createErrorResponse(
        "Cannot demote yourself",
        null,
        403
      );
    }

    const oldRole = targetUser.role;

    // Update user role and permissions
    targetUser.role = body.newRole;
    targetUser.permissions = ROLE_PERMISSIONS[body.newRole];
    targetUser.lastActiveAt = new Date().toISOString();

    // Save updated user
    await updateUser(context.env.CACHE, targetUser);

    // Log the role change
    await logRoleChange(
      context.env.CACHE,
      targetUser.id,
      oldRole,
      body.newRole,
      assigner.id,
      body.reason
    );

    // Log analytics event
    try {
      await context.env["UNTELEVISED-LIVE"].writeDataPoint({
        blobs: ["user_role_changed", oldRole, body.newRole],
        doubles: [Date.now()],
        indexes: ["admin", "roles"],
      });
    } catch (analyticsError) {
      console.warn("Failed to log analytics:", analyticsError);
    }

    return createSuccessResponse(
      {
        userId: targetUser.id,
        username: targetUser.username,
        oldRole,
        newRole: body.newRole,
        newPermissions: targetUser.permissions,
        assignedBy: assigner.username,
        reason: body.reason,
        timestamp: new Date().toISOString()
      },
      `User role changed from ${oldRole} to ${body.newRole}`
    );
  } catch (error) {
    console.error("Error changing user role:", error);
    return createErrorResponse(
      "Failed to change user role",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

// GET /api/admin/roles - Get role hierarchy and permissions info
export async function onRequestGet(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  try {
    // Authenticate and check permissions
    const authResult = await requirePermission("user.role.assign")(
      context.request,
      context.env
    );

    if (!authResult.success) {
      return authResult.response;
    }

    return createSuccessResponse({
      roleHierarchy: ROLE_HIERARCHY,
      rolePermissions: ROLE_PERMISSIONS,
      availableRoles: Object.keys(ROLE_HIERARCHY)
    });
  } catch (error) {
    console.error("Error fetching role information:", error);
    return createErrorResponse("Failed to fetch role information");
  }
}
