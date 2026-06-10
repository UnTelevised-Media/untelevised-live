"use client";

import { useState, useEffect, useCallback } from "react";
import type { ScheduleSlotRow } from "@/types";

const LS_SCHEDULE_KEY = "rmtv_autoplay_schedule";
const LS_MANUAL_KEY = "rmtv_manual_mode";

function checkRmtvActive(slots: ScheduleSlotRow[]): boolean {
  const now = new Date();
  const dow = now.getDay();
  const hour = now.getHours();
  return slots.some(
    (s) =>
      s.is_active &&
      s.broadcast_type === "rmtv" &&
      s.day_of_week === dow &&
      s.start_hour <= hour &&
      hour < s.end_hour
  );
}

function checkDocumentarySlot(slots: ScheduleSlotRow[]): ScheduleSlotRow | null {
  const now = new Date();
  const dow = now.getDay();
  const hour = now.getHours();
  return slots.find(
    (s) =>
      s.is_active &&
      s.broadcast_type === "documentary" &&
      s.day_of_week === dow &&
      s.start_hour <= hour &&
      hour < s.end_hour
  ) ?? null;
}

// Returns the first active slot of any broadcast type at the current day/hour
function checkActiveSlot(slots: ScheduleSlotRow[]): ScheduleSlotRow | null {
  const now = new Date();
  const dow = now.getDay();
  const hour = now.getHours();
  return slots.find(
    (s) => s.is_active && s.day_of_week === dow && s.start_hour <= hour && hour < s.end_hour
  ) ?? null;
}

export function useScheduleAutoplay() {
  const [autoPlayBySchedule, setAutoPlayByScheduleState] = useState(false);
  const [manualMvMode, setManualMvModeState] = useState(false);
  const [isRmtvActive, setIsRmtvActive] = useState(false);
  const [activeDocumentarySlot, setActiveDocumentarySlot] = useState<ScheduleSlotRow | null>(null);
  const [activeSchedulerSlot, setActiveSchedulerSlot] = useState<ScheduleSlotRow | null>(null);

  // Read localStorage after hydration to avoid SSR mismatch
  useEffect(() => {
    setAutoPlayByScheduleState(localStorage.getItem(LS_SCHEDULE_KEY) === "true");
    setManualMvModeState(localStorage.getItem(LS_MANUAL_KEY) === "true");
  }, []);

  // Cross-tab sync: when admin panel or main page writes to localStorage,
  // the other tab picks it up via the storage event
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LS_SCHEDULE_KEY) {
        setAutoPlayByScheduleState(e.newValue === "true");
      }
      if (e.key === LS_MANUAL_KEY) {
        setManualMvModeState(e.newValue === "true");
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setAutoPlayBySchedule = useCallback((value: boolean) => {
    setAutoPlayByScheduleState(value);
    localStorage.setItem(LS_SCHEDULE_KEY, String(value));
  }, []);

  const setManualMvMode = useCallback((value: boolean) => {
    setManualMvModeState(value);
    localStorage.setItem(LS_MANUAL_KEY, String(value));
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchAndCheck = async () => {
      try {
        const res = await fetch("/api/admin/schedule");
        if (!res.ok) { return; }
        const data = (await res.json()) as { slots: ScheduleSlotRow[] };
        if (!cancelled) {
          setIsRmtvActive(checkRmtvActive(data.slots));
          setActiveDocumentarySlot(checkDocumentarySlot(data.slots));
          setActiveSchedulerSlot(checkActiveSlot(data.slots));
        }
      } catch {
        // fail silently — schedule polling is best-effort
      }
    };

    fetchAndCheck();
    const interval = setInterval(fetchAndCheck, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return {
    autoPlayBySchedule,
    setAutoPlayBySchedule,
    isRmtvActive,
    activeDocumentarySlot,
    activeSchedulerSlot,
    manualMvMode,
    setManualMvMode,
  };
}
