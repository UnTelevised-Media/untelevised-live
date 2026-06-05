"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import {
  Shield,
  Ban,
  Clock,
  MessageSquareX,
  Filter,
  AlertTriangle,
  XCircle,
  Eye,
  Timer,
  VolumeX,
  CheckCircle,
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
  roomId: _roomId = "main",
  className,
  onClose,
}: ModerationPanelProps) => {
  const { hasPermission } = useUser();
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"actions" | "filters" | "appeals" | "logs">("actions");
  const [actionUsername, setActionUsername] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [actionDuration, setActionDuration] = useState(30);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [slowModeActive, setSlowModeActive] = useState(false);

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
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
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
        if (result.success && result.data) {
          const d = result.data;
          setStats({
            totalActions: d.totalActions ?? d.totalModerationActions ?? 0,
            actionsToday: d.actionsToday ?? 0,
            activeTimeouts: d.activeTimeouts ?? 0,
            activeBans: d.activeBans ?? 0,
            pendingAppeals: d.pendingAppeals ?? 0,
            actionsByType: d.actionsByType ?? {},
          });
          setError(null);
        } else {
          setError((result as any).error ?? "Failed to fetch moderation stats");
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

  const execModAction = async (action: string, targetUsername?: string, duration?: number, reason?: string) => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    setActionStatus("...");
    try {
      const res = await fetch("/api/chat/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action, targetType: "user", targetId: (targetUsername ?? actionUsername), roomId: _roomId, duration, reason: (reason ?? actionReason) || undefined }),
      });
      const data = await res.json() as { success?: boolean; error?: string };
      if (res.ok && data.success) {
        setActionStatus(`✓ ${action.replace("user.", "").replace("room.", "")} done`);
        setActionUsername("");
        setActionReason("");
        fetchModerationStats();
        setTimeout(() => setActionStatus(null), 3000);
      } else {
        setActionStatus(`✗ ${data.error ?? "failed"}`);
        setTimeout(() => setActionStatus(null), 3000);
      }
    } catch {
      setActionStatus("✗ request failed");
      setTimeout(() => setActionStatus(null), 3000);
    }
  };

  const handleQuickAction = async (action: QuickAction) => {
    if (action.action === "room.slowmode.enable") {
      await execModAction(slowModeActive ? "room.slowmode.disable" : "room.slowmode.enable", undefined, 30);
      setSlowModeActive(prev => !prev);
    }
    // Other quick actions scroll to the form below
  };

  if (!canModerate) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <Shield className="w-12 h-12 text-untele mx-auto mb-4" />
          <h3 className="text-lg font-black text-white mb-2">
            Access Denied
          </h3>
          <p className="text-slate-400">
            You don&apos;t have permission to access moderation tools.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-slate-950 border border-slate-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-untele" />
          <h3 className="text-lg font-black text-white">Moderation Panel</h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white transition-colors"
          >
            <XCircle className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="p-4 border-b border-slate-700">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-black text-white">
                {stats.totalActions}
              </div>
              <div className="text-xs text-slate-400">Total Actions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-black text-blue-400">
                {stats.actionsToday}
              </div>
              <div className="text-xs text-slate-400">Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-black text-orange-400">
                {stats.activeTimeouts}
              </div>
              <div className="text-xs text-slate-400">Active Timeouts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-black text-red-400">
                {stats.activeBans}
              </div>
              <div className="text-xs text-slate-400">Active Bans</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-black text-yellow-400">
                {stats.pendingAppeals}
              </div>
              <div className="text-xs text-slate-400">Pending Appeals</div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="p-4 border-b border-slate-700">
        <h4 className="text-sm font-medium text-slate-300 mb-3">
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
      <div className="flex border-b border-slate-700">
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
                  ? "text-untele border-b-2 border-untele"
                  : "text-slate-400 hover:text-white"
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
          <div className="space-y-5">
            {/* Target input */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-400">Target Username</label>
              <input
                type="text"
                placeholder="Enter username…"
                value={actionUsername}
                onChange={e => setActionUsername(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-400">Reason (optional)</label>
              <input
                type="text"
                placeholder="Reason for action…"
                value={actionReason}
                onChange={e => setActionReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60"
              />
            </div>

            {/* Timeout duration */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-400">Timeout Duration</label>
              <div className="flex gap-2 flex-wrap">
                {[5, 10, 30, 60, 1440].map(m => (
                  <button
                    key={m}
                    onClick={() => setActionDuration(m)}
                    className={`px-3 py-1.5 text-xs border transition-colors ${actionDuration === m ? "bg-untele border-untele text-white" : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500"}`}
                  >
                    {m < 60 ? `${m}m` : m === 60 ? "1hr" : "24hr"}
                  </button>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => execModAction("user.warn")}
                disabled={!actionUsername.trim()}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-yellow-700 hover:bg-yellow-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
              >
                <AlertTriangle className="w-4 h-4" /> Warn
              </button>
              <button
                onClick={() => execModAction("user.mute")}
                disabled={!actionUsername.trim()}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-amber-700 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
              >
                <VolumeX className="w-4 h-4" /> Mute
              </button>
              <button
                onClick={() => execModAction("user.timeout", undefined, actionDuration)}
                disabled={!actionUsername.trim()}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-orange-700 hover:bg-orange-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
              >
                <Clock className="w-4 h-4" /> Timeout
              </button>
              <button
                onClick={() => execModAction("user.kick")}
                disabled={!actionUsername.trim()}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-blue-700 hover:bg-blue-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
              >
                <XCircle className="w-4 h-4" /> Kick
              </button>
              <button
                onClick={() => execModAction("user.ban")}
                disabled={!actionUsername.trim()}
                className="col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 bg-red-700 hover:bg-red-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-bold transition-colors"
              >
                <Ban className="w-4 h-4" /> Ban User
              </button>
              <button
                onClick={() => execModAction("user.unban")}
                disabled={!actionUsername.trim()}
                className="col-span-2 flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-emerald-400 text-sm transition-colors border border-slate-700"
              >
                <CheckCircle className="w-4 h-4" /> Unban User
              </button>
            </div>

            {actionStatus && (
              <div className={`px-3 py-2 text-sm font-medium text-center ${actionStatus.startsWith("✓") ? "bg-emerald-900/30 text-emerald-400 border border-emerald-800/50" : "bg-red-900/30 text-red-400 border border-red-800/50"}`}>
                {actionStatus}
              </div>
            )}

            {/* Slow mode quick toggle */}
            <div className="border-t border-slate-800 pt-4">
              <button
                onClick={() => execModAction(slowModeActive ? "room.slowmode.disable" : "room.slowmode.enable", undefined, 30)}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors border ${slowModeActive ? "bg-yellow-900/30 text-yellow-400 border-yellow-800/50 hover:bg-yellow-900/50" : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"}`}
              >
                <Timer className="w-4 h-4" />
                {slowModeActive ? "Disable Slow Mode" : "Enable Slow Mode (30s)"}
              </button>
            </div>

            {/* Clear Chat */}
            <button
              onClick={() => execModAction("room.clear", undefined, undefined, "moderator cleared chat")}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-sm transition-colors"
            >
              <MessageSquareX className="w-4 h-4" /> Clear Chat
            </button>
          </div>
        )}

        {activeTab === "filters" && canManageFilters && <ChatFilterManager />}

        {activeTab === "appeals" && canViewAppeals && <AppealSystem />}

        {activeTab === "logs" && canViewLogs && <ModerationLogs />}
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 border-t border-slate-700">
          <div className="bg-untele/10 border border-untele/30 rounded-lg p-3">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-untele mr-2" />
              <p className="text-untele text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModerationPanel;
