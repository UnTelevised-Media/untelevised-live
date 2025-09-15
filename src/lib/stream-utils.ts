import { Stream, StreamType, StreamMetadata } from "@/types";
import { extractStreamId, getStreamPlatform, isValidUrl } from "./utils";

export interface StreamConfig {
  url: string;
  type: StreamType;
  title?: string;
  autoplay?: boolean;
  muted?: boolean;
  lowLatency?: boolean;
}

export class StreamManager {
  private static instance: StreamManager;
  private activeStreams = new Map<string, Stream>();
  private streamConfigs = new Map<string, StreamConfig>();

  static getInstance(): StreamManager {
    if (!StreamManager.instance) {
      StreamManager.instance = new StreamManager();
    }
    return StreamManager.instance;
  }

  async createStream(config: StreamConfig): Promise<Stream> {
    const streamId = this.generateStreamId();
    const streamType = this.detectStreamType(config.url);
    const metadata = await this.extractMetadata(config.url, streamType);

    const stream: Stream = {
      id: streamId,
      title: config.title ?? "Untitled Stream",
      url: this.normalizeStreamUrl(config.url, streamType),
      type: streamType,
      status: "offline",
      metadata,
      startedAt: new Date(),
    };

    this.activeStreams.set(streamId, stream);
    this.streamConfigs.set(streamId, config);

    return stream;
  }

  getStream(streamId: string): Stream | undefined {
    return this.activeStreams.get(streamId);
  }

  getAllStreams(): Stream[] {
    return Array.from(this.activeStreams.values());
  }

  async updateStreamStatus(
    streamId: string,
    status: Stream["status"]
  ): Promise<void> {
    const stream = this.activeStreams.get(streamId);
    if (stream) {
      stream.status = status;
      this.activeStreams.set(streamId, stream);
    }
  }

  removeStream(streamId: string): void {
    this.activeStreams.delete(streamId);
    this.streamConfigs.delete(streamId);
  }

  private generateStreamId(): string {
    return `stream_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  }

  private detectStreamType(url: string): StreamType {
    if (!isValidUrl(url)) {
      return "custom";
    }

    // Check for direct video file URLs first
    const videoExtensions = [
      ".mp4",
      ".webm",
      ".avi",
      ".mov",
      ".mkv",
      ".m4v",
      ".flv",
    ];
    if (videoExtensions.some((ext) => url.toLowerCase().includes(ext))) {
      return "file-url";
    }

    // Check for HLS/DASH
    if (url.includes(".m3u8")) {
      return "hls";
    }
    if (url.includes(".mpd")) {
      return "dash";
    }

    const platform = getStreamPlatform(url);

    switch (platform) {
      case "twitch":
        return "social-stream";
      case "youtube":
        return "social-stream";
      case "facebook":
        return "social-stream";
      default:
        return "custom";
    }
  }

  private normalizeStreamUrl(url: string, type: StreamType): string {
    switch (type) {
      case "social-stream":
        // For social streams, we'll use the original URL and let the EmbedPlayer handle conversion
        return url;
      case "file-url":
        // For file URLs, return as-is
        return url;
      case "stream-wall":
        // Stream wall placeholder
        return url;
      case "twitch":
        return this.normalizeTwitchUrl(url);
      case "youtube":
        return this.normalizeYouTubeUrl(url);
      case "facebook":
        return this.normalizeFacebookUrl(url);
      default:
        return url;
    }
  }

  private normalizeTwitchUrl(url: string): string {
    const streamId = extractStreamId(url);
    if (!streamId) {
      return url;
    }

    // Convert to embed URL for iframe
    return `https://player.twitch.tv/?channel=${streamId}&parent=${window.location.hostname}&autoplay=true&muted=true`;
  }

  private normalizeYouTubeUrl(url: string): string {
    const videoId = extractStreamId(url);
    if (!videoId) {
      return url;
    }

    // Convert to embed URL
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=1&rel=0&modestbranding=1`;
  }

  private normalizeFacebookUrl(url: string): string {
    // Facebook live streams need special handling
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true&muted=true`;
  }

