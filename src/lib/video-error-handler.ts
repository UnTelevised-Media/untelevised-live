import { Stream, StreamType } from "@/types";

export interface VideoError {
  type: VideoErrorType;
  code?: string | number;
  message: string;
  details?: string;
  canRetry: boolean;
  suggestedAction?: string;
  fallbackUrl?: string;
  timestamp: Date;
}

export type VideoErrorType =
  | "network"
  | "cors"
  | "authentication"
  | "format"
  | "platform_restriction"
  | "timeout"
  | "server_error"
  | "unknown";

export class VideoErrorHandler {
  private static instance: VideoErrorHandler;
  private errorHistory: Map<string, VideoError[]> = new Map();

  static getInstance(): VideoErrorHandler {
    if (!VideoErrorHandler.instance) {
      VideoErrorHandler.instance = new VideoErrorHandler();
    }
    return VideoErrorHandler.instance;
  }

  /**
   * Process and categorize video errors
   */
  processError(
    streamId: string,
    error: unknown,
    context: {
      streamType: StreamType;
      url: string;
      playerType: "hls" | "dash" | "embed" | "file";
    }
  ): VideoError {
    const videoError = this.categorizeError(error, context);

    // Store error in history
    if (!this.errorHistory.has(streamId)) {
      this.errorHistory.set(streamId, []);
    }
    this.errorHistory.get(streamId)?.push(videoError);

    return videoError;
  }

  /**
   * Get error history for a stream
   */
  getErrorHistory(streamId: string): VideoError[] {
    return this.errorHistory.get(streamId) ?? [];
  }

  /**
   * Clear error history for a stream
   */
  clearErrorHistory(streamId: string): void {
    this.errorHistory.delete(streamId);
  }

  /**
   * Check if error is recoverable based on history
   */
  isRecoverable(streamId: string, errorType: VideoErrorType): boolean {
    const history = this.getErrorHistory(streamId);
    const recentErrors = history.filter(
      (e) => Date.now() - e.timestamp.getTime() < 300000 // 5 minutes
    );

    // Don't retry if we've had too many recent errors of the same type
    const sameTypeErrors = recentErrors.filter((e) => e.type === errorType);
    return sameTypeErrors.length < 3;
  }

  /**
   * Get suggested fallback for a stream
   */
  getSuggestedFallback(
    stream: Stream,
    error: VideoError
  ): {
    action: string;
    url?: string;
    streamType?: StreamType;
  } | null {
    switch (error.type) {
      case "platform_restriction":
        return {
          action: "open_external",
          url: stream.url,
        };

      case "cors":
        if (stream.type === "file-url") {
          return {
            action: "open_external",
            url: stream.url,
          };
        }
        break;

      case "format":
        // Try different player for same stream
        if (stream.type === "hls" && stream.url.includes(".m3u8")) {
          return {
            action: "try_native",
            streamType: "file-url",
          };
        }
        break;

      case "authentication":
        return {
          action: "open_external",
          url: stream.url,
        };
    }

    return null;
  }

  private categorizeError(
    error: unknown,
    context: {
      streamType: StreamType;
      url: string;
      playerType: "hls" | "dash" | "embed" | "file";
    }
  ): VideoError {
    const timestamp = new Date();

    // Handle HLS.js errors
    if (typeof error === "object" && error !== null && "type" in error) {
      const hlsError = error as {
        type?: string;
        response?: { code?: number };
        details?: string;
        error?: { message?: string };
      };

      if (hlsError.response?.code === 403) {
        return {
          type: "authentication",
          code: 403,
          message: "Stream access forbidden",
          details:
            "This stream requires authentication or has geographic restrictions",
          canRetry: true,
          suggestedAction: "Try opening the stream directly in the platform",
          fallbackUrl: context.url,
          timestamp,
        };
      }

      if (hlsError.response?.code === 404) {
        return {
          type: "network",
          code: 404,
          message: "Stream not found",
          details: "The stream may have ended or the URL is incorrect",
          canRetry: false,
          timestamp,
        };
      }

      if (hlsError.details?.includes("CORS")) {
        return {
          type: "cors",
          message: "Cross-origin request blocked",
          details: "The stream server doesn't allow cross-origin requests",
          canRetry: false,
          suggestedAction: "Open stream in new tab",
          fallbackUrl: context.url,
          timestamp,
        };
      }
    }

    // Handle iframe/embed errors
    if (context.playerType === "embed") {
      return {
        type: "platform_restriction",
        message: "Embedding blocked by platform",
        details: `${context.streamType} prevents embedding on external sites`,
        canRetry: false,
        suggestedAction: "Open in platform",
        fallbackUrl: context.url,
        timestamp,
      };
    }

    // Handle file URL errors
    if (context.playerType === "file") {
      if (error instanceof Error && error.message.includes("CORS")) {
        return {
          type: "cors",
          message: "File access blocked",
          details: "CORS restrictions prevent direct file access",
          canRetry: false,
          suggestedAction: "Open file directly",
          fallbackUrl: context.url,
          timestamp,
        };
      }
    }

    // Generic error handling
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (errorMessage.includes("timeout")) {
      return {
        type: "timeout",
        message: "Connection timeout",
        details: "The stream took too long to load",
        canRetry: true,
        timestamp,
      };
    }

    if (errorMessage.includes("network") || errorMessage.includes("fetch")) {
      return {
        type: "network",
        message: "Network error",
        details: "Failed to connect to the stream",
        canRetry: true,
        timestamp,
      };
    }

    return {
      type: "unknown",
      message: "Unknown error",
      details: errorMessage,
      canRetry: true,
      timestamp,
    };
  }

  /**
   * Generate user-friendly error message with suggestions
   */
  generateUserMessage(
    error: VideoError,
    stream: Stream
  ): {
    title: string;
    message: string;
    suggestions: string[];
    actions: Array<{
      label: string;
      action: "retry" | "external" | "reload";
      url?: string;
    }>;
  } {
    const suggestions: string[] = [];
    const actions: Array<{
      label: string;
      action: "retry" | "external" | "reload";
      url?: string;
    }> = [];

    switch (error.type) {
      case "platform_restriction":
        suggestions.push("This platform blocks embedding for security reasons");
        suggestions.push(
          "The content is still available on the original platform"
        );
        actions.push({
          label: `Open in ${stream.type}`,
          action: "external",
          url: stream.url,
        });
        break;

      case "cors":
        suggestions.push("Cross-origin restrictions prevent direct access");
        suggestions.push("Try opening the content in a new tab");
        actions.push({
          label: "Open Direct Link",
          action: "external",
          url: stream.url,
        });
        break;

      case "authentication":
        suggestions.push("This stream requires authentication");
        suggestions.push("You may need to log in to the platform first");
        actions.push({
          label: `Login to ${stream.type}`,
          action: "external",
          url: stream.url,
        });
        break;

      case "network":
        suggestions.push("Check your internet connection");
        suggestions.push("The streaming server may be temporarily unavailable");
        if (error.canRetry) {
          actions.push({
            label: "Retry",
            action: "retry",
          });
        }
        break;

      case "timeout":
        suggestions.push("The connection is taking too long");
        suggestions.push("Try refreshing or check your internet speed");
        actions.push({
          label: "Retry",
          action: "retry",
        });
        break;

      default:
        suggestions.push("An unexpected error occurred");
        suggestions.push("Try refreshing the page or contact support");
        actions.push({
          label: "Reload Page",
          action: "reload",
        });
    }

    return {
      title: error.message,
      message: error.details ?? "",
      suggestions,
      actions,
    };
  }
}

export const videoErrorHandler = VideoErrorHandler.getInstance();
