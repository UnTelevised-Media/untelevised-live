import { User } from "@/types";

/**
 * Collaborative Role Management System
 *
 * Provides multiple moderator roles and collaborative stream curation
 * with fine-grained permission control.
 */

export interface CollaborativeRole {
  id: string;
  name: string;
  displayName: string;
  description: string;
  permissions: string[]; // Use string array instead of Permission[]
  priority: number; // Higher number = higher priority
  color: string;
  isDefault: boolean;
  canAssignRoles: boolean;
  maxUsers?: number; // Optional limit on users with this role
}

export interface RoleAssignment {
  userId: string;
  roleId: string;
  assignedBy: string;
  assignedAt: Date;
  expiresAt?: Date;
  reason?: string;
}

export interface CollaborationSession {
  id: string;
  name: string;
  description: string;
  createdBy: string;
  createdAt: Date;
  participants: string[]; // User IDs
  permissions: CollaborationPermissions;
  status: "active" | "paused" | "completed";
}

export interface CollaborationPermissions {
  canInviteUsers: boolean;
  canManageStreams: boolean;
  canModerateChat: boolean;
  canCreatePolls: boolean;
  canManageLayout: boolean;
  requireApproval: boolean;
}

export class RoleManager {
  private static readonly DEFAULT_ROLES: CollaborativeRole[] = [
    {
      id: "owner",
      name: "owner",
      displayName: "Owner",
      description: "Full platform control",
      permissions: [
        "admin.access",
        "user.ban",
        "user.kick",
        "user.role.assign",
        "video.mode.switch",
        "stream.manage",
        "chat.moderate",
        "announcement.manage",
        "settings.manage",
      ],
      priority: 1000,
      color: "#dc2626",
      isDefault: false,
      canAssignRoles: true,
    },
    {
      id: "admin",
      name: "admin",
      displayName: "Administrator",
      description: "Platform administration",
      permissions: [
        "admin.access",
        "user.kick",
        "user.role.assign",
        "video.mode.switch",
        "stream.manage",
        "chat.moderate",
        "announcement.manage",
      ],
      priority: 900,
      color: "#dc2626",
      isDefault: false,
      canAssignRoles: true,
      maxUsers: 5,
    },
    {
      id: "moderator",
      name: "moderator",
      displayName: "Moderator",
      description: "Chat and content moderation",
      permissions: [
        "user.kick",
        "chat.moderate",
        "stream.suggest",
        "announcement.suggest",
      ],
      priority: 800,
      color: "#16a34a",
      isDefault: false,
      canAssignRoles: false,
      maxUsers: 10,
    },
    {
      id: "curator",
      name: "curator",
      displayName: "Stream Curator",
      description: "Stream selection and curation",
      permissions: [
        "stream.suggest",
        "stream.vote",
        "layout.suggest",
        "chat.send",
      ],
      priority: 700,
      color: "#2563eb",
      isDefault: false,
      canAssignRoles: false,
      maxUsers: 20,
    },
    {
      id: "trusted",
      name: "trusted",
      displayName: "Trusted User",
      description: "Trusted community member",
      permissions: [
        "chat.send",
        "stream.suggest",
        "stream.vote",
        "reaction.add",
      ],
      priority: 600,
      color: "#7c3aed",
      isDefault: false,
      canAssignRoles: false,
    },
    {
      id: "viewer",
      name: "viewer",
      displayName: "Viewer",
      description: "Basic viewing and chat",
      permissions: ["chat.send", "reaction.add"],
      priority: 100,
      color: "#6b7280",
      isDefault: true,
      canAssignRoles: false,
    },
  ];

  /**
   * Get all available roles
   */
  static getRoles(): CollaborativeRole[] {
    return [...this.DEFAULT_ROLES];
  }

  /**
   * Get role by ID
   */
  static getRole(roleId: string): CollaborativeRole | null {
    return this.DEFAULT_ROLES.find((role) => role.id === roleId) ?? null;
  }

  /**
   * Get default role for new users
   */
  static getDefaultRole(): CollaborativeRole {
    return (this.DEFAULT_ROLES.find((role) => role.isDefault) ??
      this.DEFAULT_ROLES[this.DEFAULT_ROLES.length - 1])!;
  }

  /**
   * Check if user can assign a specific role
   */
  static canAssignRole(
    assignerRole: CollaborativeRole,
    targetRole: CollaborativeRole
  ): boolean {
    if (!assignerRole.canAssignRoles) {
      return false;
    }

    // Can't assign roles with higher or equal priority
    return assignerRole.priority > targetRole.priority;
  }

  /**
   * Check if user has specific permission
   */
  static hasPermission(user: User, permission: string): boolean {
    const role = this.getRole(user.role);
    if (!role) {
      return false;
    }

    return role.permissions.includes(permission);
  }

  /**
   * Get user's effective permissions
   */
  static getUserPermissions(user: User): string[] {
    const role = this.getRole(user.role);
    return role ? role.permissions : [];
  }

