"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { X, Search, Shield, Crown, Star, User, Clock, Ban, VolumeX, AlertTriangle, LogOut, ChevronDown } from "lucide-react";

interface ActiveUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string | null;
  role: string;
  lastActiveAt: string;
}

interface ChatUsersDrawerProps {
  open: boolean;
  onClose: () => void;
  roomId: string;
  currentUserId: string | null;
  isModerator: boolean;
}

const ROLE_BADGE: Record<string, { label: string; className: string }> = {
  owner:     { label: "OWNER", className: "bg-yellow-600/30 text-yellow-400 border-yellow-600/40" },
  admin:     { label: "ADMIN", className: "bg-red-600/30 text-red-400 border-red-600/40" },
  moderator: { label: "MOD",   className: "bg-emerald-600/30 text-emerald-400 border-emerald-600/40" },
  streamer:  { label: "LIVE",  className: "bg-purple-600/30 text-purple-400 border-purple-600/40" },
  curator:   { label: "CUR",   className: "bg-blue-600/30 text-blue-400 border-blue-600/40" },
  trusted:   { label: "TRUST", className: "bg-slate-600/30 text-slate-300 border-slate-600/40" },
};

const AVATAR_COLORS = [
  "bg-ruby-600", "bg-azure-600", "bg-emerald-600", "bg-amethyst-600",
  "bg-sapphire-600", "bg-copper-600", "bg-forest-600", "bg-midnight-500",
];

