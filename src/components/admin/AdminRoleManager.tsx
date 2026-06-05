"use client";

import { useState } from "react";
import { useUser } from "@/stores/user-store";
import { Shield, Check, AlertTriangle, RefreshCw } from "lucide-react";

const VALID_ROLES = ["viewer", "trusted", "curator", "moderator", "streamer", "admin", "owner"] as const;
type Role = typeof VALID_ROLES[number];

const AdminRoleManager = () => {
  const { state, loadUserFromToken } = useUser();
  const user = state.currentUser;
  const isAdmin = user?.role === "admin" || user?.role === "owner";

  const [targetUsername, setTargetUsername] = useState("");
  const [targetRole, setTargetRole] = useState<Role>("moderator");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isResyncing, setIsResyncing] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSetRole = async () => {
    if (!user || !targetUsername.trim()) return;
    setIsUpdating(true);
    setMessage(null);
    try {
      const token = localStorage.getItem("authToken");
      // Fetch target user ID first
      const searchRes = await fetch(`/api/admin/users?search=${encodeURIComponent(targetUsername.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!searchRes.ok) { setMessage({ type: "error", text: "User not found" }); return; }
      const searchData = await searchRes.json() as { success: boolean; users?: { id: string; username: string }[] };
      const found = searchData.users?.find(u => u.username.toLowerCase() === targetUsername.trim().toLowerCase());
      if (!found) { setMessage({ type: "error", text: `No user found with username "${targetUsername}"` }); return; }

      const res = await fetch("/api/auth/profile?action=update-role", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId: found.id, role: targetRole }),
      });
      const data = await res.json() as { success: boolean; message?: string; error?: string };
      if (res.ok && data.success) {
        setMessage({ type: "success", text: `${found.username} is now ${targetRole}` });
        setTargetUsername("");
      } else {
        setMessage({ type: "error", text: data.error ?? "Failed to update role" });
      }
    } catch (e) {
      setMessage({ type: "error", text: "Request failed — check console" });
      console.error(e);
    } finally {
      setIsUpdating(false);
    }
  };

  // Re-sync current user's role/permissions from the server (picks up any D1 changes)
  const handleResync = async () => {
    setIsResyncing(true);
    try {
      await loadUserFromToken();
      setMessage({ type: "success", text: "Session re-synced from server" });
    } catch {
      setMessage({ type: "error", text: "Resync failed" });
    } finally {
      setIsResyncing(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-slate-950 border border-slate-800 p-6">
        <p className="text-slate-400">Please log in to manage admin roles.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 border border-slate-800 p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Shield className="w-6 h-6 text-untele" />
        <h3 className="text-lg font-medium text-white">Role Management</h3>
      </div>

      {/* Current session info */}
      <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-700">
        <div>
          <p className="text-white font-medium">{user.displayName ?? user.username}</p>
          <p className="text-sm text-slate-400 capitalize">{user.role}</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && <span className="flex items-center gap-1 text-emerald-400 text-sm"><Check className="w-4 h-4" /> Admin</span>}
          <button
            onClick={handleResync}
            disabled={isResyncing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors disabled:opacity-50"
            title="Re-sync role from server"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isResyncing ? "animate-spin" : ""}`} />
            Resync
          </button>
        </div>
      </div>

      {!isAdmin && (
        <div className="p-4 bg-yellow-500/10 border border-yellow-500/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-yellow-200 font-medium">Admin access required to change roles</p>
              <p className="text-yellow-300/80 text-sm mt-1">
                If your account should be admin, click <strong>Resync</strong> above — your session
                may be using a stale token. If that doesn&apos;t fix it, ask an owner to run
                <code className="mx-1 px-1 bg-black/40 text-yellow-200 text-xs">POST /api/auth/init</code>
                to restore seed admin accounts.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Role assignment form (admins only) */}
      {isAdmin && (
        <div className="space-y-3">
          <p className="text-sm text-slate-400 font-medium">Assign role to a user</p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Username"
              value={targetUsername}
              onChange={e => setTargetUsername(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60"
            />
            <select
              value={targetRole}
              onChange={e => setTargetRole(e.target.value as Role)}
              className="px-3 py-2 bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-untele/60"
            >
              {VALID_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <button
            onClick={handleSetRole}
            disabled={isUpdating || !targetUsername.trim()}
            className="w-full px-4 py-2.5 bg-untele hover:bg-red-700 disabled:bg-slate-800 disabled:cursor-not-allowed text-white text-sm font-bold uppercase tracking-wider transition-colors"
          >
            {isUpdating ? "Updating…" : "Set Role"}
          </button>
        </div>
      )}

      {message && (
        <div className={`p-3 border text-sm ${message.type === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-untele/10 border-untele/30 text-untele"}`}>
          {message.text}
        </div>
      )}

      {/* Debug panel */}
      <div className="p-3 bg-black border border-slate-800 text-xs text-slate-500 space-y-0.5">
        <p>ID: {user.id}</p>
        <p>Username: {user.username}</p>
        <p>Role: {user.role}</p>
        <p>chat.moderate: {user.permissions?.includes("chat.moderate") ? "✓ yes" : "✗ no"}</p>
        <p>admin.access: {user.permissions?.includes("admin.access") ? "✓ yes" : "✗ no"}</p>
      </div>
    </div>
  );
};

export default AdminRoleManager;
