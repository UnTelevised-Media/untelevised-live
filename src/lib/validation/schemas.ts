import { z } from "zod";
import { StreamType, OverlayPosition } from "@/types";

// Base schemas
export const StreamTypeSchema = z.enum([
  "hls",
  "dash",
  "rtmp",
  "twitch",
  "youtube",
  "facebook",
  "tiktok",
  "rumble",
  "instagram",
  "twitter",
  "threads",
  "embed",
  "custom",
] as const);

export const OverlayPositionSchema = z.enum([
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "center",
] as const);

// Layout schemas
export const LayoutCellSchema = z.object({
  id: z.string(),
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().min(1),
  height: z.number().min(1),
  streamId: z.string().optional(),
  overlayPosition: OverlayPositionSchema,
});

export const LayoutTemplateSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  rows: z.number().min(1).max(10),
  cols: z.number().min(1).max(10),
  cells: z.array(LayoutCellSchema),
  previewImage: z.string().optional(),
});

export const CreateLayoutTemplateSchema = LayoutTemplateSchema.omit({
  id: true,
});

export const UpdateLayoutTemplateSchema = LayoutTemplateSchema.partial().omit({
  id: true,
});

// Video mode schemas
export const PrimaryVideoConfigSchema = z.object({
  streamUrl: z.string().url(),
  title: z.string().optional(),
  autoplay: z.boolean().default(true),
  controls: z.boolean().default(true),
  muted: z.boolean().default(true),
});

export const PrimaryVideoConfigUpdateSchema = z
  .object({
    streamUrl: z.string().url().optional(),
    title: z.string().optional(),
    autoplay: z.boolean().default(true),
    controls: z.boolean().default(true),
    muted: z.boolean().default(true),
  })
  .transform((data) => ({
    ...data,
    autoplay: data.autoplay ?? true,
    controls: data.controls ?? true,
    muted: data.muted ?? true,
  }));

export const OverlayStyleSchema = z.object({
  backgroundColor: z.string(),
  textColor: z.string(),
  fontSize: z.number().min(8).max(72),
  padding: z.number().min(0),
  borderRadius: z.number().min(0),
  opacity: z.number().min(0).max(1),
});

export const OverlayConfigSchema = z.object({
  showTitle: z.boolean(),
  showStreamerName: z.boolean(),
  showViewerCount: z.boolean(),
  showStatus: z.boolean(),
  position: OverlayPositionSchema,
  style: OverlayStyleSchema,
});

export const CompositeSettingsSchema = z.object({
  outputResolution: z.string(),
  outputBitrate: z.number().min(100),
  outputFps: z.number().min(1).max(120),
  audioMixing: z.enum(["single", "mixed", "muted"]),
  transitionEffects: z.boolean(),
});

export const StreamWallConfigSchema = z.object({
  layoutTemplate: LayoutTemplateSchema.optional(),
  selectedStreams: z.array(z.string()).optional(),
  showOverlays: z.boolean().optional(),
  overlayConfig: OverlayConfigSchema.optional(),
  compositeSettings: CompositeSettingsSchema.optional(),
});

export const VideoModeSchema = z.object({
  mode: z.enum(["primary", "stream-wall"]),
  primaryVideo: PrimaryVideoConfigSchema.optional(),
  streamWall: StreamWallConfigSchema.optional(),
});

export const VideoModeUpdateSchema = z.object({
  mode: z.enum(["primary", "stream-wall"]).optional(),
  primaryVideo: PrimaryVideoConfigUpdateSchema.optional(),
  streamWall: StreamWallConfigSchema.optional(),
});

// Stream schemas
export const StreamSubmissionSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().optional(),
  url: z.string().url("Invalid URL"),
  type: StreamTypeSchema.optional(),
});

export const CreateStreamSchema = z.object({
  url: z.string().url(),
  title: z.string().min(1),
  type: StreamTypeSchema,
  autoplay: z.boolean().default(true),
  muted: z.boolean().default(true),
  lowLatency: z.boolean().default(true),
});

export const UpdateStreamSchema = z.object({
  url: z.string().url().optional(),
  title: z.string().min(1).optional(),
  type: StreamTypeSchema.optional(),
  status: z.enum(["live", "offline", "starting", "error"]).optional(),
  thumbnail: z.string().optional(),
  viewerCount: z.number().min(0).optional(),
});

// Chat schemas
export const ChatMessageSchema = z.object({
  roomId: z.string().default("general"),
  content: z.string().min(1).max(1000),
});

export const ChatRoomJoinSchema = z.object({
  roomId: z.string(),
});

// Moderation schemas
export const ModerationActionSchema = z.object({
  action: z.enum([
    "ban",
    "timeout",
    "kick",
    "warn",
    "mute",
    "disable_stream",
    "enable_stream",
    "remove_stream",
    "flag_stream",
    "clear_flags",
  ]),
  target: z.string(),
  reason: z.string().optional(),
  duration: z.number().min(0).optional(),
});

// Storage schemas
export const FileActionSchema = z.object({
  action: z.enum(["copy", "move", "delete"]),
  destinationKey: z.string().optional(),
});

export const BulkFileActionSchema = z.object({
  keys: z.array(z.string()).min(1),
});

// Health check schemas
export const StreamHealthCheckSchema = z.object({
  streamId: z.string(),
  updateStatus: z.boolean().default(true),
});

// Composition schemas
export const CompositionConfigSchema = z.object({
  layout: LayoutTemplateSchema,
  streams: z.array(z.string()),
  overlayConfig: OverlayConfigSchema,
  compositeSettings: CompositeSettingsSchema,
});

export const CompositionStreamAssignmentSchema = z.object({
  cellId: z.string(),
  streamUrl: z.string().url(),
});

export const StreamAssignmentSchema = z.object({
  streamId: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const LayoutStreamAssignmentsSchema = z.object({
  streamAssignments: z.record(z.string(), StreamAssignmentSchema),
});

// Grid layout schemas
export const GridCellSchema = z
  .object({
    id: z.string(),
    x: z.number().min(0),
    y: z.number().min(0),
    width: z.number().min(1),
    height: z.number().min(1),
    streamId: z.string().optional(),
    isActive: z.boolean().default(false),
    overlayPosition: OverlayPositionSchema.default("bottom-right"),
  })
  .transform((data) => ({
    ...data,
    isActive: data.isActive ?? false,
    overlayPosition: data.overlayPosition ?? "bottom-right",
  }));

export const CreateLayoutSchema = z.object({
  name: z.string().min(1),
  rows: z.number().min(1).max(10),
  cols: z.number().min(1).max(10),
  cells: z.array(GridCellSchema).optional(),
});
