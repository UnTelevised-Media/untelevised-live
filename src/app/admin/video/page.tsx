"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import VideoModeControls from "@/components/admin/VideoModeControls";
import AdminRoleManager from "@/components/admin/AdminRoleManager";
import StreamManagementPanel from "@/components/admin/StreamManagementPanel";
import { RmtvControlPanel } from "@/components/admin/RmtvControlPanel";
import { BroadcastSchedulerPanel } from "@/components/admin/BroadcastSchedulerPanel";
import { MusicVideoUploader } from "@/components/admin/MusicVideoUploader";

const VideoDisplayManager = dynamic(
  () => import("@/components/video/VideoDisplayManager").then((m) => ({ default: m.VideoDisplayManager })),
  { ssr: false }
);

import { useUser } from "@/stores/user-store";
import { useVideoMode } from "@/hooks/useVideoMode";
import { VideoDisplayMode, VideoModeConfig } from "@/types";
import { Monitor, Grid3X3, AlertTriangle, Clock, Activity, Shield } from "lucide-react";

const AdminVideoPage = () => {
  const { currentMode } = useVideoMode();
  const { state, hasPermission } = useUser();
  const user = state.currentUser;
  const isUserLoading = state.isLoading;

  const hasAdminAccess = hasPermission("admin.access");
  const canManageVideo = hasPermission("video.mode.switch");

  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (currentMode?.lastUpdated) {
      const date =
        currentMode.lastUpdated instanceof Date
          ? currentMode.lastUpdated
          : new Date(currentMode.lastUpdated);
      setLastUpdate(date);
    }
  }, [currentMode]);

  const handleModeChange = (_mode: VideoDisplayMode) => {
    setLastUpdate(new Date());
  };

  const handleConfigUpdate = (_config: VideoModeConfig) => {
    setLastUpdate(new Date());
  };

  const LoadingSpinner = ({ label }: { label: string }) => (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-white mb-1">Loading...</h2>
        <p className="text-slate-400">{label}</p>
      </div>
    </div>
  );

  if (isUserLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner label="Checking authentication status" />
      </div>
    );
  }

  const hasToken =
    typeof window !== "undefined" && localStorage.getItem("authToken");

  if (!user && !hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-yellow-500" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Authentication Required</h2>
            <p className="text-slate-400">Please log in to access the admin panel.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user && hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner label="Verifying your credentials" />
      </div>
    );
  }

  if (!hasAdminAccess && !canManageVideo) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-untele" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Access Denied</h2>
            <p className="text-slate-400 mb-2">
              You don&apos;t have permission to access video management.
            </p>
            <p className="text-slate-500 text-sm">
              Required: Admin role, admin.access, or video.mode.switch permission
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
        <h1 className="text-3xl font-black uppercase tracking-widest text-white mb-2">Video Management</h1>
        <p className="text-slate-400">
          Configure video display modes, layouts, and streaming settings
        </p>
      </div>

      {/* Admin Role Manager - Show if user is not admin */}
      {!hasAdminAccess && !canManageVideo ? (
        <div className="bg-slate-950 border border-slate-800  p-8 text-center">
          <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-yellow-500" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Admin Access Required</h2>
          <p className="text-slate-400">
            You need admin privileges to access video management features.
            Please set your admin role above to continue.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Live output preview — shows exactly what viewers see */}
          <div>
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-3">
              Live Output Preview
            </h2>
            <div className="aspect-video w-full bg-black border border-slate-800 overflow-hidden">
              <VideoDisplayManager
                className="w-full h-full"
                showModeIndicator={true}
                allowModeSwitch={false}
              />
            </div>
          </div>

          {/* Broadcast Scheduler — general schedule-driven autoplay */}
          <BroadcastSchedulerPanel />

          {/* RM.tv — music video specific controls */}
          <RmtvControlPanel />

          {/* Music Video Library — upload / manage R2 videos */}
          <MusicVideoUploader />

          {/* Stream Management Panel */}
          <StreamManagementPanel />

          {/* Current Mode Info */}
          {currentMode && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-950 border border-slate-800  p-4">
                <div className="flex items-center gap-2 mb-2">
                  {currentMode.mode === "primary" ? (
                    <Monitor className="w-5 h-5 text-untele" />
                  ) : (
                    <Grid3X3 className="w-5 h-5 text-untele" />
                  )}
                  <span className="text-sm font-medium text-slate-300">Current Mode</span>
                </div>
                <p className="text-lg font-semibold text-white capitalize">
                  {currentMode.mode === "primary" ? "Primary Video" : "Stream Wall"}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800  p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">Last Updated</span>
                </div>
                <p className="text-lg font-semibold text-white">
                  {lastUpdate ? lastUpdate.toLocaleTimeString() : "Never"}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800  p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-5 h-5 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">Status</span>
                </div>
                <p className="text-lg font-semibold text-emerald-400">Operational</p>
              </div>
            </div>
          )}

          {/* RM.tv Music Video Controls */}
          <RmtvControlPanel />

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
