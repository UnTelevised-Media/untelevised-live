"use client";

import { useState } from "react";
import { useUser } from "@/stores/user-store";
import {
  Shield,
  Users,
  Activity,
  BarChart3,
  AlertTriangle,
  Settings,
  Grid3X3,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ModerationDashboard from "@/components/moderation/ModerationDashboard";
import ModerationPanel from "@/components/moderation/ModerationPanel";
import UserManagement from "@/components/admin/UserManagement";

const ModerationPage = () => {
  const { hasPermission, state } = useUser();
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!state.currentUser;

  const canModerate = hasPermission("chat.moderate");
  const canViewStats = hasPermission("moderation.log.view");
  const canManageUsers = hasPermission("user.role.assign");

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="bg-dark-800 rounded-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">
              Access Denied
            </h1>
            <p className="text-gray-400 mb-6">
              You need moderator permissions to access this dashboard.
            </p>
            <a
              href="/login"
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-lg transition-colors inline-block text-center"
            >
              Login as Moderator
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Moderation Dashboard
          </h1>
          <p className="text-gray-400">
            Comprehensive moderation tools for chat, users, and community
            management
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-700 rounded-lg">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-400 mr-2" />
              <p className="text-red-400">{error}</p>
            </div>
          </div>
        )}

        {/* Moderation Tabs */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="moderation" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Moderation
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {canViewStats ? (
              <ModerationDashboard />
            ) : (
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="text-center">
                  <BarChart3 className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Access Denied
                  </h3>
                  <p className="text-gray-400">
                    You don&apos;t have permission to view moderation
                    statistics.
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="moderation" className="space-y-6">
            {canModerate ? (
              <ModerationPanel />
            ) : (
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="text-center">
                  <Shield className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Access Denied
                  </h3>
                  <p className="text-gray-400">
                    You don&apos;t have permission to access moderation tools.
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            {canManageUsers ? (
              <UserManagement />
            ) : (
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="text-center">
                  <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Access Denied
                  </h3>
                  <p className="text-gray-400">
                    You don&apos;t have permission to manage users.
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="text-center">
                <Settings className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">
                  Moderation Settings
                </h3>
                <p className="text-gray-400">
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
