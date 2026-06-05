"use client";

import { useState, useEffect, useCallback } from "react";

const LS_KEY = "rmtv_autoplay_schedule";

interface ScheduleSlot {
  id: string;
  broadcast_type: string;
  day_of_week: number;
  start_hour: number;
  end_hour: number;
  is_active: boolean;
}

function checkRmtvActive(slots: ScheduleSlot[]): boolean {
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

export function useScheduleAutoplay() {
  const [autoPlayBySchedule, setAutoPlayByScheduleState] = useState(false);
  const [isRmtvActive, setIsRmtvActive] = useState(false);

  // Read localStorage after hydration to avoid SSR mismatch
  useEffect(() => {
    setAutoPlayByScheduleState(localStorage.getItem(LS_KEY) === "true");
  }, []);

  const setAutoPlayBySchedule = useCallback((value: boolean) => {
    setAutoPlayByScheduleState(value);
    localStorage.setItem(LS_KEY, String(value));
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchAndCheck = async () => {
      try {
        const res = await fetch("/api/admin/schedule");
        if (!res.ok) { return; }
        const data = (await res.json()) as { slots: ScheduleSlot[] };
        if (!cancelled) {
          setIsRmtvActive(checkRmtvActive(data.slots));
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

  return { autoPlayBySchedule, setAutoPlayBySchedule, isRmtvActive };
}
