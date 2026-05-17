import { Stream, StreamType } from "@/types";
import { isValidUrl, extractVideoId, extractChannelName } from "@/lib/utils";
import { YouTubeService } from "./youtube-service";
import { TwitchService } from "./twitch-service";
import { StreamScraperService } from "./stream-scraper-service";

export interface SocialStreamMetadata {
  platform: "youtube" | "twitch" | "tiktok" | "facebook";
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

export interface SocialStreamValidationResult {
  isValid: boolean;
  platform?: "youtube" | "twitch" | "tiktok" | "facebook";
  error?: string;
  metadata?: SocialStreamMetadata;
}

export class SocialStreamService {
  /**
   * Validate and extract metadata from social media stream URLs
   * Enhanced with API integration and fallback mechanisms
   */
  static async validateSocialStreamUrl(
    url: string
  ): Promise<SocialStreamValidationResult> {
    if (!isValidUrl(url)) {
      return {
        isValid: false,
        error: "Invalid URL format",
      };
    }

    try {
      const parsedUrl = new URL(url);
      const hostname = parsedUrl.hostname.toLowerCase();

      if (hostname.includes("youtube.com") || hostname.includes("youtu.be")) {
        return await this.validateYouTubeUrlEnhanced(parsedUrl);
      } else if (hostname.includes("twitch.tv")) {
        return await this.validateTwitchUrlEnhanced(parsedUrl);
      } else if (hostname.includes("tiktok.com")) {
        return this.validateTikTokUrlEnhanced(parsedUrl);
      } else if (
        hostname.includes("facebook.com") ||
        hostname.includes("fb.com")
      ) {
        return this.validateFacebookUrlEnhanced(parsedUrl);
      } else {
        return {
          isValid: false,
          error: "Unsupported social media platform",
        };
      }
    } catch {
      return {
        isValid: false,
        error: "Failed to parse URL",
      };
    }
  }

  /**
   * Enhanced YouTube validation with API integration
   */
  private static async validateYouTubeUrlEnhanced(
    parsedUrl: URL
  ): Promise<SocialStreamValidationResult> {
    try {
      // Try API-enhanced validation first
      if (YouTubeService.isApiAvailable()) {
        return await YouTubeService.validateAndEnrichYouTubeUrl(parsedUrl);
      }

      // Fallback to basic validation
      return this.validateYouTubeUrl(parsedUrl);
    } catch (error) {
      console.warn("YouTube API validation failed, using fallback:", error);
      return this.validateYouTubeUrl(parsedUrl);
    }
  }

  /**
   * Enhanced Twitch validation with API integration
   */
  private static async validateTwitchUrlEnhanced(
    parsedUrl: URL
  ): Promise<SocialStreamValidationResult> {
    try {
      // Try API-enhanced validation first
      if (TwitchService.isApiAvailable()) {
        return await TwitchService.validateAndEnrichTwitchUrl(parsedUrl);
      }

      // Fallback to basic validation
      return this.validateTwitchUrl(parsedUrl);
    } catch (error) {
      console.warn("Twitch API validation failed, using fallback:", error);
      return this.validateTwitchUrl(parsedUrl);
    }
  }

  /**
   * Enhanced TikTok validation with scraping fallback
   */
  private static validateTikTokUrlEnhanced(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    try {
      // Use basic validation for now, could be enhanced with scraping
      const result = this.validateTikTokUrl(parsedUrl);

      // If scraping is enabled and basic validation succeeds, could enhance with scraping
      if (result.isValid && StreamScraperService.isScrapingEnabled()) {
        // Note: In a full implementation, this would use scraping for additional metadata
        console.log(
          "TikTok scraping available but not implemented in basic validation"
        );
      }

      return result;
    } catch (error) {
      console.warn("TikTok validation failed:", error);
      return {
        isValid: false,
        error: "Failed to validate TikTok URL",
      };
    }
  }

  /**
   * Enhanced Facebook validation with scraping fallback
   */
  private static validateFacebookUrlEnhanced(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    try {
      // Use basic validation for now, could be enhanced with scraping
      const result = this.validateFacebookUrl(parsedUrl);

      // If scraping is enabled and basic validation succeeds, could enhance with scraping
      if (result.isValid && StreamScraperService.isScrapingEnabled()) {
        // Note: In a full implementation, this would use scraping for additional metadata
        console.log(
          "Facebook scraping available but not implemented in basic validation"
        );
      }

      return result;
    } catch (error) {
      console.warn("Facebook validation failed:", error);
      return {
        isValid: false,
        error: "Failed to validate Facebook URL",
      };
    }
  }

  /**
   * Create a social stream configuration from a validated URL
   */
  static async createSocialStream(
    url: string,
    title?: string
  ): Promise<{ success: boolean; stream?: Stream; error?: string }> {
    const validation = await this.validateSocialStreamUrl(url);

    if (!validation.isValid || !validation.metadata) {
      return {
        success: false,
        error: validation.error ?? "Invalid social stream URL",
      };
    }

    const stream: Stream = {
      id: `social_${Date.now()}_${Math.random().toString(36).substring(2)}`,
      title: title ?? validation.metadata.title ?? "Social Stream",
      url: validation.metadata.embedUrl,
      type: "social-stream" as StreamType,
      status: validation.metadata.isLive ? "live" : "offline",
      thumbnail: validation.metadata.thumbnailUrl,
      viewerCount: validation.metadata.viewerCount,
      startedAt: new Date(),
      metadata: {
        streamerName: validation.metadata.channelName,
        category: validation.metadata.platform,
      },
    };

    return {
      success: true,
      stream,
    };
  }

