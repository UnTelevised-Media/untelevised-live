"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Wifi,
  Tv,
  Film,
  Newspaper,
  Music,
  Users,
  Star,
  Radio as RadioIcon,
  X,
  AlertCircle,
  Tv2,
} from "lucide-react";
import {
  startOfWeek,
  addDays,
  addWeeks,
  subWeeks,
  format,
  isSameDay,
  isToday,
} from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import type { BroadcastType, ScheduleSlot } from "@/types";

type DbRow = Database["public"]["Tables"]["schedule_slots"]["Row"];

function mapRow(row: DbRow): ScheduleSlot {
  return {
    id:            row.id,
    title:         row.title,
    description:   row.description ?? undefined,
    broadcastType: row.broadcast_type as BroadcastType,
    dayOfWeek:     row.day_of_week,
    startHour:     row.start_hour,
    endHour:       row.end_hour,
    streamId:      row.stream_id ?? undefined,
    tags:          row.tags ?? undefined,
  };
}

/** Compute actual Date objects for a slot given the week being viewed. */
function slotDates(slot: ScheduleSlot, weekStart: Date): { start: Date; end: Date } {
  const day = addDays(weekStart, slot.dayOfWeek);
  const start = new Date(day);
  start.setHours(slot.startHour, 0, 0, 0);
  const end = new Date(day);
  if (slot.endHour === 24) {
    end.setDate(end.getDate() + 1);
    end.setHours(0, 0, 0, 0);
  } else {
    end.setHours(slot.endHour, 0, 0, 0);
  }
  return { start, end };
}

function formatDuration(startHour: number, endHour: number): string {
  const h = endHour - startHour;
  return `${h}h`;
}

const HOUR_HEIGHT = 60; // px per hour in the time grid

const TYPE_CONFIG: Record<
  BroadcastType,
  {
    label: string;
    color: string;
    borderColor: string;
    bgColor: string;
    ringColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  "live-stream": {
    label: "Live Stream",
    color: "text-red-400",
    borderColor: "border-red-500",
    bgColor: "bg-red-500/15",
    ringColor: "ring-red-500/40",
    Icon: Wifi,
  },
  "vod-replay": {
    label: "VOD Replay",
    color: "text-blue-400",
    borderColor: "border-blue-500",
    bgColor: "bg-blue-500/15",
    ringColor: "ring-blue-500/40",
    Icon: Tv,
  },
  documentary: {
    label: "Documentary",
    color: "text-purple-400",
    borderColor: "border-purple-500",
    bgColor: "bg-purple-500/15",
    ringColor: "ring-purple-500/40",
    Icon: Film,
  },
  news: {
    label: "News",
    color: "text-amber-400",
    borderColor: "border-amber-500",
    bgColor: "bg-amber-500/15",
    ringColor: "ring-amber-500/40",
    Icon: Newspaper,
  },
  radio: {
    label: "Radio",
    color: "text-green-400",
    borderColor: "border-green-500",
    bgColor: "bg-green-500/15",
    ringColor: "ring-green-500/40",
    Icon: Music,
  },
  "community-event": {
    label: "Community",
    color: "text-teal-400",
    borderColor: "border-teal-500",
    bgColor: "bg-teal-500/15",
    ringColor: "ring-teal-500/40",
    Icon: Users,
  },
  "special-event": {
    label: "Special Event",
    color: "text-pink-400",
    borderColor: "border-pink-500",
    bgColor: "bg-pink-500/15",
    ringColor: "ring-pink-500/40",
    Icon: Star,
  },
  "off-air": {
    label: "Off Air",
    color: "text-slate-500",
    borderColor: "border-slate-600",
    bgColor: "bg-slate-800/60",
    ringColor: "ring-slate-600/40",
    Icon: RadioIcon,
  },
  rmtv: {
    label: "RM.tv",
    color: "text-orange-400",
    borderColor: "border-orange-500",
    bgColor: "bg-orange-500/15",
    ringColor: "ring-orange-500/40",
    Icon: Tv2,
  },
};

