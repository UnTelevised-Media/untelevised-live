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

    const platform = getStreamPlatform(url);

    switch (platform) {
      case "twitch":
        return "twitch";
      case "youtube":
        return "youtube";
      case "facebook":
        return "facebook";
      default:
        // Check file extension for HLS/DASH
        if (url.includes(".m3u8")) {
          return "hls";
        }
        if (url.includes(".mpd")) {
          return "dash";
        }
        return "custom";
    }
  }

  private normalizeStreamUrl(url: string, type: StreamType): string {
    switch (type) {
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
    const response = await fetch(url, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
}

export async function checkStreamHealth(stream: Stream): Promise<{
  isHealthy: boolean;
  latency?: number;
  error?: string;
}> {
  try {
    const startTime = Date.now();
    const response = await fetch(stream.url, { method: "HEAD" });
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
    return {
      isHealthy: false,
      error: error instanceof Error ? error.message : "Unknown error",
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
