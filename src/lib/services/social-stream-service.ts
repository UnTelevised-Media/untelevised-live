import { Stream, StreamType } from "@/types";
import { isValidUrl } from "@/lib/utils";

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
   */
  static validateSocialStreamUrl(url: string): SocialStreamValidationResult {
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
        return this.validateYouTubeUrl(parsedUrl);
      } else if (hostname.includes("twitch.tv")) {
        return this.validateTwitchUrl(parsedUrl);
      } else if (hostname.includes("tiktok.com")) {
        return this.validateTikTokUrl(parsedUrl);
      } else if (
        hostname.includes("facebook.com") ||
        hostname.includes("fb.com")
      ) {
        return this.validateFacebookUrl(parsedUrl);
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
   * Create a social stream configuration from a validated URL
   */
  static async createSocialStream(
    url: string,
    title?: string
  ): Promise<{ success: boolean; stream?: Stream; error?: string }> {
    const validation = this.validateSocialStreamUrl(url);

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
   * Validate YouTube URLs
   */
  private static validateYouTubeUrl(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    let videoId = "";
    let isLive = false;

    // Extract video ID from various YouTube URL formats
    if (parsedUrl.hostname.includes("youtu.be")) {
      videoId = parsedUrl.pathname.slice(1);
    } else if (parsedUrl.hostname.includes("youtube.com")) {
      videoId = parsedUrl.searchParams.get("v") ?? "";

      // Handle live streams
      if (!videoId && parsedUrl.pathname.includes("/live/")) {
        videoId = parsedUrl.pathname.split("/live/")[1] ?? "";
        isLive = true;
      }

      // Check if it's a live stream URL
      if (
        parsedUrl.pathname.includes("/live/") ||
        parsedUrl.searchParams.has("live")
      ) {
        isLive = true;
      }
    }

    if (!videoId) {
      return {
        isValid: false,
        error: "Could not extract video ID from YouTube URL",
      };
    }

    const embedUrl = `https://www.youtube.com/embed/${videoId}`;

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
   * Validate Twitch URLs
   */
  private static validateTwitchUrl(
    parsedUrl: URL
  ): SocialStreamValidationResult {
    const pathParts = parsedUrl.pathname.split("/").filter(Boolean);

    if (pathParts.length === 0) {
      return {
        isValid: false,
        error: "Invalid Twitch URL - missing channel name",
      };
    }

    const channelName = pathParts[0];
    if (!channelName) {
      return {
        isValid: false,
        error: "Invalid Twitch URL - empty channel name",
      };
    }

    // Use a safe hostname for Twitch embeds
    const hostname =
      typeof window !== "undefined"
        ? window.location.hostname
        : "untelevised.live";
    const embedUrl = `https://player.twitch.tv/?channel=${channelName}&parent=${hostname}`;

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
    const isLiveUrl = parsedUrl.pathname.includes("/live/");
    const userMatch = parsedUrl.pathname.match(/@([^\/]+)/);
    const videoMatch = parsedUrl.pathname.match(/\/video\/(\d+)/);

    if (!userMatch && !videoMatch) {
      return {
        isValid: false,
        error: "Invalid TikTok URL - could not extract user or video ID",
      };
    }

    let embedUrl = "";
    let channelName = "";

    if (videoMatch) {
      const videoId = videoMatch[1];
      embedUrl = `https://www.tiktok.com/embed/v2/${videoId}`;
    } else {
      // For live streams or user profiles
      embedUrl = parsedUrl.toString();
    }

    if (userMatch?.[1]) {
      channelName = userMatch[1];
    }

    const metadata: SocialStreamMetadata = {
      platform: "tiktok",
      originalUrl: parsedUrl.toString(),
      embedUrl,
      channelName,
      isLive: isLiveUrl,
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

    const embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(parsedUrl.toString())}&width=560&show_text=false`;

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