const SlotCard = ({
  slot,
  computedStart,
  computedEnd,
  isCurrent,
  isNext,
  isPast,
  heightPx,
  onClick,
}: {
  slot: ScheduleSlot;
  computedStart: Date;
  computedEnd: Date;
  isCurrent: boolean;
  isNext: boolean;
  isPast: boolean;
  heightPx: number;
  onClick: () => void;
}) => {
  const cfg = TYPE_CONFIG[slot.broadcastType];
  const showTime = heightPx > 44;
  const showLabel = heightPx > 62;

  return (
    <button
      onClick={onClick}
      className={cn(
        "absolute left-0.5 right-0.5 border-l-2 rounded-r text-left overflow-hidden transition-all duration-150 group",
        cfg.borderColor,
        cfg.bgColor,
        isCurrent && `ring-1 ${cfg.ringColor}`,
        isPast && !isCurrent && "opacity-40",
        "hover:brightness-125 hover:z-10"
      )}
      style={{ top: slot.startHour * HOUR_HEIGHT, height: Math.max(heightPx - 2, 18) }}
    >
      <div className="flex flex-col h-full px-1.5 py-0.5 min-w-0">
        <div className="flex items-start gap-1 min-w-0">
          <cfg.Icon className={cn("w-2.5 h-2.5 mt-0.5 shrink-0", cfg.color)} />
          <span className="text-[11px] font-semibold leading-tight truncate text-white flex-1 min-w-0">
            {slot.title}
          </span>
          {isCurrent && (
            <span className="text-[9px] font-black bg-white text-black px-1 py-px rounded shrink-0 leading-none">
              ON NOW
            </span>
          )}
          {isNext && !isCurrent && (
            <span className="text-[9px] font-bold bg-white/10 text-white/80 px-1 py-px rounded shrink-0 leading-none">
              NEXT
            </span>
          )}
        </div>
        {showTime && (
          <span className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">
            {format(computedStart, "h:mm aaa")}–{format(computedEnd, "h:mm aaa")}
          </span>
        )}
        {showLabel && (
          <span className={cn("text-[9px] font-medium uppercase tracking-wide mt-auto leading-tight", cfg.color)}>
            {cfg.label}
          </span>
        )}
      </div>
    </button>
  );
}

