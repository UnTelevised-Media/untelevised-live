import type { ComponentType } from "react";
import {
  Wifi, Tv, Film, Newspaper, Music, Users, Flame,
  Radio as RadioIcon, Tv2,
  Star,
} from "lucide-react";

export const DAYS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
] as const;

export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

// ─── Single source of truth ───────────────────────────────────────────────────
// Add / rename / remove entries here only. Everything below is derived.
const SCHEDULE_REGISTRY = {
  "protest-live-stream":     { label: "Protest Live Stream",     color: "text-red-400",    borderColor: "border-red-500",    bgColor: "bg-red-500/15",    ringColor: "ring-red-500/40",    Icon: Wifi },
  "vod-replay":      { label: "VOD Replay",      color: "text-blue-400",   borderColor: "border-blue-500",   bgColor: "bg-blue-500/15",   ringColor: "ring-blue-500/40",   Icon: Tv },
  "documentary":       { label: "Documentary",     color: "text-purple-400", borderColor: "border-purple-500", bgColor: "bg-purple-500/15", ringColor: "ring-purple-500/40", Icon: Film },
  "news":              { label: "News",            color: "text-amber-400",  borderColor: "border-amber-500",  bgColor: "bg-amber-500/15",  ringColor: "ring-amber-500/40",  Icon: Newspaper },
  "radio":             { label: "Radio",           color: "text-sky-400",    borderColor: "border-sky-500",    bgColor: "bg-sky-500/15",    ringColor: "ring-sky-500/40",    Icon: Music },
  "community-event": { label: "Community Event", color: "text-teal-400",   borderColor: "border-teal-500",   bgColor: "bg-teal-500/15",   ringColor: "ring-teal-500/40",   Icon: Users },
  "special-event":     { label: "Special Event",   color: "text-pink-400",   borderColor: "border-pink-500",   bgColor: "bg-pink-500/15",   ringColor: "ring-pink-500/40",   Icon: Star },
  "rmtv":              { label: "RM.tv",           color: "text-green-400",  borderColor: "border-green-500",  bgColor: "bg-green-500/15",  ringColor: "ring-green-500/40",  Icon: Tv2 },
  "off-air":         { label: "Off Air",         color: "text-slate-500",  borderColor: "border-slate-600",  bgColor: "bg-slate-800/60",  ringColor: "ring-slate-600/40",  Icon: RadioIcon },
} satisfies Record<string, {
  label: string;
  color: string;
  borderColor: string;
  bgColor: string;
  ringColor: string;
  Icon: ComponentType<{ className?: string }>;
}>;

// ─── Derived exports ──────────────────────────────────────────────────────────
export type BroadcastType = keyof typeof SCHEDULE_REGISTRY;
export const TYPE_CONFIG = SCHEDULE_REGISTRY;
export const BROADCAST_TYPE_VALUES = Object.keys(SCHEDULE_REGISTRY) as [BroadcastType, ...BroadcastType[]];
export const BROADCAST_TYPES = BROADCAST_TYPE_VALUES.map(value => ({
  value,
  label: SCHEDULE_REGISTRY[value].label,
}));

export function fmtHour(h: number): string {
  if (h === 0 || h === 24) { return "12am"; }
  if (h === 12) { return "12pm"; }
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}
