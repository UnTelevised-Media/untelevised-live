// Core streaming types
export interface Stream {
  id: string;
  title: string;
  url: string;
  type: StreamType;
  status: StreamStatus;
  thumbnail?: string;
  viewerCount?: number;
  startedAt?: Date;
  metadata?: StreamMetadata;
}

export type StreamType =
  | "hls"
  | "dash"
  | "rtmp"
  | "twitch"
  | "youtube"
  | "facebook"
  | "tiktok"
  | "rumble"
  | "instagram"
  | "twitter"
  | "threads"
  | "embed"
  | "custom"
  | "social-stream"
  | "file-url"
  | "stream-wall";

export type StreamStatus = "live" | "offline" | "starting" | "error";

export interface StreamMetadata {
  streamerName?: string;
  category?: string;
  tags?: string[];
  language?: string;
  quality?: StreamQuality;
  platform?: string;
  chatCount?: number;
}

export interface StreamQuality {
  resolution: string;
  bitrate: number;
  fps: number;
  codec?: string;
  profile?: string;
}

// New Video Intake Types
export interface SocialStreamConfig {
  platform: "youtube" | "twitch" | "tiktok" | "facebook";
  originalUrl: string;
  embedUrl: string;
  channelId?: string;
  channelName?: string;
  isLive: boolean;
  extractedAt: Date;
}

export interface FileUrlConfig {
  originalUrl: string;
  fileType: "mp4" | "webm" | "avi" | "mov" | "mkv" | "other";
  fileSize?: number;
  duration?: number;
  isDirectPlayback: boolean;
  supportedFormats: string[];
}

export interface StreamWallIntakeConfig {
  layoutTemplate: LayoutTemplate;
  selectedStreams: string[];
  showOverlays: boolean;
  overlayConfig: OverlayConfig;
  compositeSettings: CompositeSettings;
  electronConfig?: {
    serverUrl: string;
    compositeEndpoint: string;
    overlayMetadata: boolean;
  };
}

// Video Display Mode types
export type VideoDisplayMode =
  | "primary"        // backward-compat alias → treated as stream-intake
  | "offline"        // station is off the air
  | "scheduler"      // schedule-driven broadcast
  | "stream-intake"  // manual HLS / DASH / social / file-URL player
  | "stream-wall"    // multi-stream grid
  | "music-video"    // continuous RM.tv music-video rotation
  | "media-library"; // on-demand R2 file playback

export interface VideoModeConfig {
  mode: VideoDisplayMode;
  primaryVideo?: PrimaryVideoConfig;
  streamWall?: StreamWallConfig;
  lastUpdated: Date;
  updatedBy?: string;
}

// ViewData System - Inspired by Anchor's elegant approach
export type ViewData =
  | {
      kind: "primary";
      title?: string;
      url: string;
      fill: boolean;
      autoplay?: boolean;
      controls?: boolean;
      muted?: boolean;
    }
  | {
      kind: "stream-wall";
      title?: string;
      streams: Stream[];
      layoutTemplate: LayoutTemplate;
      showOverlays?: boolean;
      overlayConfig?: OverlayConfig;
      fill: boolean;
    }
  | {
      kind: "offline";
      title?: string;
      message?: string;
      fill: boolean;
    }
  | {
      kind: "embed";
      title?: string;
      url: string;
      fill: boolean;
    };

export interface PrimaryVideoConfig {
  streamUrl: string;
  title?: string;
  autoplay: boolean;
  controls: boolean;
  muted: boolean;
}

export interface StreamWallConfig {
  layoutTemplate: LayoutTemplate;
  selectedStreams: string[];
  showOverlays: boolean;
  overlayConfig: OverlayConfig;
  compositeSettings: CompositeSettings;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: LayoutCell[];
  previewImage?: string;
}

export interface LayoutCell {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  streamId?: string;
  overlayPosition: OverlayPosition;
}

export interface OverlayConfig {
  showTitle: boolean;
  showStreamerName: boolean;
  showViewerCount: boolean;
  showStatus: boolean;
  position: OverlayPosition;
  style: OverlayStyle;
}

export interface OverlayStyle {
  backgroundColor: string;
  textColor: string;
  fontSize: number;
  padding: number;
  borderRadius: number;
  opacity: number;
}

export type OverlayPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "center";

export interface CompositeSettings {
  outputResolution: string;
  outputBitrate: number;
  outputFps: number;
  audioMixing: AudioMixingMode;
  transitionEffects: boolean;
}

export type AudioMixingMode = "single" | "mixed" | "muted";

