"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import {
  Shield,
  Ban,
  Clock,
  MessageSquareX,
  Users,
  Filter,
  Settings,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Trash2,
  UserX,
  Timer,
} from "lucide-react";
import AppealSystem from "./AppealSystem";
import ModerationLogs from "./ModerationLogs";
import ChatFilterManager from "./ChatFilterManager";

interface ModerationPanelProps {
  roomId?: string;
  className?: string;
  onClose?: () => void;
}

interface ModerationStats {
  totalActions: number;
  actionsToday: number;
  activeTimeouts: number;
  activeBans: number;
  pendingAppeals: number;
  actionsByType: Record<string, number>;
}

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: string;
  color: string;
  description: string;
}

const ModerationPanel = ({
  roomId = "main",
  className,
  onClose,
}: ModerationPanelProps) => {
  const { hasPermission, state } = useUser();
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "actions" | "filters" | "appeals" | "logs"
  >("actions");

  const canModerate = hasPermission("chat.moderate");
  const canManageFilters = hasPermission("chat.filter.manage");
  const canViewAppeals = hasPermission("moderation.appeals.manage");
  const canViewLogs = hasPermission("moderation.log.view");

  useEffect(() => {
    if (canModerate) {
      fetchModerationStats();
    }
  }, [canModerate]);

  const fetchModerationStats = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/moderation", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
        },
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
          data?: {
            totalModerationActions?: number;
            actionsToday?: number;
            activeTimeouts?: number;
            activeBans?: number;
            pendingAppeals?: number;
            actionsByType?: Record<string, number>;
          };
        };
        if (result.success) {
          setStats({
            totalActions: result.data?.totalModerationActions ?? 0,
            actionsToday: result.data?.actionsToday ?? 0,
            activeTimeouts: result.data?.activeTimeouts ?? 0,
            activeBans: result.data?.activeBans ?? 0,
            pendingAppeals: result.data?.pendingAppeals ?? 0,
            actionsByType: result.data?.actionsByType ?? {},
          });
          setError(null);
        } else {
          setError(result.error ?? "Failed to fetch moderation stats");
        }
      } else {
        setError("Failed to fetch moderation stats");
      }
    } catch (err) {
      console.error("Error fetching moderation stats:", err);
      setError("Failed to fetch moderation stats");
    } finally {
      setIsLoading(false);
    }
  };

  const quickActions: QuickAction[] = [
    {
      id: "slowmode",
      label: "Slow Mode",
      icon: <Timer className="w-4 h-4" />,
      action: "room.slowmode.enable",
      color: "bg-yellow-600 hover:bg-yellow-700",
      description: "Enable slow mode to limit message frequency",
    },
    {
      id: "clear_chat",
      label: "Clear Chat",
      icon: <MessageSquareX className="w-4 h-4" />,
      action: "room.clear",
      color: "bg-orange-600 hover:bg-orange-700",
      description: "Clear all messages in the chat",
    },
    {
      id: "timeout_user",
      label: "Timeout User",
      icon: <Clock className="w-4 h-4" />,
      action: "user.timeout",
      color: "bg-blue-600 hover:bg-blue-700",
      description: "Temporarily restrict a user from chatting",
    },
    {
      id: "ban_user",
      label: "Ban User",
      icon: <Ban className="w-4 h-4" />,
      action: "user.ban",
      color: "bg-red-600 hover:bg-red-700",
      description: "Permanently ban a user from the chat",
    },
  ];

  const handleQuickAction = async (action: QuickAction) => {
    // This would open a modal or form for the specific action
    console.log("Quick action:", action);
  };

  if (!canModerate) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            Access Denied
          </h3>
          <p className="text-gray-400">
            You don&apos;t have permission to access moderation tools.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-gray-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-blue-500" />
          <h3 className="text-lg font-semibold text-white">Moderation Panel</h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white transition-colors"
          >
            <XCircle className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="p-4 border-b border-gray-700">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">
                {stats.totalActions}
              </div>
              <div className="text-xs text-gray-400">Total Actions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {stats.actionsToday}
              </div>
              <div className="text-xs text-gray-400">Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-400">
                {stats.activeTimeouts}
              </div>
              <div className="text-xs text-gray-400">Active Timeouts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">
                {stats.activeBans}
              </div>
              <div className="text-xs text-gray-400">Active Bans</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">
                {stats.pendingAppeals}
              </div>
              <div className="text-xs text-gray-400">Pending Appeals</div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="p-4 border-b border-gray-700">
        <h4 className="text-sm font-medium text-gray-300 mb-3">
          Quick Actions
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => handleQuickAction(action)}
              className={cn(
                "flex flex-col items-center gap-2 p-3 rounded-lg text-white transition-colors",
                action.color
              )}
              title={action.description}
            >
              {action.icon}
              <span className="text-xs font-medium">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {[
          {
            id: "actions",
            label: "Actions",
            icon: <Shield className="w-4 h-4" />,
          },
          {
            id: "filters",
            label: "Filters",
            icon: <Filter className="w-4 h-4" />,
            permission: "chat.filter.manage",
          },
          {
            id: "appeals",
            label: "Appeals",
            icon: <AlertTriangle className="w-4 h-4" />,
            permission: "moderation.appeals.manage",
          },
          {
            id: "logs",
            label: "Logs",
            icon: <Eye className="w-4 h-4" />,
            permission: "moderation.log.view",
          },
        ].map((tab) => {
          if (tab.permission && !hasPermission(tab.permission)) {
            return null;
          }

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "text-blue-400 border-b-2 border-blue-400"
                  : "text-gray-400 hover:text-white"
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-4">
        {activeTab === "actions" && (
          <div className="space-y-4">
            <div className="text-center py-8">
              <Shield className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">
                Moderation actions will appear here
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Use quick actions above or right-click on messages for
                moderation options
              </p>
            </div>
          </div>
        )}

        {activeTab === "filters" && canManageFilters && <ChatFilterManager />}

        {activeTab === "appeals" && canViewAppeals && <AppealSystem />}

        {activeTab === "logs" && canViewLogs && <ModerationLogs />}
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 border-t border-gray-700">
          <div className="bg-red-900/20 border border-red-700 rounded p-3">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-400 mr-2" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModerationPanel;