  /**
   * Check if role assignment is valid
   */
  static validateRoleAssignment(
    assignerRole: string,
    targetRole: string,
    currentAssignments: RoleAssignment[]
  ): { valid: boolean; error?: string } {
    const assigner = this.getRole(assignerRole);
    const target = this.getRole(targetRole);

    if (!assigner || !target) {
      return { valid: false, error: "Invalid role" };
    }

    if (!this.canAssignRole(assigner, target)) {
      return {
        valid: false,
        error: "Insufficient permissions to assign this role",
      };
    }

    // Check role limits
    if (target.maxUsers) {
      const currentCount = currentAssignments.filter(
        (assignment) => assignment.roleId === targetRole
      ).length;

      if (currentCount >= target.maxUsers) {
        return {
          valid: false,
          error: `Maximum ${target.maxUsers} users allowed for ${target.displayName} role`,
        };
      }
    }

    return { valid: true };
  }

  /**
   * Create a collaboration session
   */
  static createCollaborationSession(
    name: string,
    description: string,
    createdBy: string,
    permissions: Partial<CollaborationPermissions> = {}
  ): CollaborationSession {
    return {
      id: `collab_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      name,
      description,
      createdBy,
      createdAt: new Date(),
      participants: [createdBy],
      permissions: {
        canInviteUsers: true,
        canManageStreams: true,
        canModerateChat: false,
        canCreatePolls: true,
        canManageLayout: true,
        requireApproval: false,
        ...permissions,
      },
      status: "active",
    };
  }

  /**
   * Check if user can perform action in collaboration session
   */
  static canPerformCollaborativeAction(
    user: User,
    session: CollaborationSession,
    action: keyof CollaborationPermissions
  ): boolean {
    // Session creator has all permissions
    if (session.createdBy === user.id) {
      return true;
    }

    // Check if user is participant
    if (!session.participants.includes(user.id)) {
      return false;
    }

    // Check session permissions
    if (!session.permissions[action]) {
      return false;
    }

    // Check user role permissions
    const userRole = this.getRole(user.role);
    if (!userRole) {
      return false;
    }

    // Map collaboration actions to role permissions
    const permissionMap: Record<keyof CollaborationPermissions, string[]> = {
      canInviteUsers: ["admin.access"],
      canManageStreams: ["stream.manage", "video.mode.switch"],
      canModerateChat: ["chat.moderate"],
      canCreatePolls: ["stream.suggest"],
      canManageLayout: ["stream.manage"],
      requireApproval: ["admin.access"],
    };

    const requiredPermissions = permissionMap[action] || [];
    return requiredPermissions.some((permission) =>
      userRole.permissions.includes(permission)
    );
  }

  /**
   * Get role hierarchy for display
   */
  static getRoleHierarchy(): CollaborativeRole[] {
    return this.DEFAULT_ROLES.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Get role color for UI display
   */
  static getRoleColor(roleId: string): string {
    const role = this.getRole(roleId);
    return role?.color ?? "#6b7280";
  }

  /**
   * Format role for display
   */
  static formatRoleDisplay(roleId: string): string {
    const role = this.getRole(roleId);
    return role?.displayName ?? "Unknown Role";
  }

  /**
   * Get users by role
   */
  static getUsersByRole(users: User[], roleId: string): User[] {
    return users.filter((user) => user.role === roleId);
  }

  /**
   * Get role statistics
   */
  static getRoleStatistics(users: User[]): Record<string, number> {
    const stats: Record<string, number> = {};

    this.DEFAULT_ROLES.forEach((role) => {
      stats[role.id] = users.filter((user) => user.role === role.id).length;
    });

    return stats;
  }

  /**
   * Suggest role based on user activity
   */
  static suggestRole(
    user: User,
    activityMetrics: {
      messagesCount: number;
      streamSuggestions: number;
      moderationActions: number;
      timeActive: number; // in hours
    }
  ): CollaborativeRole | null {
    const { messagesCount, streamSuggestions, moderationActions, timeActive } =
      activityMetrics;

    // Don't suggest upgrades for already high-level roles
    const currentRole = this.getRole(user.role);
    if (!currentRole || currentRole.priority >= 700) {
      return null;
    }

    // Suggest trusted user role
    if (
      messagesCount >= 100 &&
      timeActive >= 10 &&
      streamSuggestions >= 5 &&
      moderationActions === 0 // No negative moderation actions
    ) {
      return this.getRole("trusted");
    }

    // Suggest curator role
    if (
      messagesCount >= 200 &&
      timeActive >= 20 &&
      streamSuggestions >= 15 &&
      moderationActions === 0
    ) {
      return this.getRole("curator");
    }

    return null;
  }
}

// Utility functions for role management
export function formatRoleBadge(roleId: string): {
  text: string;
  color: string;
  variant: "default" | "secondary" | "destructive" | "outline";
} {
  const role = RoleManager.getRole(roleId);
  if (!role) {
    return { text: "Unknown", color: "#6b7280", variant: "outline" };
  }

  let variant: "default" | "secondary" | "destructive" | "outline" = "outline";

  if (role.priority >= 900) {
    variant = "destructive";
  } // Admin roles
  else if (role.priority >= 700) {
    variant = "default";
  } // Moderator/Curator
  else if (role.priority >= 600) {
    variant = "secondary";
  } // Trusted

  return {
    text: role.displayName,
    color: role.color,
    variant,
  };
}

export function canUserModerate(user: User, target: User): boolean {
  const userRole = RoleManager.getRole(user.role);
  const targetRole = RoleManager.getRole(target.role);

  if (!userRole || !targetRole) {
    return false;
  }

  // Can moderate users with lower priority roles
  return (
    userRole.priority > targetRole.priority &&
    RoleManager.hasPermission(user, "chat.moderate")
  );
}

// Export the RoleManager for external use
// RoleManager is already exported above
