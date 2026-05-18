"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import {
  Users,
  Shield,
  Crown,
  Eye,
  Edit,
  Check,
  X,
  AlertTriangle,
  RefreshCw,
  MessageSquare,
  History,
} from "lucide-react";

interface UserData {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role:
    | "viewer"
    | "trusted"
    | "curator"
    | "moderator"
    | "streamer"
    | "admin"
    | "owner";
  isGuest: boolean;
  createdAt: string;
  lastActiveAt: string;
  isBanned?: boolean;
  isTimedOut?: boolean;
  moderationScore?: number;
  warningCount?: number;
}

interface RoleChangeRequest {
  userId: string;
  newRole:
    | "viewer"
    | "trusted"
    | "curator"
    | "moderator"
    | "streamer"
    | "admin"
    | "owner";
  reason?: string;
}

interface ModerationActionRequest {
  action: "timeout" | "ban" | "unban" | "warn";
  targetId: string;
  reason?: string;
  duration?: number; // minutes for timeout
}

interface UserManagementProps {
  className?: string;
}

const UserManagement = ({ className }: UserManagementProps) => {
  const { hasPermission, state } = useUser();
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<UserData["role"]>("viewer");
  const [showModerationPanel, setShowModerationPanel] = useState<string | null>(
    null
  );
  const [moderationAction, setModerationAction] =
    useState<ModerationActionRequest>({
      action: "warn",
      targetId: "",
      reason: "",
      duration: 30,
    });

  const canManageUsers = hasPermission("user.role.assign");
  const canModerateUsers = hasPermission("chat.moderate");

  useEffect(() => {
    if (canManageUsers) {
      loadUsers();
    }
  }, [canManageUsers]);

  const loadUsers = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("authToken");
      if (!token) {
        throw new Error("No authentication token");
      }

      const response = await fetch("/api/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load users: ${response.statusText}`);
      }

      interface UsersResponse {
        success: boolean;
        users?: Array<{
          id: string;
          username: string;
          displayName: string;
          email?: string;
          role: string;
          permissions: string[];
          isGuest: boolean;
          createdAt: string;
          lastActiveAt: string;
        }>;
        error?: string;
      }
      const data: UsersResponse = await response.json();
      if (data.success && data.users) {
        const typedUsers: UserData[] = data.users.map((user) => ({
          ...user,
          role: user.role as "viewer" | "moderator" | "admin",
        }));
        setUsers(typedUsers);
      } else {
        throw new Error(data.error ?? "Failed to load users");
      }
    } catch (err) {
      console.error("Error loading users:", err);
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleUpdate = async (
    userId: string,
    newRole: UserData["role"],
    reason?: string
  ) => {
    try {
      const response = await fetch("/api/admin/roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
        },
        body: JSON.stringify({
          userId,
          newRole,
          reason: reason ?? `Role changed to ${newRole}`,
        } as RoleChangeRequest),
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
        };
        if (result.success) {
          // Update local state
          setUsers((prev) =>
            prev.map((user) =>
              user.id === userId ? { ...user, role: newRole } : user
            )
          );
          setEditingUser(null);
          setError(null);
        } else {
          setError(result.error ?? "Failed to update user role");
        }
      } else {
        const errorData = (await response.json()) as { error?: string };
        setError(errorData.error ?? "Failed to update user role");
      }
    } catch (err) {
      console.error("Error updating user role:", err);
      setError("Failed to update user role");
    }
  };

  const handleModerationAction = async (action: ModerationActionRequest) => {
    try {
      const response = await fetch("/api/chat/moderation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
        },
        body: JSON.stringify({
          action: `user.${action.action}`,
          targetType: "user",
          targetId: action.targetId,
          reason: action.reason,
          duration: action.duration,
          roomId: "main",
        }),
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
        };
        if (result.success) {
          // Refresh users list to show updated moderation status
          await loadUsers();
          setShowModerationPanel(null);
          setError(null);
        } else {
          setError(result.error ?? "Failed to perform moderation action");
        }
      } else {
        const errorData = (await response.json()) as { error?: string };
        setError(errorData.error ?? "Failed to perform moderation action");
      }
    } catch (err) {
      console.error("Error performing moderation action:", err);
      setError("Failed to perform moderation action");
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "owner":
        return <Crown className="w-4 h-4 text-purple-500" />;
      case "admin":
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case "moderator":
        return <Shield className="w-4 h-4 text-blue-500" />;
      case "streamer":
        return <MessageSquare className="w-4 h-4 text-green-500" />;
      case "curator":
        return <Edit className="w-4 h-4 text-orange-500" />;
      case "trusted":
        return <Check className="w-4 h-4 text-teal-500" />;
      default:
        return <Eye className="w-4 h-4 text-slate-500" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "owner":
        return "bg-purple-500/20 text-purple-300 border-purple-500/30";
      case "admin":
        return "bg-untele/20 text-untele border-untele/30";
      case "moderator":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      case "streamer":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
      case "curator":
        return "bg-orange-500/20 text-orange-300 border-orange-500/30";
      case "trusted":
        return "bg-teal-500/20 text-teal-300 border-teal-500/30";
      default:
        return "bg-slate-800 text-slate-300 border-slate-700";
    }
  };

  const getRoleHierarchy = (role: string): number => {
    const hierarchy = {
      viewer: 1,
      trusted: 2,
      curator: 3,
      moderator: 4,
      streamer: 5,
      admin: 6,
      owner: 7,
    };
    return hierarchy[role as keyof typeof hierarchy] ?? 0;
  };

  const canPromoteUser = (
    currentUserRole: string,
    targetRole: string,
    newRole: string
  ): boolean => {
    const currentUserLevel = getRoleHierarchy(currentUserRole);
    const targetLevel = getRoleHierarchy(targetRole);
    const newLevel = getRoleHierarchy(newRole);

    // Can't modify users with equal or higher hierarchy level
    if (targetLevel >= currentUserLevel) {
      return false;
    }

    // Can't assign roles equal or higher than your own
    if (newLevel >= currentUserLevel) {
      return false;
    }

    return true;
  };

  if (!canManageUsers) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800  p-6", className)}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-untele mx-auto mb-4" />
          <h3 className="text-lg font-black text-white mb-2">Access Denied</h3>
          <p className="text-slate-400">
            You don&apos;t have permission to manage users.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800  p-6", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-untele" />
          <p className="text-slate-400">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-slate-950 border border-slate-800  p-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-untele" />
          <h3 className="text-xl font-black text-white">User Management</h3>
        </div>
        <button
          onClick={loadUsers}
          className="flex items-center gap-2 px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-untele/10 border border-untele/30 text-untele px-4 py-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      {/* Users List */}
      <div className="space-y-3">
        {users.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No users found</p>
          </div>
        ) : (
          users.map((user) => (
            <div key={user.id} className="bg-slate-900 border border-slate-700  p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {getRoleIcon(user.role)}
                    <div>
                      <h4 className="font-medium text-white">
                        {user.displayName}
                      </h4>
                      <p className="text-sm text-slate-400">@{user.username}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "px-2 py-1 text-xs font-medium rounded-md border",
                        getRoleBadgeColor(user.role)
                      )}
                    >
                      {user.role}
                    </span>
                    {user.isGuest && (
                      <span className="px-2 py-1 text-xs font-medium rounded-md border bg-slate-800 text-slate-300 border-slate-700">
                        Guest
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Moderation Status Indicators */}
                  {user.isBanned && (
                    <span className="px-2 py-1 text-xs font-medium rounded-md bg-red-500/20 text-red-300 border border-red-500/30">
                      Banned
                    </span>
                  )}
                  {user.isTimedOut && (
                    <span className="px-2 py-1 text-xs font-medium rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30">
                      Timed Out
                    </span>
                  )}
                  {user.moderationScore !== undefined &&
                    user.moderationScore < 50 && (
                      <span className="px-2 py-1 text-xs font-medium rounded-md bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">
                        Low Score: {user.moderationScore}
                      </span>
                    )}

                  {/* Role Editing */}
                  {editingUser === user.id ? (
                    <div className="flex items-center gap-2">
                      <select
                        value={newRole}
                        onChange={(e) =>
                          setNewRole(e.target.value as UserData["role"])
                        }
                        className="px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:border-untele/60"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="trusted">Trusted</option>
                        <option value="curator">Curator</option>
                        <option value="moderator">Moderator</option>
                        <option value="streamer">Streamer</option>
                        {canPromoteUser(
                          state.currentUser?.role ?? "viewer",
                          user.role,
                          "admin"
                        ) && <option value="admin">Admin</option>}
                        {canPromoteUser(
                          state.currentUser?.role ?? "viewer",
                          user.role,
                          "owner"
                        ) && <option value="owner">Owner</option>}
                      </select>
                      <button
                        onClick={() => handleRoleUpdate(user.id, newRole)}
                        className="p-1 text-green-400 hover:text-green-300 transition-colors"
                        disabled={
                          !canPromoteUser(
                            state.currentUser?.role ?? "viewer",
                            user.role,
                            newRole
                          )
                        }
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingUser(null)}
                        className="p-1 text-red-400 hover:text-red-300 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Role Edit Button */}
                      {canManageUsers &&
                        canPromoteUser(
                          state.currentUser?.role ?? "viewer",
                          user.role,
                          user.role
                        ) && (
                          <button
                            onClick={() => {
                              setEditingUser(user.id);
                              setNewRole(user.role);
                            }}
                            className="p-1 text-slate-400 hover:text-white transition-colors"
                            disabled={user.id === state.currentUser?.id}
                            title="Change Role"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}

                      {/* Moderation Actions */}
                      {canModerateUsers &&
                        user.id !== state.currentUser?.id && (
                          <button
                            onClick={() => {
                              setShowModerationPanel(user.id);
                              setModerationAction((prev) => ({
                                ...prev,
                                targetId: user.id,
                              }));
                            }}
                            className="p-1 text-blue-400 hover:text-blue-300 transition-colors"
                            title="Moderation Actions"
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                        )}

                      {/* User History */}
                      <button
                        className="p-1 text-slate-400 hover:text-white transition-colors"
                        title="View User History"
                      >
                        <History className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Moderation Panel */}
              {showModerationPanel === user.id && (
                <div className="bg-slate-950 border border-slate-700  p-4 mt-3">
                  <h5 className="text-white font-medium mb-3">
                    Moderation Actions for {user.displayName}
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-slate-300 mb-1">Action</label>
                      <select
                        value={moderationAction.action}
                        onChange={(e) =>
                          setModerationAction((prev) => ({
                            ...prev,
                            action: e.target.value as ModerationActionRequest["action"],
                          }))
                        }
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:border-untele/60"
                      >
                        <option value="warn">Warn User</option>
                        <option value="timeout">Timeout User</option>
                        <option value="ban">Ban User</option>
                        {user.isBanned && (
                          <option value="unban">Unban User</option>
                        )}
                      </select>
                    </div>

                    {moderationAction.action === "timeout" && (
                      <div>
                        <label className="block text-sm text-slate-300 mb-1">
                          Duration (minutes)
                        </label>
                        <input
                          type="number"
                          value={moderationAction.duration}
                          onChange={(e) =>
                            setModerationAction((prev) => ({
                              ...prev,
                              duration: parseInt(e.target.value) || 30,
                            }))
                          }
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:border-untele/60"
                          min="1"
                          max="10080"
                        />
                      </div>
                    )}

                    <div className="md:col-span-2">
                      <label className="block text-sm text-slate-300 mb-1">Reason</label>
                      <input
                        type="text"
                        value={moderationAction.reason}
                        onChange={(e) =>
                          setModerationAction((prev) => ({
                            ...prev,
                            reason: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60"
                        placeholder="Enter reason for moderation action..."
                      />
                    </div>

                    <div className="md:col-span-2 flex gap-2">
                      <button
                        onClick={() => handleModerationAction(moderationAction)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
                      >
                        Apply Action
                      </button>
                      <button
                        onClick={() => setShowModerationPanel(null)}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg text-sm transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UserManagement;
