"use client";

import { useState } from "react";
import { useUser } from "@/stores/user-store";
import { ChatMessage } from "@/types";
import { cn } from "@/lib/utils";
import {
  MoreVertical,
  Trash2,
  Ban,
  Clock,
  AlertTriangle,
  Flag,
  Eye,
  UserX,
  MessageSquareX,
} from "lucide-react";

interface MessageModerationMenuProps {
  message: ChatMessage;
  onAction?: (action: string, messageId: string, userId: string) => void;
  className?: string;
}

interface ModerationAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: string;
  color: string;
  description: string;
  requiresConfirmation?: boolean;
  permission: string;
}

const MessageModerationMenu = ({
  message,
  onAction,
  className,
}: MessageModerationMenuProps) => {
  const { hasPermission, state } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState<string | null>(null);

  const moderationActions: ModerationAction[] = [
    {
      id: "delete",
      label: "Delete Message",
      icon: <Trash2 className="w-4 h-4" />,
      action: "message.delete",
      color: "text-red-400 hover:text-red-300",
      description: "Remove this message from chat",
      permission: "chat.delete",
    },
    {
      id: "flag",
      label: "Flag Message",
      icon: <Flag className="w-4 h-4" />,
      action: "message.flag",
      color: "text-yellow-400 hover:text-yellow-300",
      description: "Flag this message for review",
      permission: "chat.moderate",
    },
    {
      id: "timeout_1m",
      label: "Timeout 1min",
      icon: <Clock className="w-4 h-4" />,
      action: "user.timeout.1",
      color: "text-orange-400 hover:text-orange-300",
      description: "Timeout user for 1 minute",
      requiresConfirmation: true,
      permission: "chat.timeout",
    },
    {
      id: "timeout_5m",
      label: "Timeout 5min",
      icon: <Clock className="w-4 h-4" />,
      action: "user.timeout.5",
      color: "text-orange-400 hover:text-orange-300",
      description: "Timeout user for 5 minutes",
      requiresConfirmation: true,
      permission: "chat.timeout",
    },
    {
      id: "timeout_30m",
      label: "Timeout 30min",
      icon: <Clock className="w-4 h-4" />,
      action: "user.timeout.30",
      color: "text-orange-400 hover:text-orange-300",
      description: "Timeout user for 30 minutes",
      requiresConfirmation: true,
      permission: "chat.timeout",
    },
    {
      id: "timeout_1h",
      label: "Timeout 1hr",
      icon: <Clock className="w-4 h-4" />,
      action: "user.timeout.60",
      color: "text-orange-400 hover:text-orange-300",
      description: "Timeout user for 1 hour",
      requiresConfirmation: true,
      permission: "chat.timeout",
    },
    {
      id: "ban",
      label: "Ban User",
      icon: <Ban className="w-4 h-4" />,
      action: "user.ban",
      color: "text-red-400 hover:text-red-300",
      description: "Permanently ban this user",
      requiresConfirmation: true,
      permission: "chat.ban",
    },
    {
      id: "warn",
      label: "Warn User",
      icon: <AlertTriangle className="w-4 h-4" />,
      action: "user.warn",
      color: "text-yellow-400 hover:text-yellow-300",
      description: "Send a warning to this user",
      permission: "chat.moderate",
    },
    {
      id: "view_history",
      label: "View History",
      icon: <Eye className="w-4 h-4" />,
      action: "user.history",
      color: "text-blue-400 hover:text-blue-300",
      description: "View user's message history",
      permission: "user.history.view",
    },
  ];

  const availableActions = moderationActions.filter(
    (action) =>
      hasPermission(action.permission) &&
      message.userId !== state.currentUser?.id
  );

  const handleAction = async (action: ModerationAction) => {
    if (action.requiresConfirmation && showConfirmation !== action.id) {
      setShowConfirmation(action.id);
      return;
    }

    try {
      let apiAction = action.action;
      let duration: number | undefined;

      // Extract duration from timeout actions
      if (action.action.startsWith("user.timeout.")) {
        const durationStr = action.action.split(".")[2];
        if (durationStr) {
          duration = parseInt(durationStr);
        }
        apiAction = "user.timeout";
      }

      if (action.action.startsWith("message.")) {
        // Message-level actions
        const response = await fetch("/api/chat/moderation", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
          },
          body: JSON.stringify({
            action: apiAction,
            targetType: "message",
            targetId: message.id,
            reason: `Moderation action on message: "${message.content.substring(0, 50)}..."`,
            roomId: "main",
          }),
        });

        if (response.ok) {
          onAction?.(action.action, message.id, message.userId);
        }
      } else if (action.action.startsWith("user.")) {
        // User-level actions
        const response = await fetch("/api/chat/moderation", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
          },
          body: JSON.stringify({
            action: apiAction,
            targetType: "user",
            targetId: message.userId,
            reason: `Moderation action triggered by message: "${message.content.substring(0, 50)}..."`,
            duration,
            roomId: "main",
          }),
        });

        if (response.ok) {
          onAction?.(action.action, message.id, message.userId);
        }
      }

      setIsOpen(false);
      setShowConfirmation(null);
    } catch (error) {
      console.error("Error performing moderation action:", error);
    }
  };

  if (availableActions.length === 0) {
    return null;
  }

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-1 text-gray-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
        title="Moderation Actions"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => {
              setIsOpen(false);
              setShowConfirmation(null);
            }}
          />

          {/* Menu */}
          <div className="absolute right-0 top-full mt-1 z-20 bg-gray-800 border border-gray-600 rounded-lg shadow-lg min-w-48">
            <div className="py-1">
              {/* Message Info */}
              <div className="px-3 py-2 border-b border-gray-600">
                <div className="text-xs text-gray-400">
                  Message by {message.username}
                </div>
                <div className="text-xs text-gray-500 truncate max-w-40">
                  &quot;{message.content}&quot;
                </div>
              </div>

              {/* Actions */}
              {availableActions.map((action) => (
                <div key={action.id}>
                  <button
                    onClick={() => handleAction(action)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors",
                      action.color,
                      "hover:bg-gray-700"
                    )}
                    title={action.description}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>

                  {/* Confirmation */}
                  {showConfirmation === action.id && (
                    <div className="px-3 py-2 bg-gray-700 border-t border-gray-600">
                      <div className="text-xs text-gray-300 mb-2">
                        Are you sure you want to {action.label.toLowerCase()}?
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAction(action)}
                          className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition-colors"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setShowConfirmation(null)}
                          className="px-2 py-1 bg-gray-600 hover:bg-gray-500 text-white text-xs rounded transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MessageModerationMenu;
