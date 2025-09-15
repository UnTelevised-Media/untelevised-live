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
} from "lucide-react";

interface UserData {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: "viewer" | "moderator" | "admin";
  isGuest: boolean;
  createdAt: string;
  lastActiveAt: string;
}

interface UserManagementProps {
  className?: string;
}

const UserManagement = ({ className }: UserManagementProps) => {
  const { hasPermission, updateUserRole, state } = useUser();
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<"viewer" | "moderator" | "admin">(
    "viewer"
  );

  const canManageUsers = hasPermission("user.role.assign");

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
    role: "viewer" | "moderator" | "admin"
  ) => {
    try {
      const success = await updateUserRole(userId, role);
      if (success) {
        // Update local state
        setUsers((prev) =>
          prev.map((user) => (user.id === userId ? { ...user, role } : user))
        );
        setEditingUser(null);
      } else {
        setError("Failed to update user role");
      }
    } catch (err) {
      console.error("Error updating user role:", err);
      setError("Failed to update user role");
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case "moderator":
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return <Eye className="w-4 h-4 text-gray-500" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-yellow-900 text-yellow-200 border-yellow-700";
      case "moderator":
        return "bg-blue-900 text-blue-200 border-blue-700";
      default:
        return "bg-gray-900 text-gray-200 border-gray-700";
    }
  };

  if (!canManageUsers) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            Access Denied
          </h3>
          <p className="text-gray-400">
            You don&apos;t have permission to manage users.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-primary-500" />
          <p className="text-gray-400">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-primary-500" />
          <h3 className="text-xl font-semibold text-white">User Management</h3>
        </div>
        <button
          onClick={loadUsers}
          className="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-md transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Users List */}
      <div className="space-y-3">
        {users.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No users found</p>
          </div>
        ) : (
          users.map((user) => (
            <div
              key={user.id}
              className="bg-gray-700 rounded-lg p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {getRoleIcon(user.role)}
                  <div>
                    <h4 className="font-medium text-white">
                      {user.displayName}
                    </h4>
                    <p className="text-sm text-gray-400">@{user.username}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "px-2 py-1 text-xs font-medium rounded border",
                      getRoleBadgeColor(user.role)
                    )}
                  >
                    {user.role}
                  </span>
                  {user.isGuest && (
                    <span className="px-2 py-1 text-xs font-medium rounded border bg-purple-900 text-purple-200 border-purple-700">
                      Guest
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {editingUser === user.id ? (
                  <div className="flex items-center gap-2">
                    <select
                      value={newRole}
                      onChange={(e) =>
                        setNewRole(
                          e.target.value as "viewer" | "moderator" | "admin"
                        )
                      }
                      className="px-2 py-1 bg-gray-600 border border-gray-500 rounded text-white text-sm"
                    >
                      <option value="viewer">Viewer</option>
                      <option value="moderator">Moderator</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      onClick={() => handleRoleUpdate(user.id, newRole)}
                      className="p-1 text-green-400 hover:text-green-300 transition-colors"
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
                  <button
                    onClick={() => {
                      setEditingUser(user.id);
                      setNewRole(user.role);
                    }}
                    className="p-1 text-gray-400 hover:text-white transition-colors"
                    disabled={user.id === state.currentUser?.id}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UserManagement;
