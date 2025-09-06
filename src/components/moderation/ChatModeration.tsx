"use client";

import { useState, useEffect, useCallback } from "react";
import { useChat } from "@/stores/chat-store";
import { useChatModeration } from "@/hooks/useCloudflareChat";
import { cn } from "@/lib/utils";
import { isSuccessResponse } from "@/lib/validation/utils";
import {
  MessageCircle,
  Users,
  Shield,
  Ban,
  Clock,
  Settings,
  Eye,
} from "lucide-react";

interface ChatSettings {
  slowMode?: number;
  linksAllowed?: boolean;
  emojisAllowed?: boolean;
  [key: string]: unknown;
}

interface ChatUser {
  id: string;
  username: string;
  role?: string;
  [key: string]: unknown;
}

const ChatModeration = () => {
  const { state: chatState } = useChat();
  const { canModerate, getChatSettings, updateChatSettings, getChatUsers } =
    useChatModeration();

  const [chatSettings, setChatSettings] = useState<ChatSettings | null>(null);
  const [chatUsers, setChatUsers] = useState<ChatUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const fetchChatData = useCallback(async () => {
    try {
      setError(null);

      const [settingsResponse, usersResponse] = await Promise.all([
        getChatSettings(),
        getChatUsers(),
      ]);

      if (
        isSuccessResponse(settingsResponse) &&
        (settingsResponse as { settings?: unknown }).settings
      ) {
        setChatSettings(
          (settingsResponse as unknown as { settings: ChatSettings }).settings
        );
      }
      if (
        isSuccessResponse(usersResponse) &&
        (usersResponse as { users?: unknown }).users
      ) {
        setChatUsers(
          (usersResponse as unknown as { users: ChatUser[] }).users ?? []
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch chat data"
      );
    } finally {
      setIsLoading(false);
    }
  }, [getChatSettings, getChatUsers]);

  useEffect(() => {
    if (!canModerate) {
      setIsLoading(false);
      return;
    }

    fetchChatData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchChatData, 30000);
    return () => clearInterval(interval);
  }, [canModerate, fetchChatData]);

  const handleSettingsUpdate = async (newSettings: Record<string, unknown>) => {
    try {
      await updateChatSettings(newSettings);
      setChatSettings({ ...chatSettings, ...newSettings });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update settings"
      );
    }
  };

  if (!canModerate) {
    return (
      <div className="bg-dark-800 rounded-lg p-6 text-center">
        <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-400">
          Chat moderation requires moderator permissions
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-dark-800 rounded-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="loading-spinner w-6 h-6" />
          <span className="ml-3 text-gray-400">Loading chat data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-800 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-medium text-white">Chat Moderation</h2>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 bg-dark-700 hover:bg-dark-600 rounded-lg transition-colors"
          title="Chat Settings"
        >
          <Settings className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Chat status */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-dark-700 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <MessageCircle className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-gray-400">Connection</span>
          </div>
          <div
            className={cn(
              "text-lg font-semibold",
              chatState.isConnected ? "text-green-400" : "text-red-400"
            )}
          >
            {chatState.isConnected ? "Connected" : "Disconnected"}
          </div>
        </div>

        <div className="bg-dark-700 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Users className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-gray-400">Active Users</span>
          </div>
          <div className="text-lg font-semibold text-white">
            {chatUsers.length}
          </div>
        </div>
      </div>

      {/* Chat settings panel */}
      {showSettings && chatSettings && (
        <div className="mb-6 p-4 bg-dark-700 rounded-lg">
          <h3 className="text-lg font-medium text-white mb-4">Chat Settings</h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-white">
                  Slow Mode
                </label>
                <p className="text-xs text-gray-400">Limit message frequency</p>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="0"
                  max="300"
                  value={chatSettings.slowMode ?? 0}
                  onChange={(e) =>
                    handleSettingsUpdate({ slowMode: parseInt(e.target.value) })
                  }
                  className="w-16 px-2 py-1 bg-dark-600 border border-dark-500 rounded text-white text-sm"
                />
                <span className="text-xs text-gray-400">sec</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-white">
                  Subscribers Only
                </label>
                <p className="text-xs text-gray-400">
                  Restrict chat to subscribers
                </p>
              </div>
              <button
                onClick={() =>
                  handleSettingsUpdate({
                    subscribersOnly: !chatSettings.subscribersOnly,
                  })
                }
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  chatSettings.subscribersOnly
                    ? "bg-primary-600"
                    : "bg-gray-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    chatSettings.subscribersOnly
                      ? "translate-x-6"
                      : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-white">
                  Allow Links
                </label>
                <p className="text-xs text-gray-400">
                  Allow users to post links
                </p>
              </div>
              <button
                onClick={() =>
                  handleSettingsUpdate({ allowLinks: !chatSettings.allowLinks })
                }
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  chatSettings.allowLinks ? "bg-primary-600" : "bg-gray-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    chatSettings.allowLinks ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-white">
                  Allow Emotes
                </label>
                <p className="text-xs text-gray-400">Enable custom emotes</p>
              </div>
              <button
                onClick={() =>
                  handleSettingsUpdate({
                    allowEmotes: !chatSettings.allowEmotes,
                  })
                }
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  chatSettings.allowEmotes ? "bg-primary-600" : "bg-gray-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    chatSettings.allowEmotes ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent messages */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-white mb-3">Recent Messages</h3>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {chatState.messages.slice(-10).map((message) => (
            <div
              key={message.id}
              className="flex items-start space-x-3 p-2 bg-dark-700 rounded"
            >
              <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-medium">
                  {message.username.charAt(0).toUpperCase()}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-sm font-medium text-white">
                    {message.username}
                  </span>
                  {message.metadata?.isModerator && (
                    <span className="bg-green-600 text-white text-xs px-1 rounded">
                      MOD
                    </span>
                  )}
                  <span className="text-xs text-gray-500">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-sm text-gray-300 break-words">
                  {message.content}
                </p>
              </div>

              <div className="flex space-x-1">
                <button
                  className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                  title="Delete Message"
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                  title="Timeout User"
                >
                  <Clock className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}

          {chatState.messages.length === 0 && (
            <div className="text-center py-4 text-gray-400">
              No messages yet
            </div>
          )}
        </div>
      </div>

      {/* Active users */}
      <div>
        <h3 className="text-lg font-medium text-white mb-3">Active Users</h3>
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {chatUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center justify-between p-2 bg-dark-700 rounded"
            >
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs">
                    {user.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-white">{user.username}</span>
                {user.role === "moderator" && (
                  <span className="bg-green-600 text-white text-xs px-1 rounded">
                    MOD
                  </span>
                )}
              </div>

              <div className="flex space-x-1">
                <button
                  className="p-1 text-gray-400 hover:text-yellow-400 transition-colors"
                  title="Timeout"
                >
                  <Clock className="w-3 h-3" />
                </button>
                <button
                  className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                  title="Ban"
                >
                  <Ban className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}

          {chatUsers.length === 0 && (
            <div className="text-center py-4 text-gray-400">
              No active users
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatModeration;
