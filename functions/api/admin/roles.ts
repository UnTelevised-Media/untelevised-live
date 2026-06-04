/**
 * GET  /api/admin/roles – role hierarchy info
 * POST /api/admin/roles – assign role to user
 */

import { createSuccessResponse, createErrorResponse } from "../../lib/response-helpers";
import { requirePermission } from "../../lib/auth-middleware";
import { getUserById, updateUser, insertModerationAction } from "../../lib/db";

interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  JWT_SECRET: string;
  "UNTELEVISED-LIVE": AnalyticsEngineDataset;
}

type UserRole = "viewer" | "trusted" | "curator" | "moderator" | "streamer" | "admin" | "owner";

const ROLE_HIERARCHY: Record<UserRole, number> = { viewer: 1, trusted: 2, curator: 3, moderator: 4, streamer: 5, admin: 6, owner: 7 };

const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  viewer:    ["chat.send","stream.view","reaction.add"],
  trusted:   ["chat.send","stream.view","stream.suggest","stream.vote","reaction.add"],
  curator:   ["chat.send","stream.view","stream.suggest","stream.vote","stream.create","reaction.add"],
  moderator: ["chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode","stream.view","stream.suggest","stream.vote","user.timeout","user.kick","user.ban","user.profile.moderate","user.history.view","moderation.log.view","reaction.add"],
  streamer:  ["chat.send","chat.moderate","stream.view","stream.create","stream.manage","stream.suggest","stream.vote","user.timeout","user.kick","announcement.suggest","reaction.add"],
  admin:     ["chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode","chat.filter.manage","stream.view","stream.create","stream.manage","stream.suggest","stream.vote","user.ban","user.kick","user.timeout","user.role.assign","user.profile.moderate","user.history.view","moderation.log.view","moderation.appeals.manage","admin.access","video.mode.switch","video.layout.manage","video.streams.assign","layout.create","announcement.manage","settings.manage","reaction.add"],
  owner:     ["chat.send","chat.moderate","chat.delete","chat.timeout","chat.ban","chat.slowmode","chat.filter.manage","stream.view","stream.create","stream.manage","stream.suggest","stream.vote","user.ban","user.kick","user.timeout","user.role.assign","user.profile.moderate","user.history.view","moderation.log.view","moderation.appeals.manage","admin.access","video.mode.switch","video.layout.manage","video.streams.assign","video.composite.control","layout.create","announcement.manage","settings.manage","reaction.add"],
};

function canAssign(assignerRole: UserRole, currentRole: UserRole, newRole: UserRole): boolean {
  return ROLE_HIERARCHY[currentRole] < ROLE_HIERARCHY[assignerRole] && ROLE_HIERARCHY[newRole] < ROLE_HIERARCHY[assignerRole];
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const auth = await requirePermission("user.role.assign")(context.request, context.env);
  if (!auth.success) return auth.response;

  try {
    const { user: assigner } = auth.auth;
    const body = await context.request.json() as { userId?: string; newRole?: UserRole; reason?: string };
    if (!body.userId || !body.newRole) return createErrorResponse("Missing required fields: userId, newRole", null, 400);
    if (!Object.keys(ROLE_HIERARCHY).includes(body.newRole)) return createErrorResponse("Invalid role", { validRoles: Object.keys(ROLE_HIERARCHY) }, 400);

    const target = await getUserById(context.env.DB, body.userId);
    if (!target) return createErrorResponse("User not found", null, 404);

    if (!canAssign(assigner.role as UserRole, target.role as UserRole, body.newRole)) {
      return createErrorResponse("Insufficient permissions to assign this role", { assignerRole: assigner.role, targetCurrentRole: target.role, targetNewRole: body.newRole }, 403);
    }
    if (assigner.id === target.id && ROLE_HIERARCHY[body.newRole] < ROLE_HIERARCHY[target.role as UserRole]) {
      return createErrorResponse("Cannot demote yourself", null, 403);
    }

    const oldRole = target.role;
    const newPermissions = ROLE_PERMISSIONS[body.newRole];
    const now = new Date().toISOString();

    await updateUser(context.env.DB, body.userId, { role: body.newRole, permissions: JSON.stringify(newPermissions), last_active_at: now });

    await insertModerationAction(context.env.DB, {
      id: `role_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type: ROLE_HIERARCHY[body.newRole] > ROLE_HIERARCHY[oldRole as UserRole] ? "role.promote" : "role.demote",
      target_type: "user",
      target_id: body.userId,
      moderator_id: assigner.id,
      moderator_username: assigner.username,
      reason: body.reason ?? `Role changed from ${oldRole} to ${body.newRole}`,
      metadata: { oldRole, newRole: body.newRole },
    });

    try { await context.env["UNTELEVISED-LIVE"].writeDataPoint({ blobs: ["user_role_changed", oldRole, body.newRole], doubles: [Date.now()], indexes: ["admin", "roles"] }); } catch { /* non-fatal */ }

    return createSuccessResponse({ userId: body.userId, username: target.username, oldRole, newRole: body.newRole, newPermissions, assignedBy: assigner.username, reason: body.reason, timestamp: now }, `User role changed from ${oldRole} to ${body.newRole}`);
  } catch (error) {
    console.error("Role change error:", error);
    return createErrorResponse("Failed to change user role", error instanceof Error ? error.message : "Unknown error");
  }
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  const auth = await requirePermission("user.role.assign")(context.request, context.env);
  if (!auth.success) return auth.response;
  return createSuccessResponse({ roleHierarchy: ROLE_HIERARCHY, rolePermissions: ROLE_PERMISSIONS, availableRoles: Object.keys(ROLE_HIERARCHY) });
}