const SlotDetail = ({
  slot,
  computedStart,
  computedEnd,
  onClose,
}: {
  slot: ScheduleSlot;
  computedStart: Date;
  computedEnd: Date;
  onClose: () => void;
}) => {
  const cfg = TYPE_CONFIG[slot.broadcastType];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-lg z-50 px-4">
      <div className={cn("rounded-lg border bg-slate-900 p-4 shadow-2xl border-l-4", cfg.borderColor)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <cfg.Icon className={cn("w-5 h-5 shrink-0", cfg.color)} />
            <div className="min-w-0">
              <p className="font-bold text-white leading-tight">{slot.title}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {format(computedStart, "EEEE")} · {format(computedStart, "h:mm aaa")} – {format(computedEnd, "h:mm aaa")} · {formatDuration(slot.startHour, slot.endHour)}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="shrink-0 text-slate-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        {slot.description && (
          <p className="mt-2 text-sm text-slate-300">{slot.description}</p>
        )}
        {slot.tags && slot.tags.length > 0 && (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {slot.tags.map(tag => (
              <span key={tag} className="text-[10px] uppercase tracking-wide bg-white/10 text-white/60 px-1.5 py-0.5 rounded">
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="mt-2 flex items-center gap-1.5">
          <span className={cn("text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded", cfg.bgColor, cfg.color)}>
            {cfg.label}
          </span>
        </div>
      </div>
    </div>
  );
}

const TIME_LABELS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];

export const ScheduleView = () => {
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [now, setNow] = useState(() => new Date());
  const [schedule, setSchedule]     = useState<ScheduleSlot[]>([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [expandedSlot, setExpandedSlot] = useState<{
    slot: ScheduleSlot;
    start: Date;
    end: Date;
  } | null>(null);
  const gridScrollRef = useRef<HTMLDivElement>(null);

  // Clock tick
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch all recurring slots once (or on retry)
  useEffect(() => {
    let cancelled = false;
    async function fetchSlots() {
      setIsLoading(true);
      setFetchError(null);
      const { data, error } = await supabase
        .from("schedule_slots")
        .select("*")
        .eq("is_active", true)
        .order("day_of_week")
        .order("start_hour");
      if (cancelled) { return; }
      if (error) {
        setFetchError(error.message);
        setSchedule([]);
      } else {
        setSchedule((data ?? []).map(mapRow));
      }
      setIsLoading(false);
    }
    fetchSlots();
    return () => { cancelled = true; };
  }, [retryCount]);

  // Scroll to current time after initial load
  useEffect(() => {
    if (!isLoading && gridScrollRef.current) {
      const currentHour = now.getHours() + now.getMinutes() / 60;
      gridScrollRef.current.scrollTop = Math.max(0, currentHour * HOUR_HEIGHT - 200);
    }
  }, [isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const getSlotsForDay = useCallback(
    (day: Date) => schedule.filter(s => s.dayOfWeek === day.getDay()),
    [schedule]
  );

  const isCurrentSlot = useCallback((slot: ScheduleSlot) => {
    const { start, end } = slotDates(slot, weekStart);
    return now >= start && now < end;
  }, [now, weekStart]);

  const isPastSlot = useCallback((slot: ScheduleSlot) => {
    const { end } = slotDates(slot, weekStart);
    return end < now;
  }, [now, weekStart]);

  // Next upcoming slot in the viewed week
  const nextSlotId = useMemo(() => {
    const upcoming = schedule
      .map(s => ({ id: s.id, start: slotDates(s, weekStart).start }))
      .filter(s => s.start > now)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
    return upcoming[0]?.id ?? null;
  }, [schedule, now, weekStart]);

  const goToToday = () => {
    const todayWeekStart = startOfWeek(new Date(), { weekStartsOn: 0 });
    setWeekStart(todayWeekStart);
    setSelectedDay(new Date());
  };

  const weekRangeLabel = `${format(weekDays[0]!, "MMM d")} – ${format(weekDays[6]!, "MMM d, yyyy")}`;

  const DayTimeGrid = ({ day }: { day: Date }) => {
    const slots = getSlotsForDay(day);
    return (
      <div className="relative flex-1 min-w-0" style={{ height: 24 * HOUR_HEIGHT }}>
        {/* Hour gridlines */}
        {TIME_LABELS.map(h => (
          <div
            key={h}
            className="absolute w-full border-t border-slate-800/60"
            style={{ top: h * HOUR_HEIGHT }}
          />
        ))}
        {/* Current time indicator */}
        {isToday(day) && (
          <div
            className="absolute w-full z-20 pointer-events-none"
            style={{ top: (now.getHours() + now.getMinutes() / 60) * HOUR_HEIGHT }}
          >
            <div className="relative border-t-2 border-[var(--color-untele,#e53e3e)]">
              <div className="absolute -left-1 -top-[5px] w-2.5 h-2.5 rounded-full bg-[var(--color-untele,#e53e3e)]" />
            </div>
          </div>
        )}
        {/* Slots */}
        {slots.map(slot => {
          const { start, end } = slotDates(slot, weekStart);
          const heightPx = (slot.endHour - slot.startHour) * HOUR_HEIGHT;
          return (
            <SlotCard
              key={slot.id}
              slot={slot}
              computedStart={start}
              computedEnd={end}
              isCurrent={isCurrentSlot(slot)}
              isNext={slot.id === nextSlotId}
              isPast={isPastSlot(slot)}
              heightPx={heightPx}
              onClick={() =>
                setExpandedSlot(
                  expandedSlot?.slot.id === slot.id ? null : { slot, start, end }
                )
              }
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 py-8">

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest">Schedule</h1>
            <p className="text-slate-400 text-sm mt-1">UnTelevised Live · Single channel · All times local</p>
          </div>

          {/* Week navigation */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWeekStart(w => subWeeks(w, 1))}
              className="p-2 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={goToToday}
              className="px-3 py-1.5 text-xs font-bold uppercase tracking-wide rounded bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => setWeekStart(w => addWeeks(w, 1))}
              className="p-2 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-slate-300 ml-2 hidden sm:block">
              {weekRangeLabel}
            </span>
          </div>
        </div>

        <p className="text-sm font-semibold text-slate-300 sm:hidden mb-4">{weekRangeLabel}</p>

        {/* Error banner */}
        {fetchError && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Failed to load schedule: {fetchError}</span>
            <button
              className="ml-auto text-xs font-semibold underline hover:no-underline"
              onClick={() => setRetryCount(c => c + 1)}
            >
              Retry
            </button>
          </div>
        )}

        {/* Mobile day tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 mb-2 md:hidden scrollbar-hide">
          {weekDays.map(day => (
            <button
              key={day.toISOString()}
              onClick={() => setSelectedDay(day)}
              className={cn(
                "flex flex-col items-center px-3 py-2 rounded text-xs font-bold shrink-0 transition-colors",
                isSameDay(day, selectedDay)
                  ? "bg-white text-black"
                  : isToday(day)
                  ? "bg-[var(--color-untele,#e53e3e)]/20 text-[var(--color-untele,#e53e3e)] border border-[var(--color-untele,#e53e3e)]/50"
                  : "bg-slate-900 text-slate-400 hover:bg-slate-800"
              )}
            >
              <span className="uppercase tracking-widest text-[10px]">{format(day, "EEE")}</span>
              <span className="text-base font-black leading-tight">{format(day, "d")}</span>
            </button>
          ))}
        </div>

        {/* Mobile: single day grid */}
        <div className="md:hidden">
          <div
            ref={gridScrollRef}
            className="overflow-y-auto rounded-lg border border-slate-800 relative"
            style={{ maxHeight: 600 }}
          >
            {isLoading && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 rounded-lg">
                <div className="w-6 h-6 border-2 border-slate-600 border-t-white rounded-full animate-spin" />
              </div>
            )}
            <div className="flex" style={{ height: 24 * HOUR_HEIGHT }}>
              {/* Time labels */}
              <div className="w-10 shrink-0 bg-black sticky left-0 z-10">
                {TIME_LABELS.map(h => {
                  const d = new Date();
                  d.setHours(h, 0, 0, 0);
                  return (
                    <span
                      key={h}
                      className="absolute right-1 text-[9px] text-slate-600 -translate-y-2"
                      style={{ top: h * HOUR_HEIGHT }}
                    >
                      {format(d, "haaa")}
                    </span>
                  );
                })}
              </div>
              <DayTimeGrid day={selectedDay} />
            </div>
          </div>
        </div>

        {/* Desktop: 7-day grid */}
        <div className="hidden md:block">
          {/* Day headers */}
          <div className="flex mb-0 border-b border-slate-800">
            <div className="w-10 shrink-0" />
            {weekDays.map(day => (
              <div
                key={day.toISOString()}
                className={cn(
                  "flex-1 text-center py-2 text-xs font-bold",
                  isToday(day) ? "text-[var(--color-untele,#e53e3e)]" : "text-slate-400"
                )}
              >
                <div className="uppercase tracking-widest text-[10px]">{format(day, "EEE")}</div>
                <div
                  className={cn(
                    "text-lg font-black mt-0.5 w-8 h-8 flex items-center justify-center mx-auto rounded-full",
                    isToday(day) && "bg-[var(--color-untele,#e53e3e)] text-white"
                  )}
                >
                  {format(day, "d")}
                </div>
              </div>
            ))}
          </div>

          {/* Scrollable time grid */}
          <div
            ref={gridScrollRef}
            className="overflow-y-auto rounded-b-lg border border-t-0 border-slate-800 relative"
            style={{ maxHeight: 640 }}
          >
            {isLoading && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60">
                <div className="w-6 h-6 border-2 border-slate-600 border-t-white rounded-full animate-spin" />
              </div>
            )}
            <div className="flex" style={{ height: 24 * HOUR_HEIGHT }}>
              {/* Time labels */}
              <div className="w-10 shrink-0 relative bg-black">
                {TIME_LABELS.map(h => {
                  const d = new Date();
                  d.setHours(h, 0, 0, 0);
                  return (
                    <span
                      key={h}
                      className="absolute right-1 text-[9px] text-slate-600 -translate-y-2"
                      style={{ top: h * HOUR_HEIGHT }}
                    >
                      {format(d, "haaa")}
                    </span>
                  );
                })}
              </div>

              {/* Day columns */}
              {weekDays.map((day) => (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "flex-1 min-w-0 border-l border-slate-800/60",
                    isToday(day) && "bg-slate-900/30"
                  )}
                  style={{ minWidth: 100 }}
                >
                  <DayTimeGrid day={day} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Type legend */}
        <div className="mt-6 flex flex-wrap gap-3">
          {(Object.entries(TYPE_CONFIG) as [BroadcastType, (typeof TYPE_CONFIG)[BroadcastType]][])
            .filter(([key]) => key !== "off-air")
            .map(([key, cfg]) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className={cn("w-2.5 h-2.5 rounded-sm border-l-2", cfg.borderColor, cfg.bgColor)} />
                <span className="text-xs text-slate-400">{cfg.label}</span>
              </div>
            ))}
        </div>
      </div>

      {/* Slot detail panel */}
      {expandedSlot && (
        <SlotDetail
          slot={expandedSlot.slot}
          computedStart={expandedSlot.start}
          computedEnd={expandedSlot.end}
          onClose={() => setExpandedSlot(null)}
        />
      )}
    </div>
  );
}
