"use client";

import { getTokenHeader } from "@/lib/auth-api";
import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus, Pencil, Trash2, ToggleLeft, ToggleRight, AlertCircle, Loader2,
  Film, ChevronDown, ChevronUp, Search, CheckSquare, Square,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { BroadcastType, ScheduleSlotRow } from "@/types";
import {
  DAYS, DAY_SHORT, BROADCAST_TYPES, BROADCAST_TYPE_VALUES, TYPE_CONFIG, fmtHour,
} from "@/lib/schedule/constants";

// ─── Config ───────────────────────────────────────────────────────────────────

// ─── Form schema ──────────────────────────────────────────────────────────────

const formSchema = z.object({
  title:            z.string().min(1, "Title is required").max(120),
  description:      z.string().max(500).optional(),
  broadcast_type:   z.enum(BROADCAST_TYPE_VALUES),
  day_of_week:      z.number().int().min(0).max(6),
  start_hour:       z.number().int().min(0).max(23),
  end_hour:         z.number().int().min(1).max(24),
  tags:             z.string().optional(),
  is_active:        z.boolean(),
  documentary_keys: z.array(z.string()).optional(),
}).refine(d => d.end_hour > d.start_hour, {
  message: "End must be after start",
  path: ["end_hour"],
});

// ─── Documentary picker ───────────────────────────────────────────────────────

interface DocItem {
  key: string;
  metadata: { title: string; director?: string; year?: number };
  size?: number;
}

function DocumentaryPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (keys: string[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!expanded || docs.length > 0) return;
    setLoading(true);
    setFetchError(null);
    fetch("/api/documentaries")
      .then((r) => r.json() as Promise<{ documentaries?: DocItem[]; error?: string }>)
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setDocs(data.documentaries ?? []);
      })
      .catch((e: Error) => setFetchError(e.message))
      .finally(() => setLoading(false));
  }, [expanded, docs.length]);

  const filtered = docs.filter((d) => {
    const q = search.toLowerCase();
    return (
      d.metadata.title.toLowerCase().includes(q) ||
      (d.metadata.director ?? "").toLowerCase().includes(q)
    );
  });

  const toggle = (key: string) => {
    onChange(
      value.includes(key) ? value.filter((k) => k !== key) : [...value, key]
    );
  };

  const selectedCount = value.length;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 transition-colors text-sm"
      >
        <span className="flex items-center gap-2">
          <Film className="w-4 h-4 text-blue-400" />
          Browse Documentary Library
          {selectedCount > 0 && (
            <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {selectedCount} selected
            </span>
          )}
        </span>
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {expanded && (
        <div className="border border-slate-700 bg-slate-900 rounded">
          {/* Search */}
          <div className="p-2 border-b border-slate-800">
            <div className="flex items-center gap-2 px-2 py-1 bg-slate-800 border border-slate-700 rounded">
              <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or director…"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-600 outline-none"
              />
            </div>
          </div>

          {/* List */}
          <div className="max-h-52 overflow-y-auto divide-y divide-slate-800">
            {loading && (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
              </div>
            )}
            {fetchError && (
              <div className="px-3 py-3 text-xs text-red-400">{fetchError}</div>
            )}
            {!loading && !fetchError && filtered.length === 0 && (
              <div className="px-3 py-4 text-xs text-slate-600 text-center">
                {docs.length === 0 ? "No documentaries in library" : "No results"}
              </div>
            )}
            {!loading && filtered.map((doc) => {
              const meta = doc.metadata;
              const checked = value.includes(doc.key);
              return (
                <button
                  key={doc.key}
                  type="button"
                  onClick={() => toggle(doc.key)}
                  className={cn(
                    "w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-slate-800 transition-colors",
                    checked && "bg-blue-950/40"
                  )}
                >
                  {checked
                    ? <CheckSquare className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                    : <Square className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{meta.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {meta.director && <span>dir. {meta.director}</span>}
                      {meta.director && meta.year && <span> · </span>}
                      {meta.year && <span>{meta.year}</span>}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer */}
          {selectedCount > 0 && (
            <div className="px-3 py-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">{selectedCount} documentary{selectedCount !== 1 ? "ies" : ""} will play in order</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type FormValues = z.infer<typeof formSchema>;

// ─── Slot row ─────────────────────────────────────────────────────────────────

const SlotRow = ({
  slot,
  onEdit,
  onDelete,
  onToggleActive,
  isMutating,
}: {
  slot: ScheduleSlotRow;
  onEdit: (slot: ScheduleSlotRow) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, active: boolean) => void;
  isMutating: boolean;
}) => {
  const cfg = TYPE_CONFIG[slot.broadcast_type] ?? TYPE_CONFIG["off-air"];

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-lg border border-l-2 bg-slate-900 group",
        cfg.borderColor,
        !slot.is_active && "opacity-50",
      )}
    >
      {/* Type icon + badge */}
      <div className={cn("flex items-center gap-1.5 w-36 shrink-0")}>
        <cfg.Icon className={cn("w-3.5 h-3.5 shrink-0", cfg.color)} />
        <span className={cn("text-xs font-semibold truncate", cfg.color)}>{cfg.label}</span>
      </div>

      {/* Time */}
      <span className="text-xs font-mono text-slate-400 w-24 shrink-0">
        {fmtHour(slot.start_hour)} – {fmtHour(slot.end_hour)}
      </span>

      {/* Title + tags */}
      <div className="flex-1 min-w-0">
        <span className="text-sm font-semibold text-white truncate block">{slot.title}</span>
        {slot.tags && slot.tags.length > 0 && (
          <div className="flex gap-1 mt-0.5 flex-wrap">
            {slot.tags.map(t => (
              <span key={t} className="text-[10px] bg-white/10 text-white/50 px-1 rounded">{t}</span>
            ))}
          </div>
        )}
      </div>

      {/* Active toggle */}
      <button
        onClick={() => onToggleActive(slot.id, !slot.is_active)}
        disabled={isMutating}
        className="shrink-0 text-slate-500 hover:text-white transition-colors"
        title={slot.is_active ? "Deactivate" : "Activate"}
      >
        {slot.is_active
          ? <ToggleRight className="w-5 h-5 text-green-400" />
          : <ToggleLeft className="w-5 h-5 text-slate-600" />}
      </button>

      {/* Actions */}
      <div className="flex gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(slot)}
          disabled={isMutating}
          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          title="Edit"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDelete(slot.id)}
          disabled={isMutating}
          className="p-1.5 rounded bg-slate-800 hover:bg-red-900/60 text-slate-400 hover:text-red-400 transition-colors"
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ─── Slot form dialog ─────────────────────────────────────────────────────────

const SlotDialog = ({
  open,
  onClose,
  onSave,
  initial,
  defaultDay,
  isSaving,
  saveError,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (values: FormValues, id?: string) => Promise<void>;
  initial?: ScheduleSlotRow | null;
  defaultDay: number;
  isSaving: boolean;
  saveError: string | null;
}) => {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      broadcast_type: "protest-live-stream",
      day_of_week: defaultDay,
      start_hour: 8,
      end_hour: 10,
      tags: "",
      is_active: true,
      documentary_keys: [],
    },
  });

  // Populate form when editing
  useEffect(() => {
    if (open) {
      if (initial) {
        reset({
          title:            initial.title,
          description:      initial.description ?? "",
          broadcast_type:   initial.broadcast_type,
          day_of_week:      initial.day_of_week,
          start_hour:       initial.start_hour,
          end_hour:         initial.end_hour,
          tags:             (initial.tags ?? []).join(", "),
          is_active:        initial.is_active,
          documentary_keys: initial.documentary_keys ?? [],
        });
      } else {
        reset({
          title: "", description: "", broadcast_type: "protest-live-stream",
          day_of_week: defaultDay, start_hour: 8, end_hour: 10,
          tags: "", is_active: true, documentary_keys: [],
        });
      }
    }
  }, [open, initial, defaultDay, reset]);

  const watchStart        = watch("start_hour");
  const watchEnd          = watch("end_hour");
  const watchBroadcast    = watch("broadcast_type");
  const watchDocKeys      = watch("documentary_keys") ?? [];

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { onClose(); } }}>
      <DialogContent className="bg-slate-950 border-slate-800 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Slot" : "Add Slot"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(v => onSave(v, initial?.id))} className="space-y-4">
          {/* Day + Type row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">Day of Week</Label>
              <Select
                value={String(watch("day_of_week"))}
                onValueChange={v => setValue("day_of_week", Number(v), { shouldValidate: true })}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-white">
                  {DAYS.map((d, i) => (
                    <SelectItem key={i} value={String(i)} className="focus:bg-slate-800">{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">Broadcast Type</Label>
              <Select
                value={watch("broadcast_type")}
                onValueChange={v => setValue("broadcast_type", v as BroadcastType, { shouldValidate: true })}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-white">
                  {BROADCAST_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value} className="focus:bg-slate-800">{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Start + End hour row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">Start Hour</Label>
              <Select
                value={String(watchStart)}
                onValueChange={v => setValue("start_hour", Number(v), { shouldValidate: true })}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-white max-h-48">
                  {Array.from({ length: 24 }, (_, h) => (
                    <SelectItem key={h} value={String(h)} className="focus:bg-slate-800">{fmtHour(h)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">End Hour</Label>
              <Select
                value={String(watchEnd)}
                onValueChange={v => setValue("end_hour", Number(v), { shouldValidate: true })}
              >
                <SelectTrigger className={cn("bg-slate-900 border-slate-700 text-white", errors.end_hour && "border-red-500")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-white max-h-48">
                  {Array.from({ length: 24 }, (_, i) => i + 1).map(h => (
                    <SelectItem key={h} value={String(h)} className="focus:bg-slate-800">{fmtHour(h)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.end_hour && (
                <p className="text-xs text-red-400">{errors.end_hour.message}</p>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-xs">Title</Label>
            <Input
              {...register("title")}
              className="bg-slate-900 border-slate-700 text-white placeholder:text-slate-600 focus-visible:ring-untele"
              placeholder="e.g. Morning Briefing"
            />
            {errors.title && <p className="text-xs text-red-400">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-xs">Description <span className="text-slate-600">(optional)</span></Label>
            <Textarea
              {...register("description")}
              rows={2}
              className="bg-slate-900 border-slate-700 text-white placeholder:text-slate-600 focus-visible:ring-untele resize-none"
              placeholder="Short description shown in the detail panel"
            />
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-xs">Tags <span className="text-slate-600">(comma-separated, optional)</span></Label>
            <Input
              {...register("tags")}
              className="bg-slate-900 border-slate-700 text-white placeholder:text-slate-600 focus-visible:ring-untele"
              placeholder="featured, extended"
            />
          </div>

          {/* Documentary picker — shown only for documentary broadcast type */}
          {watchBroadcast === "documentary" && (
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">
                Documentary Files
                <span className="text-slate-600 ml-1">(select one or more to play in order)</span>
              </Label>
              <DocumentaryPicker
                value={watchDocKeys}
                onChange={(keys) => setValue("documentary_keys", keys, { shouldValidate: true })}
              />
            </div>
          )}

          {/* Active toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setValue("is_active", !watch("is_active"))}
              className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
            >
              {watch("is_active")
                ? <ToggleRight className="w-5 h-5 text-green-400" />
                : <ToggleLeft className="w-5 h-5 text-slate-600" />}
              {watch("is_active") ? "Active" : "Inactive"}
            </button>
            <span className="text-xs text-slate-600">Inactive slots are hidden from viewers</span>
          </div>

          {saveError && (
            <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose}
              className="border-slate-700 text-slate-300 hover:bg-slate-800">
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}
              className="bg-[var(--color-untele,#e53e3e)] hover:bg-red-700 text-white">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              {initial ? "Save Changes" : "Add Slot"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export const ScheduleManager = () => {
  const [slots, setSlots] = useState<ScheduleSlotRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState(0); // default to Sunday
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ScheduleSlotRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/schedule");
      const text = await res.text();
      if (!res.ok) {
        let msg = `Server error (${res.status})`;
        try { msg = (JSON.parse(text) as { error?: string }).error ?? msg; } catch { /* html body */ }
        throw new Error(msg);
      }
      const data = JSON.parse(text) as { slots: ScheduleSlotRow[] };
      setSlots(data.slots);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load schedule");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSlots(); }, [fetchSlots]);

  // Set default tab to today's day
  useEffect(() => { setActiveDay(new Date().getDay()); }, []);

  const slotsForDay = (dow: number) =>
    slots.filter(s => s.day_of_week === dow).sort((a, b) => a.start_hour - b.start_hour);

  const openCreate = () => { setEditTarget(null); setDialogOpen(true); };
  const openEdit   = (slot: ScheduleSlotRow) => { setEditTarget(slot); setDialogOpen(true); };
  const closeDialog = () => { setDialogOpen(false); setEditTarget(null); setSaveError(null); };

  const handleSave = async (values: FormValues, id?: string) => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const tags = values.tags
        ? values.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
        : null;
      const documentary_keys =
        values.documentary_keys && values.documentary_keys.length > 0
          ? values.documentary_keys
          : null;
      const body = {
        ...values,
        tags,
        description: values.description ? values.description : null,
        documentary_keys,
      };

      const res = id
        ? await fetch("/api/admin/schedule", { method: "PATCH", headers: { "Content-Type": "application/json", ...getTokenHeader() }, body: JSON.stringify({ id, ...body }) })
        : await fetch("/api/admin/schedule", { method: "POST",  headers: { "Content-Type": "application/json", ...getTokenHeader() }, body: JSON.stringify(body) });

      const text = await res.text();
      if (!res.ok) {
        let msg = `Server error (${res.status})`;
        try { msg = (JSON.parse(text) as { error?: string }).error ?? msg; } catch { /* html body */ }
        setSaveError(msg);
        return;
      }
      await fetchSlots();
      closeDialog();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    setIsMutating(true);
    try {
      const res = await fetch("/api/admin/schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getTokenHeader() },
        body: JSON.stringify({ id, is_active: active }),
      });
      if (!res.ok) { throw new Error("Failed to update"); }
      setSlots(prev => prev.map(s => s.id === id ? { ...s, is_active: active } : s));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setIsMutating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsMutating(true);
    try {
      const res = await fetch(`/api/admin/schedule?id=${id}`, { method: "DELETE", headers: getTokenHeader() });
      if (!res.ok) { throw new Error("Failed to delete"); }
      setSlots(prev => prev.filter(s => s.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setIsMutating(false);
      setDeleteConfirm(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-widest text-white">Schedule Manager</h2>
          <p className="text-slate-400 text-sm mt-0.5">
            {slots.length} recurring slots · same schedule repeats every week
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-[var(--color-untele,#e53e3e)] hover:bg-red-700 text-white gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Slot
        </Button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
          <button className="ml-auto text-xs underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {/* Day tabs */}
      <Tabs value={String(activeDay)} onValueChange={v => setActiveDay(Number(v))}>
        <TabsList className="grid w-full grid-cols-7 bg-slate-950 border border-slate-800">
          {DAYS.map((d, i) => (
            <TabsTrigger
              key={i}
              value={String(i)}
              className="data-[state=active]:bg-[var(--color-untele,#e53e3e)] data-[state=active]:text-white text-slate-400 text-xs"
            >
              <span className="hidden sm:inline">{d}</span>
              <span className="sm:hidden">{DAY_SHORT[i]}</span>
              <Badge
                className="ml-1.5 text-[10px] px-1 py-0 h-4 bg-slate-800 text-slate-400 border-0"
                variant="outline"
              >
                {slotsForDay(i).length}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {DAYS.map((d, dow) => (
          <TabsContent key={dow} value={String(dow)} className="mt-4">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
              </div>
            ) : (
              <div className="space-y-2">
                {slotsForDay(dow).length === 0 ? (
                  <div className="text-center py-12 text-slate-600">
                    <p className="text-sm">No slots for {d}</p>
                    <button
                      onClick={openCreate}
                      className="mt-2 text-xs text-[var(--color-untele,#e53e3e)] hover:underline"
                    >
                      Add one
                    </button>
                  </div>
                ) : (
                  slotsForDay(dow).map(slot => (
                    deleteConfirm === slot.id ? (
                      <div key={slot.id} className="flex items-center gap-3 px-4 py-3 rounded-lg border border-red-500/50 bg-red-500/10">
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <span className="text-sm text-red-300 flex-1">Delete &quot;{slot.title}&quot;?</span>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(slot.id)} disabled={isMutating}>
                          {isMutating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Delete"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setDeleteConfirm(null)}
                          className="border-slate-700 text-slate-300 hover:bg-slate-800">
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <SlotRow
                        key={slot.id}
                        slot={slot}
                        onEdit={openEdit}
                        onDelete={id => setDeleteConfirm(id)}
                        onToggleActive={handleToggleActive}
                        isMutating={isMutating}
                      />
                    )
                  ))
                )}

                {/* Day total */}
                {slotsForDay(dow).length > 0 && (
                  <div className="text-xs text-slate-600 text-right pt-1">
                    {slotsForDay(dow).reduce((acc, s) => acc + (s.end_hour - s.start_hour), 0)}h scheduled · {slotsForDay(dow).length} slots
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Slot editor dialog */}
      <SlotDialog
        open={dialogOpen}
        onClose={closeDialog}
        onSave={handleSave}
        initial={editTarget}
        defaultDay={activeDay}
        isSaving={isSaving}
        saveError={saveError}
      />
    </div>
  );
}