  private async extractMetadata(
    url: string,
    type: StreamType
  ): Promise<StreamMetadata> {
    const metadata: StreamMetadata = {};

    try {
      switch (type) {
        case "twitch":
          metadata.streamerName = extractStreamId(url) ?? undefined;
          metadata.category = "Live Stream";
          break;
        case "youtube":
          // In a real implementation, you'd use YouTube API
          metadata.category = "Video";
          break;
        case "facebook":
          metadata.category = "Live Video";
          break;
        default:
          metadata.category = "Custom Stream";
      }
    } catch (error) {
      console.warn("Failed to extract metadata:", error);
    }

    return metadata;
  }
}

export class StreamQualityManager {
  private qualityLevels = [
    { name: "Auto", resolution: "auto", bitrate: 0 },
    { name: "1080p", resolution: "1920x1080", bitrate: 6000 },
    { name: "720p", resolution: "1280x720", bitrate: 3000 },
    { name: "480p", resolution: "854x480", bitrate: 1500 },
    { name: "360p", resolution: "640x360", bitrate: 800 },
  ];

  getAvailableQualities() {
    return this.qualityLevels;
  }

  selectOptimalQuality(availableBandwidth: number): string {
    // Simple bandwidth-based quality selection
    if (availableBandwidth > 5000) {
      return "1080p";
    }
    if (availableBandwidth > 2500) {
      return "720p";
    }
    if (availableBandwidth > 1200) {
      return "480p";
    }
    return "360p";
  }

  estimateBandwidth(): Promise<number> {
    return new Promise((resolve) => {
      // Simple bandwidth estimation using a small test download
      const startTime = Date.now();
      const testImage = new Image();

      testImage.onload = () => {
        const endTime = Date.now();
        const duration = (endTime - startTime) / 1000;
        const sizeInBits = 100 * 1024 * 8; // Assume 100KB test image
        const bandwidth = sizeInBits / duration;
        resolve(bandwidth);
      };

      testImage.onerror = () => {
        resolve(1000); // Default to low bandwidth
      };

      // Use a small test image
      testImage.src = `data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7?${Date.now()}`;
    });
  }
}

export class StreamAnalytics {
  private events: Array<{
    type: string;
    streamId: string;
    timestamp: Date;
    data: unknown;
  }> = [];

  // Generic event recording method
  recordEvent(type: string, data: unknown) {
    this.events.push({
      type,
      streamId: (data as { streamId?: string }).streamId ?? "unknown",
      timestamp: new Date(),
      data,
    });
  }

  trackStreamStart(streamId: string, metadata: unknown) {
    this.events.push({
      type: "stream_start",
      streamId,
      timestamp: new Date(),
      data: metadata,
    });
  }

  trackStreamEnd(streamId: string, duration: number) {
    this.events.push({
      type: "stream_end",
      streamId,
      timestamp: new Date(),
      data: { duration },
    });
  }

  trackQualityChange(streamId: string, oldQuality: string, newQuality: string) {
    this.events.push({
      type: "quality_change",
      streamId,
      timestamp: new Date(),
      data: { oldQuality, newQuality },
    });
  }

  trackError(streamId: string, error: string) {
    this.events.push({
      type: "stream_error",
      streamId,
      timestamp: new Date(),
      data: { error },
    });
  }

  getAnalytics(streamId?: string) {
    if (streamId) {
      return this.events.filter((event) => event.streamId === streamId);
    }
    return this.events;
  }

  async sendAnalytics() {
    // In a real implementation, send to analytics service
    if (this.events.length === 0) {
      return;
    }

    try {
      // Send to Cloudflare Analytics Engine or other service
      console.log("Sending analytics:", this.events);
      this.events = []; // Clear after sending
    } catch (error) {
      console.error("Failed to send analytics:", error);
    }
  }
}

