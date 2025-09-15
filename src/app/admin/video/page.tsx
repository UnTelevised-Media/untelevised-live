"use client";

import { useState, useEffect } from "react";
import VideoModeControls from "@/components/admin/VideoModeControls";
import AdminRoleManager from "@/components/admin/AdminRoleManager";
import StreamManagementPanel from "@/components/admin/StreamManagementPanel";

import { useUser } from "@/stores/user-store";
import { useVideoMode } from "@/hooks/useVideoMode";
import { VideoDisplayMode, VideoModeConfig, Permission } from "@/types";
import { Monitor, Grid3X3, AlertTriangle, Clock, Activity } from "lucide-react";

const AdminVideoPage = () => {
  const { currentMode } = useVideoMode();
  const { state } = useUser();
  const user = state.currentUser;
  const isUserLoading = state.isLoading;

  // Check if user has admin access using direct property checking
  const isAdmin = user?.role === "admin";
  const hasAdminAccess =
    user?.permissions?.includes("admin.access" as Permission) ?? false;
  const canManageVideo =
    user?.permissions?.includes("video.mode.switch" as Permission) ?? false;

  // Debug logging
  console.log("Admin video page - Authentication debug:", {
    hasToken:
      typeof window !== "undefined"
        ? !!localStorage.getItem("authToken")
        : false,
    user: user
      ? {
          id: user.id,
          username: user.username,
          role: user.role,
          permissions: user.permissions,
          permissionsType: typeof user.permissions,
          isArray: Array.isArray(user.permissions),
        }
      : null,
    isAdmin,
    hasAdminAccess,
    canManageVideo,
  });
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (currentMode?.lastUpdated) {
      // Ensure lastUpdated is converted to Date object
      const date =
        currentMode.lastUpdated instanceof Date
          ? currentMode.lastUpdated
          : new Date(currentMode.lastUpdated);
      setLastUpdate(date);
    }
  }, [currentMode]);

  const handleModeChange = (_mode: VideoDisplayMode) => {
    // Video mode changed to: mode
    setLastUpdate(new Date());
  };

  const handleConfigUpdate = (_config: VideoModeConfig) => {
    // Video configuration updated: config
    setLastUpdate(new Date());
  };

  // Show loading state while user authentication is in progress
  if (isUserLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Loading...
            </h2>
            <p className="text-gray-400">Checking authentication status</p>
          </div>
        </div>
      </div>
    );
  }

  // Check if we have a token before showing authentication required
  const hasToken =
    typeof window !== "undefined" && localStorage.getItem("authToken");

  // Check access permissions
  if (!user && !hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Authentication Required
            </h2>
            <p className="text-gray-400">
              Please log in to access the admin panel.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // If we have a token but no user, wait for authentication to complete
  if (!user && hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Authenticating...
            </h2>
            <p className="text-gray-400">Verifying your credentials</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin && !hasAdminAccess && !canManageVideo) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              Access Denied
            </h2>
            <p className="text-gray-400">
              You don&apos;t have permission to access video management.
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Required: Admin role, admin.access permission, or
              video.mode.switch permission
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Video Management
            </h1>
            <p className="text-gray-400">
              Configure video display modes, layouts, and streaming settings
            </p>
          </div>
        </div>
      </div>

      {/* Admin Role Manager - Show if user is not admin */}
      {!isAdmin && !hasAdminAccess && (
        <div className="mb-8">
          <AdminRoleManager />
        </div>
      )}

      {/* Only show video controls if user has admin access */}
      {!isAdmin && !hasAdminAccess && !canManageVideo ? (
        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">
            Admin Access Required
          </h2>
          <p className="text-gray-400">
            You need admin privileges to access video management features.
            Please set your admin role above to continue.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Stream Management Panel */}
          <StreamManagementPanel />

          {/* Current Mode Info */}
          {currentMode && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-dark-800 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  {currentMode.mode === "primary" ? (
                    <Monitor className="w-5 h-5 text-primary-500" />
                  ) : (
                    <Grid3X3 className="w-5 h-5 text-primary-500" />
                  )}
                  <span className="text-sm font-medium text-gray-300">
                    Current Mode
                  </span>
                </div>
                <p className="text-lg font-semibold text-white capitalize">
                  {currentMode.mode === "primary"
                    ? "Primary Video"
                    : "Stream Wall"}
                </p>
              </div>

              <div className="bg-dark-800 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Clock className="w-5 h-5 text-gray-400" />
                  <span className="text-sm font-medium text-gray-300">
                    Last Updated
                  </span>
                </div>
                <p className="text-lg font-semibold text-white">
                  {lastUpdate ? lastUpdate.toLocaleTimeString() : "Never"}
                </p>
              </div>

              <div className="bg-dark-800 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Activity className="w-5 h-5 text-gray-400" />
                  <span className="text-sm font-medium text-gray-300">
                    Status
                  </span>
                </div>
                <p className="text-lg font-semibold text-green-400">
                  Operational
                </p>
              </div>
            </div>
          )}

          {/* Video Mode Controls */}
          <VideoModeControls
            onModeChange={handleModeChange}
            onConfigUpdate={handleConfigUpdate}
          />
        </div>
      )}
    </div>
  );
};

export default AdminVideoPage;