// Grid layout types (enhanced)
export interface GridLayout {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: GridCell[];
}

export interface GridCell {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  streamId?: string;
  isActive: boolean;
  overlayPosition: OverlayPosition;
}

export interface GridPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Chat types
export interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
  type: MessageType;
  metadata?: MessageMetadata;
  // Enhanced features
  mentions?: string[]; // User IDs mentioned in the message
  reactions?: MessageReaction[];
  replyTo?: string; // Message ID this is replying to
  edited?: boolean;
  editedAt?: Date;
  user?: User; // Full user object for display
  // Moderation features
  isDeleted?: boolean;
  deletedBy?: string;
  deletedAt?: Date;
  deletionReason?: string;
  moderationFlags?: string[];
  isFiltered?: boolean;
}

export type MessageType = "message" | "system" | "announcement" | "moderation";

export interface MessageMetadata {
  isHighlighted?: boolean;
  isModerator?: boolean;
  isStreamer?: boolean;
  emotes?: Emote[];
}

export interface MessageReaction {
  emoji: string;
  users: string[]; // User IDs who reacted
  count: number;
}

export interface Emote {
  id: string;
  name: string;
  url: string;
  position: [number, number];
}

// User types
export interface User {
  id: string;
  username: string;
  email?: string;
  displayName?: string;
  avatar?: string;
  role: UserRole;
  permissions: Permission[];
  preferences: UserPreferences;
  createdAt: Date;
  lastActiveAt: Date;
  status?: "online" | "offline" | "away";
  isGuest?: boolean;
  // Moderation fields
  isBanned?: boolean;
  banExpiresAt?: Date;
  isTimedOut?: boolean;
  timeoutExpiresAt?: Date;
  isMuted?: boolean;
  muteExpiresAt?: Date;
  moderationScore?: number;
  warningCount?: number;
}

export type UserRole =
  | "viewer"
  | "trusted"
  | "curator"
  | "moderator"
  | "streamer"
  | "admin"
  | "owner";

export type Permission =
  | "chat.send"
  | "chat.moderate"
  | "chat.delete"
  | "chat.timeout"
  | "chat.ban"
  | "chat.slowmode"
  | "chat.filter.manage"
  | "stream.manage"
  | "stream.create"
  | "stream.suggest"
  | "stream.vote"
  | "stream.view"
  | "user.ban"
  | "user.kick"
  | "user.timeout"
  | "user.role.assign"
  | "user.profile.moderate"
  | "user.history.view"
  | "moderation.log.view"
  | "moderation.appeals.manage"
  | "admin.access"
  | "video.mode.switch"
  | "video.layout.manage"
  | "video.streams.assign"
  | "video.composite.control"
  | "layout.suggest"
  | "announcement.manage"
  | "announcement.suggest"
  | "settings.manage"
  | "reaction.add";

export interface UserPreferences {
  theme: "light" | "dark" | "auto";
  chatNotifications: boolean;
  streamNotifications: boolean;
  autoplay: boolean;
  defaultVolume: number;
  preferredQuality: "auto" | "high" | "medium" | "low";
}

