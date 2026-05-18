"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/stores/user-store";
import { Permission } from "@/types";
import { Shield, Loader2 } from "lucide-react";
import { ScheduleManager } from "@/components/admin/ScheduleManager";

const AdminSchedulePage = () => {
  const { state } = useUser();
  const { currentUser: user, isLoading } = state;
  const router = useRouter();

  useEffect(() => {
    if (isLoading) { return; }

    const hasToken = typeof window !== "undefined" && localStorage.getItem("authToken");
    if (!user && !hasToken) { router.push("/login"); return; }
    if (!user && hasToken) { return; }

    const isAdmin = user?.role === "admin" || user?.role === "owner";
    const hasAccess = user?.permissions?.includes("admin.access" as Permission) ?? false;
    if (!isAdmin && !hasAccess) { router.push("/"); return; }
  }, [user, isLoading, router]);

  // Loading state
  if (isLoading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-slate-500 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  const hasToken = typeof window !== "undefined" && localStorage.getItem("authToken");

  // Not authed
  if (!user && !hasToken) { return null; }

  // Waiting for user object after token found
  if (!user && hasToken) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-slate-500 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Verifying credentials...</p>
        </div>
      </div>
    );
  }

  const isAdmin = user?.role === "admin" || user?.role === "owner";
  const hasAccess = user?.permissions?.includes("admin.access" as Permission) ?? false;

  // Access denied
  if (!isAdmin && !hasAccess) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 bg-[var(--color-untele,#e53e3e)]/10 border border-[var(--color-untele,#e53e3e)]/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-[var(--color-untele,#e53e3e)]" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Access Denied</h2>
          <p className="text-slate-400 text-sm">You need admin access to manage the schedule.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <ScheduleManager />
    </div>
  );
};

export default AdminSchedulePage;
