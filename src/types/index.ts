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
  | "custom";

export type StreamStatus = "live" | "offline" | "starting" | "error";

export interface StreamMetadata {
  streamerName?: string;
  category?: string;
  tags?: string[];
  language?: string;
  quality?: StreamQuality;
}

export interface StreamQuality {
  resolution: string;
  bitrate: number;
  fps: number;
  codec?: string;
  profile?: string;
}

// Video Display Mode types
export type VideoDisplayMode = "primary" | "stream-wall";

export interface VideoModeConfig {
  mode: VideoDisplayMode;
  primaryVideo?: PrimaryVideoConfig;
  streamWall?: StreamWallConfig;
  lastUpdated: Date;
  updatedBy?: string;
}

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
}

export type MessageType = "message" | "system" | "announcement" | "moderation";

export interface MessageMetadata {
  isHighlighted?: boolean;
  isModerator?: boolean;
  isStreamer?: boolean;
  emotes?: Emote[];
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
}

export type UserRole = "viewer" | "moderator" | "streamer" | "admin";

export type Permission =
  | "chat.send"
  | "chat.moderate"
  | "stream.manage"
  | "stream.create"
  | "user.ban"
  | "user.timeout"
  | "admin.access"
  | "video.mode.switch"
  | "video.layout.manage"
  | "video.streams.assign"
  | "video.composite.control";

export interface UserPreferences {
  theme: "light" | "dark" | "auto";
  chatNotifications: boolean;
  streamNotifications: boolean;
  autoplay: boolean;
  defaultVolume: number;
  preferredQuality: "auto" | "high" | "medium" | "low";
}

// WebSocket types
export interface WebSocketMessage {
  type: WebSocketMessageType;
  payload: any;
  timestamp: Date;
  userId?: string;
}

export type WebSocketMessageType =
  | "chat.message"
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
  | "settings.update";

// API types
export interface ApiResponse<T = any> {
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
  properties: Record<string, any>;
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
  metadata?: Record<string, any>;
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
