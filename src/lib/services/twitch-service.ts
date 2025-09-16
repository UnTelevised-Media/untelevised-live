import {
  SocialStreamMetadata,
  SocialStreamValidationResult,
} from "./social-stream-service";
import { extractChannelName } from "@/lib/utils";
import type {
  Twitch,
  TwitchEmbedOptions,
} from "@/lib/types/social-stream-types";

/**
 * Twitch service for API integration and stream validation
 */
export class TwitchService {
  private static readonly CLIENT_ID = process.env.TWITCH_CLIENT_ID;
  private static readonly CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
  private static readonly API_BASE_URL = "https://api.twitch.tv/helix";
  private static readonly TOKEN_URL = "https://id.twitch.tv/oauth2/token";

  // In-memory token cache (in production, use Redis or similar)
  private static tokenCache: {
    token: string;
    expiresAt: number;
  } | null = null;

  /**
   * Validate and enrich Twitch URL with API data
   */
  static async validateAndEnrichTwitchUrl(
    parsedUrl: URL
  ): Promise<SocialStreamValidationResult> {
    const channelName = extractChannelName(parsedUrl.toString());
    if (!channelName) {
      return {
        isValid: false,
        error: "Invalid Twitch URL - missing channel name",
      };
    }

    const streamInfo = await this.getStreamInfo(channelName);

    // Use parent domain for embed - required by Twitch
    const hostname =
      typeof window !== "undefined"
        ? window.location.hostname
        : "untelevised.live";

    const embedUrl = this.generateEmbedUrl(channelName, {
      parent: hostname,
      autoplay: true,
      muted: true,
      controls: true,
    });

    const metadata: SocialStreamMetadata = {
      platform: "twitch",
      originalUrl: parsedUrl.toString(),
      embedUrl,
      channelName,
      isLive: streamInfo.isLive,
      title: streamInfo.title,
      description: streamInfo.description,
      thumbnailUrl: streamInfo.thumbnailUrl,
      viewerCount: streamInfo.viewerCount,
      extractedAt: new Date(),
    };

    return {
      isValid: true,
      platform: "twitch",
      metadata,
    };
  }

  /**
   * Get stream information using Twitch Helix API
   */
  private static async getStreamInfo(channelName: string): Promise<{
    isLive: boolean;
    title?: string;
    description?: string;
    thumbnailUrl?: string;
    viewerCount?: number;
  }> {
    if (!this.CLIENT_ID || !this.CLIENT_SECRET) {
      console.warn("Twitch API credentials not configured, using fallback");
      return {
        isLive: true, // Assume live for Twitch URLs when API unavailable
        title: undefined,
        description: undefined,
        thumbnailUrl: undefined,
        viewerCount: undefined,
      };
    }

    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error("Failed to get Twitch access token");
      }

      // Check stream status
      const streamResponse = await fetch(
        `${this.API_BASE_URL}/streams?user_login=${channelName}`,
        {
          headers: {
            "Client-ID": this.CLIENT_ID,
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/json",
          },
        }
      );

      if (!streamResponse.ok) {
        throw new Error(
          `Twitch API error: ${streamResponse.status} ${streamResponse.statusText}`
        );
      }

      const streamData: Twitch.StreamResponse = await streamResponse.json();

      if (streamData.data?.[0]) {
        const stream = streamData.data[0];
        return {
          isLive: stream.type === "live",
          title: stream.title,
          thumbnailUrl: stream.thumbnail_url
            .replace("{width}", "1920")
            .replace("{height}", "1080"),
          viewerCount: stream.viewer_count,
        };
      } else {
        // Stream is offline, get user info for description
        const userInfo = await this.getUserInfo(channelName, accessToken);
        return {
          isLive: false,
          title: undefined,
          description: userInfo.description,
          thumbnailUrl: userInfo.profileImageUrl,
          viewerCount: undefined,
        };
      }
    } catch (error) {
      console.warn("Twitch API check failed:", error);
    }

    return {
      isLive: false,
      title: undefined,
      description: undefined,
      thumbnailUrl: undefined,
      viewerCount: undefined,
    };
  }

  /**
   * Get OAuth access token using client credentials flow
   */
  private static async getAccessToken(): Promise<string | null> {
    // Check if we have a valid cached token
    if (this.tokenCache && this.tokenCache.expiresAt > Date.now()) {
      return this.tokenCache.token;
    }

    try {
      const response = await fetch(this.TOKEN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: this.CLIENT_ID!,
          client_secret: this.CLIENT_SECRET!,
          grant_type: "client_credentials",
        }),
      });

      if (!response.ok) {
        throw new Error(`Token request failed: ${response.status}`);
      }

      const data: Twitch.TokenResponse = await response.json();

      // Cache the token with expiration
      this.tokenCache = {
        token: data.access_token,
        expiresAt: Date.now() + data.expires_in * 1000 - 60000, // Subtract 1 minute for safety
      };

      return data.access_token;
    } catch (error) {
      console.error("Failed to get Twitch access token:", error);
      return null;
    }
  }

  /**
   * Get user information
   */
  private static async getUserInfo(
    channelName: string,
    accessToken: string
  ): Promise<{
    description?: string;
    profileImageUrl?: string;
  }> {
    try {
      const response = await fetch(
        `${this.API_BASE_URL}/users?login=${channelName}`,
        {
          headers: {
            "Client-ID": this.CLIENT_ID!,
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`User info request failed: ${response.status}`);
      }

      const data: Twitch.UserResponse = await response.json();

      if (data.data?.[0]) {
        const user = data.data[0];
        return {
          description: user.description,
          profileImageUrl: user.profile_image_url,
        };
      }
    } catch (error) {
      console.warn("Failed to get Twitch user info:", error);
    }

    return {};
  }

  /**
   * Generate Twitch embed URL with parameters
   */
  private static generateEmbedUrl(
    channelName: string,
    options: TwitchEmbedOptions = {}
  ): string {
    const embedUrl = new URL(`https://player.twitch.tv/`);

    embedUrl.searchParams.set("channel", channelName);

    if (options.parent) {
      embedUrl.searchParams.set("parent", options.parent);
    }
    if (options.autoplay) {
      embedUrl.searchParams.set("autoplay", "true");
    }
    if (options.muted) {
      embedUrl.searchParams.set("muted", "true");
    }
    if (options.controls !== false) {
      embedUrl.searchParams.set("controls", "true");
    }
    if (options.chat === false) {
      embedUrl.searchParams.set("chat", "false");
    }

    return embedUrl.toString();
  }

  /**
   * Check if Twitch API is available
   */
  static isApiAvailable(): boolean {
    return !!(this.CLIENT_ID && this.CLIENT_SECRET);
  }

  /**
   * Clear token cache (useful for testing or error recovery)
   */
  static clearTokenCache(): void {
    this.tokenCache = null;
  }
}
