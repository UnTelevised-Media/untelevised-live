"use client";

import { useState } from "react";
import { useUser } from "@/stores/user-store";
import { Shield, Check, AlertTriangle } from "lucide-react";

export const AdminRoleManager = () => {
  const { state, isAdmin, updateUserRole } = useUser();
  const [isUpdating, setIsUpdating] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSetAdminRole = async () => {
    if (!state.currentUser) {
      return;
    }

    setIsUpdating(true);
    setMessage(null);

    try {
      const success = await updateUserRole("admin");
      if (success) {
        setMessage({
          type: "success",
          text: "Admin role assigned successfully! You now have access to admin features.",
        });
      } else {
        setMessage({
          type: "error",
          text: "Failed to assign admin role. You may not have permission to set this role.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "An error occurred while updating your role. Please try again.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (!state.currentUser) {
    return (
      <div className="bg-gray-800 rounded-lg p-6">
        <p className="text-gray-400">Please log in to manage admin roles.</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <div className="flex items-center space-x-3 mb-4">
        <Shield className="w-6 h-6 text-primary-500" />
        <h3 className="text-lg font-medium text-white">
          Admin Role Management
        </h3>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <div>
            <p className="text-white font-medium">Current Role</p>
            <p className="text-sm text-gray-400">
              {state.currentUser.email} - {state.currentUser.role ?? "user"}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {isAdmin() ? (
              <>
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-green-500 font-medium">Admin</span>
              </>
            ) : (
              <span className="text-gray-400">User</span>
            )}
          </div>
        </div>

        {!isAdmin() && (
          <div className="space-y-3">
            <div className="p-4 bg-yellow-900/20 border border-yellow-600/30 rounded-lg">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
                <div>
                  <p className="text-yellow-200 font-medium">
                    Admin Access Required
                  </p>
                  <p className="text-yellow-300/80 text-sm mt-1">
                    To access admin features, you need to set your account role
                    to admin. This is only available for authorized users.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleSetAdminRole}
              disabled={isUpdating}
              className="w-full px-4 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
            >
              {isUpdating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  <span>Setting Admin Role...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  <span>Set Admin Role</span>
                </>
              )}
            </button>
          </div>
        )}

        {message && (
          <div
            className={`p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-900/20 border border-green-600/30"
                : "bg-red-900/20 border border-red-600/30"
            }`}
          >
            <p
              className={`text-sm ${
                message.type === "success" ? "text-green-200" : "text-red-200"
              }`}
            >
              {message.text}
            </p>
          </div>
        )}

        <div className="text-xs text-gray-500 space-y-1">
          <p>
            • Admin role allows access to video mode controls, stream
            management, and system settings
          </p>
          <p>
            • Only users with admin-compatible email addresses can set admin
            role
          </p>
          <p>
            • Changes take effect immediately after successful role assignment
          </p>
        </div>

        {/* Debug Information */}
        <div className="mt-4 p-3 bg-gray-900 rounded border border-gray-600">
          <h4 className="text-xs font-medium text-gray-300 mb-2">
            Debug Information:
          </h4>
          <div className="text-xs text-gray-400 space-y-1">
            <p>Email: {state.currentUser.email}</p>
            <p>User ID: {state.currentUser.id}</p>
            <p>Current Role: {state.currentUser.role ?? "user"}</p>
            <p>Is Admin: {isAdmin() ? "Yes" : "No"}</p>
            <p>
              Admin Check:{" "}
              {state.currentUser.email?.includes("admin")
                ? "Email contains 'admin'"
                : "Email does not contain 'admin'"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
