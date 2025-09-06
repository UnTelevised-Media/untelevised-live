"use client";

import { useState, useEffect } from "react";
import {
  Shield,
  Users,
  Activity,
  BarChart3,
  AlertTriangle,
} from "lucide-react";

interface ModerationStats {
  totalStreams: number;
  activeStreams: number;
  totalViewers: number;
  chatMessages: number;
  moderationActions: number;
}

const ModerationPage = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check authentication status
    const checkAuth = () => {
      // For now, we'll use a simple localStorage check
      // In a real implementation, this would validate with the server
      const authToken = localStorage.getItem("authToken");
      const userRole = localStorage.getItem("userRole");

      if (authToken && (userRole === "moderator" || userRole === "admin")) {
        setIsAuthenticated(true);
        fetchModerationData();
      } else {
        setIsAuthenticated(false);
      }

      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const fetchModerationData = async () => {
    try {
      setError(null);

      // Fetch moderation statistics
      const response = await fetch("/api/analytics?service=moderation");

      if (response.ok) {
        const data = (await response.json()) as { success?: boolean };
        if (data.success) {
          // Generate mock stats for demonstration
          setStats({
            totalStreams: Math.floor(Math.random() * 50) + 10,
            activeStreams: Math.floor(Math.random() * 20) + 5,
            totalViewers: Math.floor(Math.random() * 1000) + 100,
            chatMessages: Math.floor(Math.random() * 5000) + 500,
            moderationActions: Math.floor(Math.random() * 20),
          });
        }
      } else {
        throw new Error("Failed to fetch moderation data");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
      console.error("Error fetching moderation data:", err);
    }
  };

  const handleLogin = () => {
    // Redirect to login page with return URL
    window.location.href = "/login?returnUrl=/moderation";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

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
            <button
              onClick={handleLogin}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Login as Moderator
            </button>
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
            Monitor and manage streams, chat, and community activity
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

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <div className="bg-dark-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Streams</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.totalStreams}
                  </p>
                </div>
                <Activity className="w-8 h-8 text-blue-400" />
              </div>
            </div>

            <div className="bg-dark-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Active Streams</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.activeStreams}
                  </p>
                </div>
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              </div>
            </div>

            <div className="bg-dark-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Viewers</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.totalViewers}
                  </p>
                </div>
                <Users className="w-8 h-8 text-purple-400" />
              </div>
            </div>

            <div className="bg-dark-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Chat Messages</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.chatMessages}
                  </p>
                </div>
                <BarChart3 className="w-8 h-8 text-green-400" />
              </div>
            </div>

            <div className="bg-dark-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Mod Actions</p>
                  <p className="text-2xl font-bold text-white">
                    {stats.moderationActions}
                  </p>
                </div>
                <Shield className="w-8 h-8 text-orange-400" />
              </div>
            </div>
          </div>
        )}

        {/* Placeholder for future moderation tools */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-dark-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">
              Stream Monitor
            </h2>
            <p className="text-gray-400 mb-4">
              Real-time monitoring of active streams and their health status.
            </p>
            <div className="text-center py-8">
              <Activity className="w-12 h-12 text-gray-600 mx-auto mb-2" />
              <p className="text-gray-500">
                Stream monitoring will be available soon
              </p>
            </div>
          </div>

          <div className="bg-dark-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">
              Chat Moderation
            </h2>
            <p className="text-gray-400 mb-4">
              Manage chat settings, moderate messages, and handle user reports.
            </p>
            <div className="text-center py-8">
              <Shield className="w-12 h-12 text-gray-600 mx-auto mb-2" />
              <p className="text-gray-500">Chat moderation tools coming soon</p>
            </div>
          </div>
        </div>

        {/* Refresh Button */}
        <div className="mt-8 text-center">
          <button
            onClick={fetchModerationData}
            className="bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
          >
            Refresh Data
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModerationPage;