function getAvatarColor(id: string) {
  const hash = id.split("").reduce((a, b) => a + b.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

const TIMEOUT_OPTIONS = [
  { label: "5 min",  value: 5 },
  { label: "30 min", value: 30 },
  { label: "1 hr",   value: 60 },
  { label: "24 hr",  value: 1440 },
];

export default function ChatUsersDrawer({ open, onClose, roomId, currentUserId, isModerator }: ChatUsersDrawerProps) {
  const [users, setUsers] = useState<ActiveUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<Record<string, string>>({});

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/chat/users?roomId=${roomId}`);
      if (res.ok) {
        const data = await res.json() as { success: boolean; users?: ActiveUser[] };
        if (data.success && data.users) setUsers(data.users);
      }
    } catch { /* non-fatal */ }
    finally { setLoading(false); }
  }, [roomId]);

  useEffect(() => {
    if (open) {
      fetchUsers();
      const interval = setInterval(fetchUsers, 30000);
      return () => clearInterval(interval);
    }
  }, [open, fetchUsers]);

  const performModAction = useCallback(async (
    userId: string,
    action: string,
    duration?: number,
    reason?: string
  ) => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    setActionStatus(prev => ({ ...prev, [userId]: "..." }));
    try {
      const res = await fetch("/api/chat/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({
          action,
          targetType: "user",
          targetId: userId,
          roomId,
          duration,
          reason,
        }),
      });

      const label = action.replace("user.", "").replace(".", " ");
      if (res.ok) {
        setActionStatus(prev => ({ ...prev, [userId]: `✓ ${label}` }));
        setTimeout(() => {
          setActionStatus(prev => { const n = { ...prev }; delete n[userId]; return n; });
          setOpenMenuId(null);
          fetchUsers();
        }, 1500);
      } else {
        setActionStatus(prev => ({ ...prev, [userId]: "failed" }));
        setTimeout(() => setActionStatus(prev => { const n = { ...prev }; delete n[userId]; return n; }), 2000);
      }
    } catch {
      setActionStatus(prev => { const n = { ...prev }; delete n[userId]; return n; });
    }
  }, [roomId, fetchUsers]);

  const filtered = users.filter(u =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.displayName.toLowerCase().includes(search.toLowerCase())
  );

  const RoleIcon = ({ role }: { role: string }) => {
    if (role === "owner" || role === "admin") return <Crown className="w-3 h-3" />;
    if (role === "moderator") return <Shield className="w-3 h-3" />;
    if (role === "streamer") return <Star className="w-3 h-3" />;
    return <User className="w-3 h-3" />;
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "absolute inset-0 bg-black/50 z-20 transition-opacity duration-200",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div
        className={cn(
          "absolute inset-y-0 left-0 z-30 w-64 bg-slate-950 border-r border-slate-700 flex flex-col transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex-shrink-0">
          <div className="h-0.5 bg-gradient-to-r from-untele via-untele/60 to-transparent" />
          <div className="flex items-center justify-between px-3 py-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-azure-400" />
              <span className="text-xs font-black uppercase tracking-widest text-white">
                Chatters
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                ({users.length})
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="flex-shrink-0 px-3 py-2 border-b border-slate-800">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search users…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-7 pr-3 py-1.5 bg-slate-900 border border-slate-700 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
            />
          </div>
        </div>

        {/* User list */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {loading && users.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-slate-500 text-xs">
              Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-500 text-xs gap-1">
              <User className="w-6 h-6 text-slate-600" />
              <span>No users found</span>
            </div>
          ) : (
            <div className="py-1">
              {filtered.map(user => {
                const isMe = user.id === currentUserId;
                const badge = ROLE_BADGE[user.role];
                const status = actionStatus[user.id];

                return (
                  <div key={user.id} className="relative">
                    <div className={cn(
                      "flex items-center gap-2 px-3 py-2 hover:bg-slate-900/60 transition-colors",
                      isMe && "opacity-60"
                    )}>
                      {/* Avatar */}
                      <div className={cn(
                        "flex-shrink-0 w-7 h-7 flex items-center justify-center text-white text-xs font-bold",
                        getAvatarColor(user.id)
                      )}>
                        {user.username.charAt(0).toUpperCase()}
                      </div>

                      {/* Name + role */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold text-white truncate">
                            {user.displayName}
                          </span>
                          {isMe && (
                            <span className="text-[9px] text-slate-500">(you)</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <RoleIcon role={user.role} />
                          {badge ? (
                            <span className={cn("text-[9px] px-1 border font-bold", badge.className)}>
                              {badge.label}
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-500 capitalize">{user.role}</span>
                          )}
                        </div>
                      </div>

                      {/* Mod menu button */}
                      {isModerator && !isMe && (
                        <button
                          onClick={() => setOpenMenuId(openMenuId === user.id ? null : user.id)}
                          className="flex-shrink-0 p-1 text-slate-500 hover:text-slate-200 transition-colors"
                        >
                          <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", openMenuId === user.id && "rotate-180")} />
                        </button>
                      )}
                    </div>

                    {/* Action status */}
                    {status && (
                      <div className="px-3 pb-1 text-[10px] text-emerald-400 font-medium">{status}</div>
                    )}

                    {/* Mod actions dropdown */}
                    {isModerator && !isMe && openMenuId === user.id && (
                      <div className="mx-3 mb-2 bg-slate-900 border border-slate-700 rounded overflow-hidden">
                        <div className="px-2 py-1.5 border-b border-slate-800 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          Mod Actions
                        </div>

                        {/* Timeout submenu */}
                        <div className="border-b border-slate-800">
                          <div className="px-2 py-1 text-[10px] text-slate-500 font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Timeout
                          </div>
                          <div className="flex flex-wrap gap-1 px-2 pb-1.5">
                            {TIMEOUT_OPTIONS.map(opt => (
                              <button
                                key={opt.value}
                                onClick={() => performModAction(user.id, "user.timeout", opt.value, "timeout")}
                                className="px-1.5 py-0.5 bg-slate-800 hover:bg-amber-900/40 text-slate-300 hover:text-amber-300 text-[10px] border border-slate-700 hover:border-amber-700/50 transition-colors"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Single actions */}
                        <button
                          onClick={() => performModAction(user.id, "user.mute", undefined, "muted by moderator")}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors text-left"
                        >
                          <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                          Mute
                        </button>

                        <button
                          onClick={() => performModAction(user.id, "user.warn", undefined, "warned by moderator")}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors text-left"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-yellow-400" />
                          Warn
                        </button>

                        <button
                          onClick={() => performModAction(user.id, "user.kick", undefined, "kicked by moderator")}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors text-left"
                        >
                          <LogOut className="w-3.5 h-3.5 text-orange-400" />
                          Kick
                        </button>

                        <button
                          onClick={() => performModAction(user.id, "user.ban", undefined, "banned by moderator")}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors text-left border-t border-slate-800"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Ban
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-3 py-2 border-t border-slate-800 text-[10px] text-slate-600 text-center">
          Active in last 60 min
        </div>
      </div>
    </>
  );
}
