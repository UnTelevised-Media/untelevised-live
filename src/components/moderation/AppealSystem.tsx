"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { ModerationAppeal } from "@/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  User,
  Calendar,
  RefreshCw,
  Eye,
  FileText,
} from "lucide-react";

interface AppealSystemProps {
  className?: string;
}

const AppealSystem = ({ className }: AppealSystemProps) => {
  const { hasPermission, state } = useUser();
  const [appeals, setAppeals] = useState<ModerationAppeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAppeal, setSelectedAppeal] = useState<ModerationAppeal | null>(
    null
  );
  const [reviewNote, setReviewNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const canManageAppeals = hasPermission("moderation.appeals.manage");

  useEffect(() => {
    if (canManageAppeals) {
      fetchAppeals();
    }
  }, [canManageAppeals]);

  const fetchAppeals = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/moderation/appeals", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
        },
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          data?: ModerationAppeal[];
          error?: string;
        };
        if (result.success) {
          setAppeals(result.data ?? []);
          setError(null);
        } else {
          setError(result.error ?? "Failed to fetch appeals");
        }
      } else {
        setError("Failed to fetch appeals");
      }
    } catch (err) {
      console.error("Error fetching appeals:", err);
      setError("Failed to fetch appeals");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAppealAction = async (
    appealId: string,
    action: "approve" | "deny"
  ) => {
    if (!selectedAppeal || !reviewNote.trim()) {
      return;
    }

    try {
      setIsProcessing(true);
      const response = await fetch(`/api/moderation/appeals/${appealId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("sessionToken")}`,
        },
        body: JSON.stringify({
          action,
          reviewNote: reviewNote.trim(),
        }),
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
        };
        if (result.success) {
          // Update the appeal in the list
          setAppeals((prev) =>
            prev.map((appeal) =>
              appeal.id === appealId
                ? {
                    ...appeal,
                    status:
                      action === "approve" ? "approved" : ("denied" as const),
                    reviewedBy: state.currentUser?.id ?? "",
                    reviewedAt: new Date().toISOString(),
                    reviewerNotes: reviewNote.trim(),
                  }
                : appeal
            )
          );
          setSelectedAppeal(null);
          setReviewNote("");
          setError(null);
        } else {
          setError(result.error ?? `Failed to ${action} appeal`);
        }
      } else {
        setError(`Failed to ${action} appeal`);
      }
    } catch (err) {
      console.error(`Error ${action}ing appeal:`, err);
      setError(`Failed to ${action} appeal`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case "pending":
        return "text-yellow-400 bg-yellow-900/20";
      case "approved":
        return "text-green-400 bg-green-900/20";
      case "denied":
        return "text-red-400 bg-red-900/20";
      default:
        return "text-gray-400 bg-gray-900/20";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4" />;
      case "approved":
        return <CheckCircle className="w-4 h-4" />;
      case "denied":
        return <XCircle className="w-4 h-4" />;
      default:
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  if (!canManageAppeals) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            Access Denied
          </h3>
          <p className="text-gray-400">
            You don&apos;t have permission to manage appeals.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("bg-gray-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-500" />
          <p className="text-gray-400">Loading appeals...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-gray-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <FileText className="w-6 h-6 text-blue-500" />
          <h3 className="text-xl font-semibold text-white">
            Appeal Management
          </h3>
        </div>
        <button
          onClick={fetchAppeals}
          className="p-2 text-gray-400 hover:text-white transition-colors"
          title="Refresh Appeals"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-6 border-b border-gray-700">
          <div className="bg-red-900/20 border border-red-700 rounded p-3">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-400 mr-2" />
              <p className="text-red-400">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Appeals List */}
      <div className="p-6">
        {appeals.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No appeals to review</p>
          </div>
        ) : (
          <div className="space-y-4">
            {appeals.map((appeal) => (
              <div
                key={appeal.id}
                className="bg-gray-700/50 rounded-lg p-4 border border-gray-600"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-white font-medium">
                        {appeal.username}
                      </p>
                      <p className="text-sm text-gray-400">
                        User ID: {appeal.userId}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex items-center gap-1 px-2 py-1 rounded text-xs font-medium",
                        getStatusColor(appeal.status)
                      )}
                    >
                      {getStatusIcon(appeal.status)}
                      {appeal.status.charAt(0).toUpperCase() +
                        appeal.status.slice(1)}
                    </span>
                  </div>
                </div>

                <div className="mb-3">
                  <p className="text-sm text-gray-300 mb-1">
                    <strong>Ban Reason:</strong> {appeal.banReason}
                  </p>
                  <p className="text-sm text-gray-300">
                    <strong>Appeal Message:</strong> {appeal.message}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Submitted: {new Date(appeal.submittedAt).toLocaleString()}
                  </div>
                  {appeal.status === "pending" && (
                    <button
                      onClick={() => setSelectedAppeal(appeal)}
                      className="flex items-center gap-1 text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      Review
                    </button>
                  )}
                </div>

                {appeal.reviewNote && (
                  <div className="mt-3 p-3 bg-gray-600/50 rounded border-l-4 border-blue-500">
                    <p className="text-sm text-gray-300">
                      <strong>Review Note:</strong> {appeal.reviewNote}
                    </p>
                    {appeal.reviewedAt && (
                      <p className="text-xs text-gray-500 mt-1">
                        Reviewed: {new Date(appeal.reviewedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedAppeal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-xl font-semibold text-white">
                Review Appeal
              </h3>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm text-gray-400 mb-1">User</p>
                <p className="text-white">{selectedAppeal.username}</p>
              </div>

              <div>
                <p className="text-sm text-gray-400 mb-1">Ban Reason</p>
                <p className="text-white">{selectedAppeal.banReason}</p>
              </div>

              <div>
                <p className="text-sm text-gray-400 mb-1">Appeal Message</p>
                <p className="text-white">{selectedAppeal.message}</p>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Review Note <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Enter your review decision and reasoning..."
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                  rows={4}
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-700 flex gap-3">
              <button
                onClick={() => handleAppealAction(selectedAppeal.id, "approve")}
                disabled={!reviewNote.trim() || isProcessing}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                Approve
              </button>
              <button
                onClick={() => handleAppealAction(selectedAppeal.id, "deny")}
                disabled={!reviewNote.trim() || isProcessing}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded transition-colors"
              >
                <XCircle className="w-4 h-4" />
                Deny
              </button>
              <button
                onClick={() => {
                  setSelectedAppeal(null);
                  setReviewNote("");
                }}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppealSystem;
