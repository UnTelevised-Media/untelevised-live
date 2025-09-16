/**
 * Comprehensive TypeScript interfaces for social media stream integration
 * This file provides type safety for all social media platform integrations
 */

/**
 * Supported social media platforms
 */
export type SocialPlatform = "youtube" | "twitch" | "tiktok" | "facebook";

/**
 * Social stream metadata interface
 */
export interface SocialStreamMetadata {
  platform: SocialPlatform;
  originalUrl: string;
  embedUrl: string;
  channelId?: string;
  channelName?: string;
  isLive: boolean;
  title?: string;
  description?: string;
  thumbnailUrl?: string;
  viewerCount?: number;
  extractedAt: Date;
}

/**
 * Social stream validation result
 */
export interface SocialStreamValidationResult {
  isValid: boolean;
  platform?: SocialPlatform;
  error?: string;
  metadata?: SocialStreamMetadata;
}

/**
 * YouTube API response types
 */
// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace YouTube {
  export interface VideoSnippet {
    title: string;
    channelTitle: string;
    channelId: string;
    description: string;
    thumbnails: {
      default: { url: string };
      medium: { url: string };
      high: { url: string };
      standard?: { url: string };
      maxres?: { url: string };
    };
    liveBroadcastContent: "live" | "upcoming" | "none";
  }

  export interface LiveStreamingDetails {
    actualStartTime?: string;
    scheduledStartTime?: string;
    concurrentViewers?: string;
    activeLiveChatId?: string;
  }

  export interface VideoStatistics {
    viewCount?: string;
    likeCount?: string;
    commentCount?: string;
  }

  export interface VideoItem {
    id: string;
    snippet: VideoSnippet;
    liveStreamingDetails?: LiveStreamingDetails;
    statistics?: VideoStatistics;
  }

  export interface VideoResponse {
    items: VideoItem[];
    pageInfo: {
      totalResults: number;
      resultsPerPage: number;
    };
  }

  export interface ChannelSnippet {
    title: string;
    description: string;
    thumbnails: {
      default: { url: string };
      medium: { url: string };
      high: { url: string };
    };
  }

  export interface ChannelItem {
    id: string;
    snippet: ChannelSnippet;
  }

  export interface ChannelResponse {
    items: ChannelItem[];
  }
}

/**
 * Twitch API response types
 */
// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace Twitch {
  export interface TokenResponse {
    access_token: string;
    expires_in: number;
    token_type: string;
  }

  export interface StreamData {
    id: string;
    user_id: string;
    user_login: string;
    user_name: string;
    game_id: string;
    game_name: string;
    type: "live" | "";
    title: string;
    viewer_count: number;
    started_at: string;
    language: string;
    thumbnail_url: string;
    tag_ids: string[];
    is_mature: boolean;
  }

  export interface StreamResponse {
    data: StreamData[];
    pagination?: {
      cursor?: string;
    };
  }

  export interface UserData {
    id: string;
    login: string;
    display_name: string;
    type: string;
    broadcaster_type: string;
    description: string;
    profile_image_url: string;
    offline_image_url: string;
    view_count: number;
    created_at: string;
  }

  export interface UserResponse {
    data: UserData[];
  }
}

/**
 * Stream scraping types
 */
export interface StreamScrapingResult {
  isLive: boolean;
  title?: string;
  description?: string;
  viewerCount?: number;
  thumbnailUrl?: string;
  channelName?: string;
  error?: string;
}

export interface ScrapingOptions {
  timeout?: number;
  retries?: number;
  userAgent?: string;
  enableJavaScript?: boolean;
}

/**
 * Service configuration types
 */
export interface ServiceConfig {
  youtube: {
    apiKey?: string;
    enabled: boolean;
  };
  twitch: {
    clientId?: string;
    clientSecret?: string;
    enabled: boolean;
  };
  facebook: {
    appId?: string;
    appSecret?: string;
    enabled: boolean;
  };
  scraping: {
    enabled: boolean;
    timeout: number;
    retries: number;
  };
}

/**
 * Error types for social stream services
 */
export interface SocialStreamError {
  type:
    | "api_error"
    | "validation_error"
    | "network_error"
    | "rate_limit"
    | "auth_error";
  message: string;
  platform?: SocialPlatform;
  retryable: boolean;
  details?: Record<string, unknown>;
}

/**
 * Platform-specific embed options
 */
export interface EmbedOptions {
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  width?: number;
  height?: number;
  [key: string]: unknown;
}

export interface YouTubeEmbedOptions extends EmbedOptions {
  rel?: boolean;
  modestbranding?: boolean;
  iv_load_policy?: number;
  origin?: string;
}

export interface TwitchEmbedOptions extends EmbedOptions {
  parent?: string;
  chat?: boolean;
  time?: string;
}

export interface TikTokEmbedOptions extends EmbedOptions {
  // TikTok-specific options would go here
  placeholder?: string; // Placeholder to avoid empty interface
}

export interface FacebookEmbedOptions extends EmbedOptions {
  show_text?: boolean;
  // Facebook-specific options would go here
}

/**
 * Service status and health monitoring
 */
export interface ServiceStatus {
  platform: SocialPlatform;
  available: boolean;
  lastChecked: Date;
  responseTime?: number;
  error?: string;
}

export interface ServiceHealth {
  overall: "healthy" | "degraded" | "down";
  services: ServiceStatus[];
  lastUpdated: Date;
}

/**
 * Rate limiting types
 */
export interface RateLimitInfo {
  platform: SocialPlatform;
  limit: number;
  remaining: number;
  resetTime: Date;
}

/**
 * Cache types for API responses
 */
export interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  key: string;
}

export interface TokenCache {
  token: string;
  expiresAt: number;
  platform: SocialPlatform;
}