// UnTelevised Actions - Similar to Anchor's AnchorActions
export interface UnTelevisedActions {
  register: (username: string, password: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendMessage: (body: string) => Promise<void>;
  updateView: (view: ViewData) => Promise<void>;
  updateAnnouncement: (message: string) => Promise<void>;
  // Guest mode actions
  createGuestSession: (displayName: string) => Promise<GuestUser>;
  upgradeGuestToUser: (
    username: string,
    password: string,
    email?: string
  ) => Promise<User>;
}

// Guest User type
export interface GuestUser {
  id: string;
  displayName: string;
  isGuest: true;
  token: string;
  createdAt: Date;
  expiresAt: Date;
}

// Enhanced User Info
export interface UnTelevisedUserInfo {
  userId: string;
  username?: string;
  displayName: string;
  isGuest: boolean;
  role: UserRole;
  permissions: Permission[];
  avatar?: string;
}

// WebSocket types
export interface WebSocketMessage {
  type: WebSocketMessageType;
  payload: unknown;
  timestamp: Date;
  userId?: string;
}

export type WebSocketMessageType =
  | "chat.message"
  | "chat.send"
  | "chat.join"
  | "chat.leave"
  | "chat.typing"
  | "stream.update"
  | "stream.start"
  | "stream.stop"
  | "grid.update"
  | "user.update"
  | "system.announcement"
  | "error"
  | "settings.update"
  | "request.initial_state"
  | "announcement.update"
  | "announcement.clear"
  | "view.update";

// API types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Cloudflare Durable Objects types
export interface ChatRoomState {
  id: string;
  name: string;
  users: Map<string, User>;
  messages: ChatMessage[];
  settings: ChatRoomSettings;
}

export interface ChatRoomSettings {
  maxMessages: number;
  slowMode: number;
  subscribersOnly: boolean;
  moderatorsOnly: boolean;
  allowEmotes: boolean;
  allowLinks: boolean;
}

export interface StreamState {
  id: string;
  layout: GridLayout;
  activeStreams: Map<string, Stream>;
  viewerCount: number;
  settings: StreamSettings;
}

export interface StreamSettings {
  autoSwitchQuality: boolean;
  syncAcrossViewers: boolean;
  allowViewerControl: boolean;
  moderationEnabled: boolean;
}

// Analytics types
export interface AnalyticsEvent {
  type: string;
  properties: Record<string, unknown>;
  userId?: string;
  sessionId: string;
  timestamp: Date;
}

export interface ViewerMetrics {
  concurrent: number;
  peak: number;
  total: number;
  averageWatchTime: number;
  bounceRate: number;
}

export interface StreamMetrics {
  viewTime: number;
  interactions: number;
  chatMessages: number;
  quality: StreamQuality;
  errors: number;
}

// Admin Dashboard types
export interface AdminDashboardState {
  videoMode: VideoModeConfig;
  availableStreams: Stream[];
  layoutTemplates: LayoutTemplate[];
  systemStatus: SystemStatus;
  recentActions: AdminAction[];
}

export interface SystemStatus {
  compositeEngine: EngineStatus;
  streamHealth: StreamHealthStatus[];
  serverLoad: ServerLoadMetrics;
  activeConnections: number;
}

export interface EngineStatus {
  status: "running" | "stopped" | "error" | "starting";
  uptime: number;
  lastError?: string;
  performance: PerformanceMetrics;
}

export interface StreamHealthStatus {
  streamId: string;
  status: "healthy" | "degraded" | "offline" | "error";
  latency: number;
  bitrate: number;
  droppedFrames: number;
  lastCheck: Date;
}

export interface ServerLoadMetrics {
  cpu: number;
  memory: number;
  bandwidth: number;
  storage: number;
}

export interface PerformanceMetrics {
  fps: number;
  encodingTime: number;
  memoryUsage: number;
  cpuUsage: number;
}

export interface AdminAction {
  id: string;
  type: AdminActionType;
  description: string;
  userId: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export type AdminActionType =
  | "video.mode.changed"
  | "layout.template.created"
  | "layout.template.updated"
  | "stream.assigned"
  | "stream.removed"
  | "composite.settings.updated"
  | "system.restart"
  | "user.permission.changed";

// Chat Moderation types
export interface ModerationAction {
  id: string;
  type: ModerationActionType;
  targetType: "user" | "message" | "room";
  targetId: string;
  moderatorId: string;
  moderatorUsername: string;
  reason?: string;
  duration?: number; // in minutes for timeouts
  timestamp: Date;
  expiresAt?: Date;
  metadata?: Record<string, unknown>;
}

export type ModerationActionType =
  | "message.delete"
  | "user.timeout"
  | "user.ban"
  | "user.unban"
  | "user.kick"
  | "user.warn"
  | "user.mute"
  | "user.unmute"
  | "room.slowmode.enable"
  | "room.slowmode.disable"
  | "filter.add"
  | "filter.remove"
  | "role.promote"
  | "role.demote";

export interface UserTimeout {
  id: string;
  userId: string;
  moderatorId: string;
  reason: string;
  duration: number; // minutes
  startTime: Date;
  endTime: Date;
  isActive: boolean;
}

export interface UserBan {
  id: string;
  userId: string;
  moderatorId: string;
  reason: string;
  timestamp: Date;
  isPermanent: boolean;
  expiresAt?: Date;
  isActive: boolean;
  appealId?: string;
}

export interface ChatFilter {
  id: string;
  type: "word" | "regex" | "link" | "spam";
  pattern: string;
  action: "delete" | "timeout" | "warn" | "flag";
  severity: "low" | "medium" | "high";
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  duration?: number; // Duration in minutes for timeout actions
  reason: string; // Reason for the filter
}

export interface ModerationAppeal {
  id: string;
  userId: string;
  username: string;
  banId: string;
  reason: string; // This is the ban reason
  message: string;
  status: "pending" | "approved" | "denied";
  submittedAt: Date;

