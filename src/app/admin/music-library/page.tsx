"use client";

import Link from "next/link";
import { MusicVideoUploader } from "@/components/admin/MusicVideoUploader";
import { useUser } from "@/stores/user-store";
import { AlertTriangle, Shield, ChevronLeft, Music } from "lucide-react";

const MusicLibraryPage = () => {
  const { state, hasPermission } = useUser();
  const user = state.currentUser;
  const isUserLoading = state.isLoading;

  const hasAdminAccess = hasPermission("admin.access");
  const canManageVideo = hasPermission("video.mode.switch");

  const LoadingSpinner = ({ label }: { label: string }) => (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-white mb-1">Loading…</h2>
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
            <p className="text-slate-400">Please log in to access the music library.</p>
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
              You don&apos;t have permission to manage the music library.
            </p>
            <p className="text-slate-500 text-sm">
              Required: admin.access or video.mode.switch permission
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
        <Link
          href="/admin/media-library"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Media Libraries
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-600/20 border border-orange-500/30 flex items-center justify-center">
            <Music className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest text-white">
              Music Video Library
            </h1>
            <p className="text-slate-400 text-sm mt-0.5">
              Upload and manage videos for the RM.tv music video rotation
            </p>
          </div>
        </div>
      </div>

      {/* Uploader */}
      <MusicVideoUploader />
    </div>
  );
};

export default MusicLibraryPage;
