import {
  SocialStreamMetadata,
  SocialStreamValidationResult,
} from "./social-stream-service";
import { extractVideoId } from "@/lib/utils";
import type {
  YouTube,
  YouTubeEmbedOptions,
} from "@/lib/types/social-stream-types";

/**
 * YouTube service for API integration and stream validation
 */
export class YouTubeService {
  private static readonly API_KEY = process.env.YOUTUBE_API_KEY;
  private static readonly API_BASE_URL =
    "https://www.googleapis.com/youtube/v3";

  /**
   * Validate and enrich YouTube URL with API data
   */
  static async validateAndEnrichYouTubeUrl(
    parsedUrl: URL
  ): Promise<SocialStreamValidationResult> {
    const videoId = extractVideoId(parsedUrl.toString());
    if (!videoId) {
      return {
        isValid: false,
        error: "Could not extract video ID from YouTube URL",
      };
    }

    // Check if it's a live stream using YouTube API
    const liveStatus = await this.checkLiveStatus(videoId);

    // Generate embed URL with proper parameters
    const embedUrl = this.generateEmbedUrl(videoId, {
      autoplay: true,
      muted: false,
      controls: false,
      rel: false,
      modestbranding: true,
      iv_load_policy: 3,
    });

    const metadata: SocialStreamMetadata = {
      platform: "youtube",
      originalUrl: parsedUrl.toString(),
      embedUrl,
      channelId: liveStatus.channelId ?? videoId,
      channelName: liveStatus.channelName,
      isLive: liveStatus.isLive,
      title: liveStatus.title,
      description: liveStatus.description,
      thumbnailUrl: liveStatus.thumbnailUrl,
      viewerCount: liveStatus.viewerCount,
      extractedAt: new Date(),
    };

    return {
      isValid: true,
      platform: "youtube",
      metadata,
    };
  }

  /**
   * Check live status and get metadata using YouTube Data API v3
   */
  private static async checkLiveStatus(videoId: string): Promise<{
    isLive: boolean;
    title?: string;
    channelName?: string;
    channelId?: string;
    description?: string;
    thumbnailUrl?: string;
    viewerCount?: number;
  }> {
    if (!this.API_KEY) {
      console.warn("YouTube API key not configured, using fallback");
      return {
        isLive: false,
        title: undefined,
        channelName: undefined,
        channelId: undefined,
        description: undefined,
        thumbnailUrl: undefined,
        viewerCount: undefined,
      };
    }

    try {
      const response = await fetch(
        `${this.API_BASE_URL}/videos?id=${videoId}&part=snippet,liveStreamingDetails,statistics&key=${this.API_KEY}`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `YouTube API error: ${response.status} ${response.statusText}`
        );
      }

      const data: YouTube.VideoResponse = await response.json();

      if (data.items?.[0]) {
        const video = data.items[0];
        const snippet = video.snippet;
        const liveDetails = video.liveStreamingDetails;

        return {
          isLive: snippet.liveBroadcastContent === "live",
          title: snippet.title,
          channelName: snippet.channelTitle,
          channelId: snippet.channelId,
          description: snippet.description,
          thumbnailUrl:
            snippet.thumbnails.high?.url ??
            snippet.thumbnails.medium?.url ??
            snippet.thumbnails.default?.url,
          viewerCount: liveDetails?.concurrentViewers
            ? parseInt(liveDetails.concurrentViewers)
            : undefined,
        };
      }
    } catch (error) {
      console.warn("YouTube API check failed:", error);
    }

    return {
      isLive: false,
      title: undefined,
      channelName: undefined,
      channelId: undefined,
      description: undefined,
      thumbnailUrl: undefined,
      viewerCount: undefined,
    };
  }

  /**
   * Generate YouTube embed URL with parameters
   */
  private static generateEmbedUrl(
    videoId: string,
    options: YouTubeEmbedOptions = {}
  ): string {
    const embedUrl = new URL(`https://www.youtube.com/embed/${videoId}`);

    if (options.autoplay) {
      embedUrl.searchParams.set("autoplay", "1");
    }
    if (options.muted) {
      embedUrl.searchParams.set("mute", "1");
    }
    if (options.controls) {
      embedUrl.searchParams.set("controls", "1");
    }
    if (options.rel === false) {
      embedUrl.searchParams.set("rel", "0");
    }
    if (options.modestbranding) {
      embedUrl.searchParams.set("modestbranding", "1");
    }
    if (options.iv_load_policy !== undefined) {
      embedUrl.searchParams.set(
        "iv_load_policy",
        options.iv_load_policy.toString()
      );
    }

    // enablejsapi=1 required for postMessage volume/mute control
    embedUrl.searchParams.set("enablejsapi", "1");

    if (typeof window !== "undefined") {
      embedUrl.searchParams.set("origin", window.location.origin);
    }

    return embedUrl.toString();
  }

  /**
   * Get channel information by channel ID
   */
  static async getChannelInfo(channelId: string): Promise<{
    title?: string;
    description?: string;
    thumbnailUrl?: string;
  }> {
    if (!this.API_KEY) {
      return {};
    }

    try {
      const response = await fetch(
        `${this.API_BASE_URL}/channels?id=${channelId}&part=snippet&key=${this.API_KEY}`
      );

      if (!response.ok) {
        throw new Error(`YouTube API error: ${response.status}`);
      }

      const data: YouTube.ChannelResponse = await response.json();

      if (data.items?.[0]) {
        const channel = data.items[0];
        return {
          title: channel.snippet.title,
          description: channel.snippet.description,
          thumbnailUrl:
            channel.snippet.thumbnails.high?.url ??
            channel.snippet.thumbnails.medium?.url,
        };
      }
    } catch (error) {
      console.warn("YouTube channel info fetch failed:", error);
    }

    return {};
  }

  /**
   * Check if YouTube API is available
   */
  static isApiAvailable(): boolean {
    return !!this.API_KEY;
  }
}
