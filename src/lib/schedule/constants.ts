import type { ComponentType } from "react";
import {
  Wifi,
  Tv,
  Film,
  Newspaper,
  Music,
  Users,
  Star,
  Radio as RadioIcon,
  Tv2,
  Flame,
} from "lucide-react";
export const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const DAY_SHORT = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export const BROADCAST_TYPE_VALUES = [
  "live-stream",
  "vod-replay",
  "documentary",
  "news",
  "radio",
  "community-event",
  "troublemakers",
  "off-air",
  "rmtv",
] as const;

// BroadcastType is derived from the array above — add/remove values there only
export type BroadcastType = (typeof BROADCAST_TYPE_VALUES)[number];

export const BROADCAST_TYPES: { value: BroadcastType; label: string }[] = [
  { value: "live-stream", label: "Live Stream" },
  { value: "vod-replay", label: "VOD Replay" },
  { value: "documentary", label: "Documentary" },
  { value: "news", label: "News" },
  { value: "radio", label: "Radio" },
  { value: "community-event", label: "Community Event" },
  { value: "troublemakers", label: "Special Event" },
  { value: "off-air", label: "Off Air" },
  { value: "rmtv", label: "RM.tv" },
];

export const TYPE_CONFIG: Record<
  BroadcastType,
  {
    label: string;
    color: string;
    borderColor: string;
    bgColor: string;
    ringColor: string;
    Icon: ComponentType<{ className?: string }>;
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
    color: "text-sky-400",
    borderColor: "border-sky-500",
    bgColor: "bg-sky-500/15",
    ringColor: "ring-sky-500/40",
    Icon: Music,
  },
  "community-event": {
    label: "Community Event",
    color: "text-teal-400",
    borderColor: "border-teal-500",
    bgColor: "bg-teal-500/15",
    ringColor: "ring-teal-500/40",
    Icon: Users,
  },
  troublemakers: {
    label: "Troublemakers",
    color: "text-pink-400",
    borderColor: "border-pink-500",
    bgColor: "bg-pink-500/15",
    ringColor: "ring-pink-500/40",
    Icon: Flame,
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
    color: "text-green-400",
    borderColor: "border-green-500",
    bgColor: "bg-green-500/15",
    ringColor: "ring-green-500/40",
    Icon: Tv2,
  },
};

export function fmtHour(h: number): string {
  if (h === 0 || h === 24) {
    return "12am";
  }
  if (h === 12) {
    return "12pm";
  }
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}
