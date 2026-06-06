// No imports — safe to use in Cloudflare Workers, server code, and anywhere else.
// This is the authoritative list of valid broadcast type keys.
// Add / remove keys here, then add / remove the matching entry in constants.ts SCHEDULE_REGISTRY.
export const BROADCAST_TYPE_VALUES = [
  "protest-live-stream",
  "vod-replay",
  "documentary",
  "news",
  "radio",
  "community-event",
  "special-event",
  "off-air",
  "rmtv",
] as const;

export type BroadcastType = (typeof BROADCAST_TYPE_VALUES)[number];