  reviewedAt?: string;
  reviewedBy?: string;
  reviewerNotes?: string;
  reviewNote?: string; // Alternative property name used in components
  banReason?: string; // Alternative property name used in components
}

export interface ModerationLog {
  id: string;
  action: ModerationAction;
  targetUser?: User;
  targetUsername?: string; // For component compatibility
  targetMessage?: ChatMessage;
  moderator: User;
  moderatorUsername: string; // For component compatibility
  timestamp: Date;
  reason?: string; // Reason for the action
  duration?: number; // Duration in minutes for timeouts
  details: Record<string, unknown>;
}

export interface ModerationStats {
  totalActions: number;
  actionsToday: number;
  activeTimeouts: number;
  activeBans: number;
  pendingAppeals: number;
  actionsByType: Record<ModerationActionType, number>;
  topModerators: Array<{
    userId: string;
    username: string;
    actionCount: number;
  }>;
}

export interface ChatRoomModerationSettings {
  slowMode: {
    enabled: boolean;
    delay: number; // seconds between messages
  };
  filters: ChatFilter[];
  maxMessageLength: number;
  allowLinks: boolean;
  allowImages: boolean;
  requireVerification: boolean;
  autoModeration: {
    enabled: boolean;
    spamDetection: boolean;
    toxicityFilter: boolean;
  };
}

export interface UserModerationProfile {
  userId: string;
  warnings: number;
  timeouts: UserTimeout[];
  bans: UserBan[];
  messageHistory: ChatMessage[];
  moderationScore: number; // 0-100, lower is worse
  lastModerated?: Date;
  notes: Array<{
    id: string;
    moderatorId: string;
    note: string;
    timestamp: Date;
  }>;
}

// Video Mode Management types
export interface VideoModeManager {
  getCurrentMode(): VideoModeConfig;
  switchMode(
    mode: VideoDisplayMode,
    config?: Partial<VideoModeConfig>
  ): Promise<void>;
  updatePrimaryVideo(config: PrimaryVideoConfig): Promise<void>;
  updateStreamWall(config: Partial<StreamWallConfig>): Promise<void>;
  getAvailableLayouts(): LayoutTemplate[];
  createLayout(template: Omit<LayoutTemplate, "id">): Promise<LayoutTemplate>;
  updateLayout(id: string, updates: Partial<LayoutTemplate>): Promise<void>;
  deleteLayout(id: string): Promise<void>;
}

// Edit BROADCAST_TYPE_VALUES in lib/schedule/values.ts to add/remove broadcast types
import type { BroadcastType } from "@/lib/schedule/values";
export type { BroadcastType };

// Music video metadata parsed from filename
export interface MusicVideoMetadata {
  artist: string;
  title: string;
  featuring?: string;
  remix?: string;
  album?: string;
  releaseYear?: number;
}

// A single music video item from R2
export interface MusicVideoItem {
  key: string;
  publicUrl: string;
  metadata: MusicVideoMetadata;
}

// State shape for the music video player
export interface MusicVideoPlayerState {
  isActive: boolean;
  currentVideo: MusicVideoItem | null;
  currentTime: number;
  duration: number;
}

export interface ScheduleSlot {
  id: string;
  title: string;
  description?: string;
  broadcastType: BroadcastType;
  dayOfWeek: number;  // 0=Sunday … 6=Saturday
  startHour: number;  // 0–23
  endHour: number;    // 1–24 (24 = midnight / end of day)
  streamId?: string;
  tags?: string[];
}

// Snake-case DB/API row shape — mirrors the schedule_slots table
export interface ScheduleSlotRow {
  id: string;
  title: string;
  description: string | null;
  broadcast_type: BroadcastType;
  day_of_week: number;
  start_hour: number;
  end_hour: number;
  stream_id: string | null;
  tags: string[] | null;
  is_active: boolean;
  sort_order: number | null;
  documentary_keys: string[] | null;
}

export interface DocumentaryMetadata {
  title: string;
  director?: string;
  year?: number;
}

// Electron Composition Engine types
export interface CompositionEngine {
  start(): Promise<void>;
  stop(): Promise<void>;
  updateLayout(layout: LayoutTemplate): Promise<void>;
  assignStream(cellId: string, streamUrl: string): Promise<void>;
  removeStream(cellId: string): Promise<void>;
  updateOverlays(config: OverlayConfig): Promise<void>;
  getStatus(): EngineStatus;
  getOutputUrl(): string;
}
