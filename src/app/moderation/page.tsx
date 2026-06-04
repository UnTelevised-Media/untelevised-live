"use client";

import { useState } from "react";
import { useUser } from "@/stores/user-store";
import {
  Shield,
  Users,
  BarChart3,
  AlertTriangle,
  Settings,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ModerationDashboard from "@/components/moderation/ModerationDashboard";
import ModerationPanel from "@/components/moderation/ModerationPanel";
import UserManagement from "@/components/admin/UserManagement";

const ModerationPage = () => {
  const { hasPermission, state } = useUser();
  const [error] = useState<string | null>(null);

  const canModerate = hasPermission("chat.moderate");
  const canViewStats = hasPermission("moderation.log.view");
  const canManageUsers = hasPermission("user.role.assign");

  // Wait for auth to initialise before deciding access
  if (state.isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!state.currentUser) {
    const hasToken = typeof window !== "undefined" && localStorage.getItem("authToken");
    if (hasToken) {
      return (
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Verifying credentials...</p>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-slate-950 border border-slate-800 p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="w-16 h-16 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-untele" />
            </div>
            <h1 className="text-2xl font-black text-white mb-2">Access Denied</h1>
            <p className="text-slate-400 mb-6">You need moderator permissions to access this dashboard.</p>
            <a href="/login" className="w-full bg-untele hover:bg-red-700 text-white font-black uppercase tracking-widest text-xs py-2 px-4 transition-colors inline-block text-center">
              Sign In
            </a>
          </div>
        </div>
      </div>
    );
  }

  const AccessDeniedCard = ({ icon: Icon, label }: { icon: React.ElementType; label: string }) => (
    <div className="bg-slate-950 border border-slate-800  p-6">
      <div className="text-center">
        <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4">
          <Icon className="w-6 h-6 text-slate-500" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">Access Denied</h3>
        <p className="text-slate-400">You don&apos;t have permission to {label}.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black uppercase tracking-widest text-white mb-2">Moderation Dashboard</h1>
          <p className="text-slate-400">
            Comprehensive moderation tools for chat, users, and community management
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-untele/10 border border-untele/30 ">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-untele flex-shrink-0" />
              <p className="text-untele">{error}</p>
            </div>
          </div>
        )}

        {/* Moderation Tabs */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-slate-950 border border-slate-800">
            <TabsTrigger value="dashboard" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="moderation" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Moderation</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Users</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-untele data-[state=active]:text-white flex items-center gap-2">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {canViewStats ? (
              <ModerationDashboard />
            ) : (
              <AccessDeniedCard icon={BarChart3} label="view moderation statistics" />
            )}
          </TabsContent>

          <TabsContent value="moderation" className="space-y-6">
            {canModerate ? (
              <ModerationPanel />
            ) : (
              <AccessDeniedCard icon={Shield} label="access moderation tools" />
            )}
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            {canManageUsers ? (
              <UserManagement />
            ) : (
              <AccessDeniedCard icon={Users} label="manage users" />
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="bg-slate-950 border border-slate-800  p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Settings className="w-6 h-6 text-slate-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Moderation Settings</h3>
                <p className="text-slate-400">
                  Moderation settings and configuration will be available here.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ModerationPage;