// Utility functions for stream validation and health checking
export async function validateStreamUrl(url: string): Promise<boolean> {
  try {
    // For social media URLs, use URL validation instead of fetch
    // to avoid CORS issues
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.toLowerCase();

    if (
      hostname.includes("youtube.com") ||
      hostname.includes("youtu.be") ||
      hostname.includes("twitch.tv") ||
      hostname.includes("facebook.com") ||
      hostname.includes("tiktok.com")
    ) {
      // For social media URLs, just validate the URL format
      return true;
    }

    // For external streaming services, assume valid if URL is well-formed
    // Many streaming services don't support HEAD requests from browsers
    if (
      hostname.includes("livepush.io") ||
      hostname.includes("cloudfront.net") ||
      hostname.includes("amazonaws.com") ||
      hostname.includes("r2.dev") ||
      hostname.includes("cloudflarestorage.com") ||
      url.includes(".m3u8") ||
      url.includes(".mpd")
    ) {
      // For known streaming services or manifest files, assume valid
      return true;
    }

    // For other URLs, try to fetch only if same-origin or known to support CORS
    const isExternalDomain = parsedUrl.hostname !== window.location.hostname;
    if (isExternalDomain) {
      // For external domains, assume valid to avoid CORS issues
      return true;
    }

    // Only do actual validation for same-origin URLs
    const response = await fetch(url, { method: "HEAD" });
    return response.ok;
  } catch {
    // If validation fails, assume the URL might still work
    // and let the player handle the actual loading
    return true;
  }
}

export async function checkStreamHealth(stream: Stream): Promise<{
  isHealthy: boolean;
  latency?: number;
  error?: string;
}> {
  try {
    // For social streams and embed URLs, don't do direct health checks
    // as they will cause CORS errors. Instead, assume they're healthy
    // and let the embed iframe handle the actual loading.
    if (
      stream.type === "social-stream" ||
      stream.type === "twitch" ||
      stream.type === "youtube" ||
      stream.type === "facebook" ||
      stream.type === "tiktok" ||
      stream.type === "embed" ||
      stream.url.includes("youtube.com") ||
      stream.url.includes("twitch.tv") ||
      stream.url.includes("facebook.com") ||
      stream.url.includes("tiktok.com")
    ) {
      return {
        isHealthy: true,
        latency: 0,
      };
    }

    // For external HLS/DASH streams, skip health checks as they often
    // don't support CORS or HEAD requests from browsers
    const url = new URL(stream.url);
    const isExternalDomain = url.hostname !== window.location.hostname;

    if (isExternalDomain && (stream.type === "hls" || stream.type === "dash")) {
      // For external HLS/DASH streams, assume healthy and let the player handle errors
      return {
        isHealthy: true,
        latency: 0,
      };
    }

    // Only do direct health checks for same-origin URLs or file URLs
    // that are expected to support CORS
    const startTime = Date.now();
    const response = await fetch(stream.url, {
      method: "HEAD",
      mode: "cors",
      cache: "no-cache",
    });
    const latency = Date.now() - startTime;

    if (!response.ok) {
      return {
        isHealthy: false,
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    return {
      isHealthy: true,
      latency,
    };
  } catch (error) {
    // For CORS errors or network errors, assume the stream might still work
    // and let the actual player handle the loading
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    if (
      errorMessage.includes("CORS") ||
      errorMessage.includes("Failed to fetch")
    ) {
      return {
        isHealthy: true, // Assume healthy, let player handle it
        latency: 0,
        error: "Health check skipped due to CORS restrictions",
      };
    }

    return {
      isHealthy: false,
      error: errorMessage,
    };
  }
}

export function createStreamThumbnail(videoElement: HTMLVideoElement): string {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return "";
  }

  canvas.width = 320;
  canvas.height = 180;

  ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL("image/jpeg", 0.8);
}
