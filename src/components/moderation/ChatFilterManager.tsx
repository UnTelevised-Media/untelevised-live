"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/stores/user-store";
import { ChatFilter } from "@/types";
import { cn } from "@/lib/utils";
import {
  Filter,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  RefreshCw,
  Save,
  X,
  Shield,
  MessageSquareX,
  Clock,
  Flag,
} from "lucide-react";

interface ChatFilterManagerProps {
  className?: string;
}

interface FilterForm {
  pattern: string;
  type: "word" | "regex" | "link" | "spam";
  action: "delete" | "timeout" | "warn" | "flag";
  severity: "low" | "medium" | "high";
  duration?: number;
  reason: string;
  isActive: boolean;
}

const ChatFilterManager = ({ className }: ChatFilterManagerProps) => {
  const { hasPermission } = useUser();
  const [filters, setFilters] = useState<ChatFilter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<FilterForm>({
    pattern: "",
    type: "word",
    action: "delete",
    severity: "low",
    reason: "",
    isActive: true,
  });

  const canManageFilters = hasPermission("chat.filter.manage");

  useEffect(() => {
    if (canManageFilters) {
      fetchFilters();
    }
  }, [canManageFilters]);

  const fetchFilters = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/chat/filters", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });

      if (response.ok) {
        const result = await response.json() as { success?: boolean; data?: ChatFilter[]; error?: string };
        if (result.success) {
          // API returns the filters array directly as data
          const raw = result.data;
          setFilters(Array.isArray(raw) ? raw : []);
          setError(null);
        } else {
          setError(result.error ?? "Failed to fetch filters");
        }
      } else {
        setError("Failed to fetch filters");
      }
    } catch (err) {
      console.error("Error fetching filters:", err);
      setError("Failed to fetch filters");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.pattern.trim()) {
      setError("Pattern is required");
      return;
    }

    try {
      const method = isEditing ? "PUT" : "POST";
      const url = isEditing
        ? `/api/chat/filters/${isEditing}`
        : "/api/chat/filters";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          pattern: formData.pattern.trim(),
          type: formData.type,
          action: formData.action,
          severity: formData.severity,
          duration: formData.action === "timeout" ? formData.duration : undefined,
          reason: formData.reason.trim(),
          isActive: formData.isActive,
        }),
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
        };
        if (result.success) {
          await fetchFilters();
          resetForm();
          setError(null);
        } else {
          setError(
            result.error ??
              `Failed to ${isEditing ? "update" : "create"} filter`
          );
        }
      } else {
        setError(`Failed to ${isEditing ? "update" : "create"} filter`);
      }
    } catch (err) {
      console.error(
        `Error ${isEditing ? "updating" : "creating"} filter:`,
        err
      );
      setError(`Failed to ${isEditing ? "update" : "create"} filter`);
    }
  };

  const handleDelete = async (filterId: string) => {
    if (!confirm("Are you sure you want to delete this filter?")) {
      return;
    }

    try {
      const response = await fetch(`/api/chat/filters/${filterId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          error?: string;
        };
        if (result.success) {
          setFilters((prev) => prev.filter((f) => f.id !== filterId));
          setError(null);
        } else {
          setError(result.error ?? "Failed to delete filter");
        }
      } else {
        setError("Failed to delete filter");
      }
    } catch (err) {
      console.error("Error deleting filter:", err);
      setError("Failed to delete filter");
    }
  };

  const handleEdit = (filter: ChatFilter) => {
    setFormData({
      pattern: filter.pattern,
      type: filter.type,
      action: filter.action,
      severity: (filter.severity as FilterForm["severity"]) ?? "low",
      duration: filter.duration,
      reason: filter.reason ?? "",
      isActive: filter.isActive,
    });
    setIsEditing(filter.id);
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      pattern: "",
      type: "word",
      action: "delete",
      severity: "low",
      reason: "",
      isActive: true,
    });
    setIsEditing(null);
    setShowAddForm(false);
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case "delete":
        return <MessageSquareX className="w-4 h-4 text-red-400" />;
      case "timeout":
        return <Clock className="w-4 h-4 text-orange-400" />;
      case "warn":
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case "flag":
        return <Flag className="w-4 h-4 text-blue-400" />;
      default:
        return <Shield className="w-4 h-4 text-slate-400" />;
    }
  };

  const getTypeColor = (type: string): string => {
    switch (type) {
      case "word":
        return "bg-blue-900/20 text-blue-400";
      case "regex":
        return "bg-purple-900/20 text-purple-400";
      case "link":
        return "bg-green-900/20 text-green-400";
      case "spam":
        return "bg-red-900/20 text-red-400";
      default:
        return "bg-black/50 text-slate-400";
    }
  };

  if (!canManageFilters) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-black text-white mb-2">
            Access Denied
          </h3>
          <p className="text-slate-400">
            You don&apos;t have permission to manage chat filters.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("bg-slate-950 border border-slate-800 rounded-lg p-6", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-untele" />
          <p className="text-slate-400">Loading chat filters...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-slate-950 border border-slate-800 rounded-lg", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <Filter className="w-6 h-6 text-untele" />
          <h3 className="text-xl font-black text-white">
            Chat Filter Management
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-3 py-1 bg-untele hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Filter
          </button>
          <button
            onClick={fetchFilters}
            className="p-2 text-slate-400 hover:text-white transition-colors"
            title="Refresh Filters"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-6 border-b border-slate-700">
          <div className="bg-untele/10 border border-untele/30 rounded-lg p-3">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-untele mr-2" />
              <p className="text-untele">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="p-6 border-b border-slate-700 bg-slate-900/30">
          <h4 className="text-lg font-black text-white mb-4">
            {isEditing ? "Edit Filter" : "Add New Filter"}
          </h4>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Pattern <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.pattern}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      pattern: e.target.value,
                    }))
                  }
                  placeholder="Enter word, phrase, or regex pattern"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-gray-400 focus:outline-none focus:border-untele/60"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">Type</label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      type: e.target.value as FilterForm["type"],
                    }))
                  }
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-untele/60"
                >
                  <option value="word">Word/Phrase</option>
                  <option value="regex">Regex Pattern</option>
                  <option value="link">Link Filter</option>
                  <option value="spam">Spam Detection</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Action
                </label>
                <select
                  value={formData.action}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      action: e.target.value as FilterForm["action"],
                    }))
                  }
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-untele/60"
                >
                  <option value="delete">Delete Message</option>
                  <option value="timeout">Timeout User</option>
                  <option value="warn">Warn User</option>
                  <option value="flag">Flag for Review</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">Severity</label>
                <select
                  value={formData.severity}
                  onChange={(e) => setFormData((prev) => ({ ...prev, severity: e.target.value as FilterForm["severity"] }))}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-untele/60"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              {formData.action === "timeout" && (
                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.duration ?? ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        duration: parseInt(e.target.value) || undefined,
                      }))
                    }
                    placeholder="5"
                    min="1"
                    max="1440"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-gray-400 focus:outline-none focus:border-untele/60"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">Reason</label>
              <input
                type="text"
                value={formData.reason}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, reason: e.target.value }))
                }
                placeholder="Reason for this filter"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-gray-400 focus:outline-none focus:border-untele/60"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    isActive: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-untele bg-slate-900 border-slate-700 rounded"
              />
              <label htmlFor="isActive" className="text-sm text-slate-400">
                Filter is active
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="flex items-center gap-2 px-4 py-2 bg-untele hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" />
                {isEditing ? "Update" : "Create"} Filter
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters List */}
      <div className="p-6">
        {filters.length === 0 ? (
          <div className="text-center py-8">
            <Filter className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No chat filters configured</p>
            <p className="text-sm text-slate-500 mt-2">
              Add filters to automatically moderate chat messages
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filters.map((filter) => (
              <div
                key={filter.id}
                className="bg-slate-900/50 rounded-lg p-4 border border-slate-700"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-mono text-white bg-slate-800 px-2 py-1 rounded text-sm">
                        {filter.pattern}
                      </span>
                      <span
                        className={cn(
                          "px-2 py-1 rounded text-xs font-medium",
                          getTypeColor(filter.type)
                        )}
                      >
                        {filter.type}
                      </span>
                      <div className="flex items-center gap-1">
                        {getActionIcon(filter.action)}
                        <span className="text-sm text-slate-400">
                          {filter.action}
                          {filter.duration && ` (${filter.duration}m)`}
                        </span>
                      </div>
                      {!filter.isActive && (
                        <span className="px-2 py-1 bg-slate-800 text-slate-300 rounded text-xs">
                          Inactive
                        </span>
                      )}
                    </div>
                    {filter.reason && (
                      <p className="text-sm text-slate-400">{filter.reason}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEdit(filter)}
                      className="p-1 text-slate-400 hover:text-blue-400 transition-colors"
                      title="Edit Filter"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(filter.id)}
                      className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                      title="Delete Filter"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatFilterManager;