  /**
   * Validate YouTube URLs (basic fallback method)
   */
  private static validateYouTubeUrl(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    const videoId = extractVideoId(parsedUrl.toString());

    if (!videoId) {
      return {
        isValid: false,
        error: "Could not extract video ID from YouTube URL",
      };
    }

    // Check if it's a live stream URL
    const isLive =
      parsedUrl.pathname.includes("/live/") ||
      parsedUrl.searchParams.has("live");

    const origin = typeof window !== "undefined" ? window.location.origin : "https://untelevised.live";
    const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(origin)}`;

    const metadata: SocialStreamMetadata = {
      platform: "youtube",
      originalUrl: parsedUrl.toString(),
      embedUrl,
      channelId: videoId,
      isLive,
      extractedAt: new Date(),
    };

    return {
      isValid: true,
      platform: "youtube",
      metadata,
    };
  }

  /**
   * Validate Twitch URLs (basic fallback method)
   */
  private static validateTwitchUrl(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    const channelName = extractChannelName(parsedUrl.toString());

    if (!channelName) {
      return {
        isValid: false,
        error: "Invalid Twitch URL - missing channel name",
      };
    }

    // Use a safe hostname for Twitch embeds
    const hostname =
      typeof window !== "undefined"
        ? window.location.hostname
        : "untelevised.live";
    const embedUrl = `https://player.twitch.tv/?channel=${channelName}&parent=${hostname}&autoplay=true&muted=true`;

    const metadata: SocialStreamMetadata = {
      platform: "twitch",
      originalUrl: parsedUrl.toString(),
      embedUrl,
      channelName,
      isLive: true, // Twitch URLs are typically for live streams
      extractedAt: new Date(),
    };

    return {
      isValid: true,
      platform: "twitch",
      metadata,
    };
  }

  /**
   * Validate TikTok URLs
   */
  private static validateTikTokUrl(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    const pathname = parsedUrl.pathname;
    const isLiveUrl =
      pathname.includes("/live/") || pathname.endsWith("/live");
    const userMatch = pathname.match(/@([^\/]+)/);
    const videoMatch = pathname.match(/\/video\/(\d+)/);

    if (!userMatch && !videoMatch) {
      return {
        isValid: false,
        error: "Invalid TikTok URL - could not extract user or video ID",
      };
    }

    // TikTok live streams cannot be embedded — return early with a useful error
    if (isLiveUrl) {
      return {
        isValid: false,
        error: "TikTok live streams cannot be embedded. Click 'Open in tiktok' to watch directly.",
      };
    }

    if (!videoMatch) {
      return {
        isValid: false,
        error: "Only TikTok video posts can be embedded. Live streams must be opened on TikTok.",
      };
    }

    const videoId = videoMatch[1];
    const channelName = userMatch?.[1] ?? "";

    const metadata: SocialStreamMetadata = {
      platform: "tiktok",
      originalUrl: parsedUrl.toString(),
      embedUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
      channelName,
      isLive: false,
      extractedAt: new Date(),
    };

    return {
      isValid: true,
      platform: "tiktok",
      metadata,
    };
  }

  /**
   * Validate Facebook URLs
   */
  private static validateFacebookUrl(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    const isLiveUrl =
      parsedUrl.pathname.includes("/live/") ||
      parsedUrl.pathname.includes("/videos/");

    if (!isLiveUrl) {
      return {
        isValid: false,
        error: "Facebook URL must be a live stream or video URL",
      };
    }

    const embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(parsedUrl.toString())}&show_text=false&autoplay=1`;

    const metadata: SocialStreamMetadata = {
      platform: "facebook",
      originalUrl: parsedUrl.toString(),
      embedUrl,
      isLive: parsedUrl.pathname.includes("/live/"),
      extractedAt: new Date(),
    };

    return {
      isValid: true,
      platform: "facebook",
      metadata,
    };
  }

  /**
   * Get supported social media platforms
   */
  static getSupportedPlatforms(): Array<{
    name: string;
    platform: "youtube" | "twitch" | "tiktok" | "facebook";
    description: string;
    urlExample: string;
  }> {
    return [
      {
        name: "YouTube",
        platform: "youtube",
        description: "YouTube live streams and videos",
        urlExample:
          "https://www.youtube.com/watch?v=VIDEO_ID or https://www.youtube.com/live/STREAM_ID",
      },
      {
        name: "Twitch",
        platform: "twitch",
        description: "Twitch live streams",
        urlExample: "https://www.twitch.tv/CHANNEL_NAME",
      },
      {
        name: "TikTok",
        platform: "tiktok",
        description: "TikTok live streams and videos",
        urlExample:
          "https://www.tiktok.com/@USERNAME/live or https://www.tiktok.com/@USERNAME/video/VIDEO_ID",
      },
      {
        name: "Facebook",
        platform: "facebook",
        description: "Facebook live streams and videos",
        urlExample:
          "https://www.facebook.com/PAGE/live/ or https://www.facebook.com/PAGE/videos/VIDEO_ID",
      },
    ];
  }
}
