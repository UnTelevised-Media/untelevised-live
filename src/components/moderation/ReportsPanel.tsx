"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Flag, RefreshCw, Trash2, CheckCircle, XCircle, Search, AlertTriangle } from "lucide-react";

interface Report {
  id: string;
  message_id: string;
  message_content: string;
  message_author_id: string;
  reporter_id: string;
  reporter_username: string;
  reason: string;
  notes: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

const REASON_LABELS: Record<string, string> = {
  inappropriate: "Inappropriate",
  harassment:    "Harassment",
  spam:          "Spam",
  hate_speech:   "Hate Speech",
  other:         "Other",
};

const STATUS_COLORS: Record<string, string> = {
  pending:    "text-amber-400 bg-amber-900/20 border-amber-800/40",
  actioned:   "text-emerald-400 bg-emerald-900/20 border-emerald-800/40",
  dismissed:  "text-slate-400 bg-slate-800/40 border-slate-700/40",
};

export default function ReportsPanel() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [pendingCount, setPendingCount] = useState(0);
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("authToken");
      const res = await fetch(`/api/moderation/reports?status=${statusFilter}&limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { setError("Failed to fetch reports"); return; }
      const data = await res.json() as { success: boolean; reports?: Report[]; pendingCount?: number; error?: string };
      if (data.success) {
        setReports(data.reports ?? []);
        setPendingCount(data.pendingCount ?? 0);
      } else {
        setError(data.error ?? "Failed to fetch reports");
      }
    } catch {
      setError("Request failed");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleAction = async (reportId: string, action: "dismiss" | "delete_message" | "action_taken") => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    setProcessing(reportId);
    try {
      const res = await fetch(`/api/moderation/reports/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: action === "dismiss" ? "dismissed" : "actioned" } : r));
        setPendingCount(prev => Math.max(0, prev - 1));
      }
    } catch { /* non-fatal */ }
    finally { setProcessing(null); }
  };

  const filtered = reports.filter(r => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return r.reporter_username.toLowerCase().includes(q) ||
      r.message_content.toLowerCase().includes(q) ||
      r.reason.toLowerCase().includes(q);
  });

  return (
    <div className="bg-slate-950 border border-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Flag className="w-5 h-5 text-amber-400" />
          <h3 className="text-lg font-black text-white uppercase tracking-widest">Message Reports</h3>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 bg-amber-900/40 text-amber-400 border border-amber-800/50 text-xs font-bold">
              {pendingCount} pending
            </span>
          )}
        </div>
        <button onClick={fetchReports} className="p-1.5 text-slate-400 hover:text-white transition-colors" title="Refresh">
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-800">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search reports…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-untele/60"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-untele/60"
        >
          <option value="pending">Pending</option>
          <option value="actioned">Actioned</option>
          <option value="dismissed">Dismissed</option>
          <option value="all">All</option>
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-900/20 border border-red-800/50 text-red-400 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* List */}
      <div className="divide-y divide-slate-800">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500 text-sm gap-2">
            <Flag className="w-8 h-8 text-slate-700" />
            No reports found
          </div>
        ) : (
          filtered.map(report => (
            <div key={report.id} className="px-6 py-4 hover:bg-slate-900/40 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  {/* Reported message */}
                  <p className="text-sm text-white font-medium mb-1 line-clamp-2">
                    &ldquo;{report.message_content}&rdquo;
                  </p>

                  {/* Meta */}
                  <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                    <span>
                      Reported by <span className="text-slate-300">{report.reporter_username}</span>
                    </span>
                    <span className="px-1.5 py-0.5 bg-slate-800 text-slate-300 border border-slate-700">
                      {REASON_LABELS[report.reason] ?? report.reason}
                    </span>
                    <span>{new Date(report.created_at).toLocaleString()}</span>
                    <span className={cn("px-1.5 py-0.5 border text-[10px] font-bold uppercase", STATUS_COLORS[report.status] ?? STATUS_COLORS.dismissed)}>
                      {report.status}
                    </span>
                  </div>

                  {report.notes && (
                    <p className="text-xs text-slate-400 mt-1 italic">&ldquo;{report.notes}&rdquo;</p>
                  )}
                </div>

                {/* Actions */}
                {report.status === "pending" && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleAction(report.id, "delete_message")}
                      disabled={processing === report.id}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-red-900/30 hover:bg-red-900/60 text-red-400 text-xs border border-red-800/50 transition-colors disabled:opacity-50"
                      title="Delete message & action report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Msg
                    </button>
                    <button
                      onClick={() => handleAction(report.id, "action_taken")}
                      disabled={processing === report.id}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-900/30 hover:bg-emerald-900/60 text-emerald-400 text-xs border border-emerald-800/50 transition-colors disabled:opacity-50"
                      title="Mark as actioned (e.g. user already banned)"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Actioned
                    </button>
                    <button
                      onClick={() => handleAction(report.id, "dismiss")}
                      disabled={processing === report.id}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs border border-slate-700 transition-colors disabled:opacity-50"
                      title="Dismiss report"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
