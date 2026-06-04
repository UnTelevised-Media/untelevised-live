"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Stream } from "@/types";
import { cn } from "@/lib/utils";
import { Play, AlertCircle, ExternalLink, RefreshCw } from "lucide-react";
import { SocialStreamService } from "@/lib/services/social-stream-service";

interface EmbedPlayerProps {
  stream: Stream;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  volume?: number; // 0–1
  onLoad?: () => void;
  onError?: (error: string) => void;
}

interface EmbedError {
  type:
    | "iframe_blocked"
    | "load_failed"
    | "network_error"
    | "unsupported"
    | "validation_failed";
  message: string;
  canRetry: boolean;
  externalUrl?: string;
}

export const EmbedPlayer = ({
  stream,
  className,
  autoplay = true,
  muted = false,
  volume = 1,
  onLoad,
  onError,
}: EmbedPlayerProps) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<EmbedError | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [, setEmbedBlocked] = useState(false);
  const [embedUrl, setEmbedUrl] = useState<string>(stream.url);
  const [isValidating, setIsValidating] = useState(false);

  // Reset state when stream URL changes
  useEffect(() => {
    setIsLoading(true);
    setError(null);
    setIsReady(false);
    setRetryCount(0);
    setEmbedBlocked(false);
    setEmbedUrl(stream.url);
    setIsValidating(false);
  }, [stream.url]);

  // Validate and enhance social stream URLs
  useEffect(() => {
    const validateAndSetEmbed = async () => {
      if (stream.type === "social-stream") {
        setIsValidating(true);
        try {
          const validation = await SocialStreamService.validateSocialStreamUrl(
            stream.url
          );
          if (validation.isValid && validation.metadata) {
            setEmbedUrl(validation.metadata.embedUrl);
          } else {
            const embedError: EmbedError = {
              type: "validation_failed",
              message:
                validation.error ?? "Failed to validate social stream URL",
              canRetry: true,
              externalUrl: stream.url,
            };
            setError(embedError);
            setIsLoading(false);
            onError?.(embedError.message);
          }
        } catch (error) {
          const embedError: EmbedError = {
            type: "validation_failed",
            message: `Social stream validation failed: ${error instanceof Error ? error.message : String(error)}`,
            canRetry: true,
            externalUrl: stream.url,
          };
          setError(embedError);
          setIsLoading(false);
          onError?.(embedError.message);
        } finally {
          setIsValidating(false);
        }
      }
    };

    validateAndSetEmbed();
  }, [stream.url, stream.type, onError]);

  // Detect iframe blocking and handle errors
  useEffect(() => {
    if (!iframeRef.current) {
      return;
    }

    // Set a timeout to detect if iframe fails to load
    const timeoutId = setTimeout(() => {
      if (isLoading && !isReady) {
        // Likely blocked by X-Frame-Options
        setEmbedBlocked(true);
        const embedError: EmbedError = {
          type: "iframe_blocked",
          message: `${stream.type} embedding blocked by platform`,
          canRetry: false,
          externalUrl: stream.url,
        };
        setError(embedError);
        setIsLoading(false);
        onError?.(embedError.message);
      }
    }, 10000); // 10 second timeout

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isLoading, isReady, stream.type, stream.url, onError]);

  // Track the last values we actually sent so we only postMessage on user-driven changes,
  // not on the initial ready fire (embeds start with audio on at the URL level).
  const sentMuted = useRef(muted);
  const sentVolume = useRef(volume);

  useEffect(() => {
    if (!isReady || !iframeRef.current) {
      return;
    }
    if (sentMuted.current === muted && sentVolume.current === volume) {
      return;
    }
    sentMuted.current = muted;
    sentVolume.current = volume;
    const win = iframeRef.current.contentWindow;
    if (!win) {
      return;
    }
    const origin = "https://www.youtube.com";
    if (muted) {
      win.postMessage(JSON.stringify({ event: "command", func: "mute", args: [] }), origin);
    } else {
      win.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), origin);
      win.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [Math.round(volume * 100)] }), origin);
    }
  }, [muted, volume, isReady]);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setIsReady(true);
    setEmbedBlocked(false);
    onLoad?.();
  }, [onLoad]);

  const handleIframeError = useCallback(() => {
    const embedError: EmbedError = {
      type: "load_failed",
      message: `Failed to load ${stream.type} stream`,
      canRetry: true,
      externalUrl: stream.url,
    };
    setError(embedError);
    setIsLoading(false);
    onError?.(embedError.message);
  }, [stream.type, stream.url, onError]);

  const handleRetry = useCallback(() => {
    if (retryCount >= 3) {
      const embedError: EmbedError = {
        type: "load_failed",
        message: "Maximum retry attempts reached",
        canRetry: false,
        externalUrl: stream.url,
      };
      setError(embedError);
      return;
    }

    setRetryCount((prev) => prev + 1);
    setIsLoading(true);
    setError(null);
    setIsReady(false);
    setEmbedBlocked(false);

    // Force iframe reload
    if (iframeRef.current) {
      const currentSrc = iframeRef.current.src;
      iframeRef.current.src = "";
      setTimeout(() => {
        if (iframeRef.current) {
          iframeRef.current.src = currentSrc;
        }
      }, 100);
    }
  }, [retryCount, stream.url]);

  const getEmbedUrl = useCallback(() => {
    const originalUrl = stream.url;

    // Handle URL transformation for different platforms
    switch (stream.type) {
      case "youtube": {
        // Extract video ID from various YouTube URL formats
        let videoId = "";
        try {
          const url = new URL(originalUrl);

          if (url.hostname === "youtu.be") {
            videoId = url.pathname.slice(1);
          } else if (url.hostname.includes("youtube.com")) {
            videoId = url.searchParams.get("v") ?? "";
            // Handle live streams
            if (!videoId && url.pathname.includes("/live/")) {
              videoId = url.pathname.split("/live/")[1] ?? "";
            }
            // Handle channel URLs
            if (!videoId && url.pathname.includes("/channel/")) {
              // For channel URLs, we can't embed directly
              return null;
            }
          }

          if (videoId) {
            const embedUrl = new URL(
              `https://www.youtube.com/embed/${videoId}`
            );
            if (autoplay) {
              embedUrl.searchParams.set("autoplay", "1");
            }
            embedUrl.searchParams.set("controls", "0");
            embedUrl.searchParams.set("rel", "0");
            embedUrl.searchParams.set("modestbranding", "1");
            embedUrl.searchParams.set("iv_load_policy", "3");
            embedUrl.searchParams.set("enablejsapi", "1");
            embedUrl.searchParams.set("origin", window.location.origin);
            return embedUrl.toString();
          }
        } catch (error) {
          console.warn("Failed to parse YouTube URL:", error);
          return null;
        }
        break;
      }

      case "twitch": {
        // Extract channel name from Twitch URL
        try {
          const url = new URL(originalUrl);
          const pathParts = url.pathname.split("/").filter(Boolean);
          const channel = pathParts[0];

          if (channel && !pathParts.includes("videos")) {
            const embedUrl = new URL(`https://player.twitch.tv/`);
            embedUrl.searchParams.set("channel", channel);
            embedUrl.searchParams.set("parent", window.location.hostname);
            // Add additional parent domains for better compatibility
            embedUrl.searchParams.set("parent", "localhost");
            if (autoplay) {
              embedUrl.searchParams.set("autoplay", "true");
            }
            if (muted) {
              embedUrl.searchParams.set("muted", "true");
            }
            return embedUrl.toString();
          } else if (pathParts.includes("videos") && pathParts.length >= 2) {
            // Handle VOD URLs
            const videoId = pathParts[pathParts.indexOf("videos") + 1];
            if (videoId) {
              const embedUrl = new URL(`https://player.twitch.tv/`);
              embedUrl.searchParams.set("video", videoId);
              embedUrl.searchParams.set("parent", window.location.hostname);
              embedUrl.searchParams.set("parent", "localhost");
              if (autoplay) {
                embedUrl.searchParams.set("autoplay", "true");
              }
              if (muted) {
                embedUrl.searchParams.set("muted", "true");
              }
              return embedUrl.toString();
            }
          }
        } catch (error) {
          console.warn("Failed to parse Twitch URL:", error);
          return null;
        }
        break;
      }

      case "facebook": {
        // Facebook video embed - often blocked, provide fallback
        try {
          const embedUrl = new URL(
            "https://www.facebook.com/plugins/video.php"
          );
          embedUrl.searchParams.set("href", encodeURIComponent(originalUrl));
          embedUrl.searchParams.set("width", "560");
          embedUrl.searchParams.set("show_text", "false");
          embedUrl.searchParams.set("allowfullscreen", "true");
          if (autoplay) {
            embedUrl.searchParams.set("autoplay", "true");
          }
          return embedUrl.toString();
        } catch (error) {
          console.warn("Failed to create Facebook embed URL:", error);
          return null;
        }
      }

      case "tiktok": {
        // TikTok embed - extract video ID
        try {
          const tiktokMatch = originalUrl.match(/\/video\/(\d+)/);
          if (tiktokMatch) {
            const videoId = tiktokMatch[1];
            return `https://www.tiktok.com/embed/v2/${videoId}`;
          }
          // Handle different TikTok URL formats
          const url = new URL(originalUrl);
          const pathMatch = url.pathname.match(/@[\w.-]+\/video\/(\d+)/);
          if (pathMatch) {
            const videoId = pathMatch[1];
            return `https://www.tiktok.com/embed/v2/${videoId}`;
          }
        } catch (error) {
          console.warn("Failed to parse TikTok URL:", error);
          return null;
        }
        break;
      }

      case "rumble": {
        // Rumble URL format: rumble.com/vXXXX-title.html — ID is the vXXXX part before the first hyphen
        const rumbleMatch = originalUrl.match(/rumble\.com\/(v[a-zA-Z0-9]+)/);
        if (rumbleMatch) {
          return `https://rumble.com/embed/${rumbleMatch[1]}/`;
        }
        break;
      }

      case "instagram": {
        // Instagram embed - for posts and reels
        const instagramMatch = originalUrl.match(
          /instagram\.com\/(p|reel)\/([^\/\?]+)/
        );
        if (instagramMatch) {
          const postId = instagramMatch[2];
          return `https://www.instagram.com/p/${postId}/embed/`;
        }
        break;
      }

      case "twitter": {
        // Twitter/X embed - for videos in tweets
        const twitterMatch = originalUrl.match(
          /(?:twitter\.com|x\.com)\/\w+\/status\/(\d+)/
        );
        if (twitterMatch) {
          const tweetId = twitterMatch[1];
          return `https://platform.twitter.com/embed/Tweet.html?id=${tweetId}`;
        }
        break;
      }

      case "threads": {
        // Threads embed
        const threadsMatch = originalUrl.match(
          /threads\.net\/@[\w.]+\/post\/([^\/\?]+)/
        );
        if (threadsMatch) {
          const postId = threadsMatch[1];
          return `https://www.threads.net/embed/post/${postId}`;
        }
        break;
      }

      case "embed": {
        // Direct embed URL - just add parameters if possible
        try {
          const url = new URL(originalUrl);
          if (autoplay) {
            url.searchParams.set("autoplay", "1");
          }
          if (muted) {
            url.searchParams.set("muted", "1");
          }
          return url.toString();
        } catch {
          return originalUrl;
        }
      }

      default: {
        // For other platforms, try to use original URL
        return originalUrl;
      }
    }

    // Fallback: return original URL
    return originalUrl;
  }, [stream.url, stream.type, autoplay, muted]);

  const getAllowedFeatures = () => {
    const features = [
      "accelerometer",
      "autoplay",
      "clipboard-write",
      "encrypted-media",
      "gyroscope",
      "picture-in-picture",
      "web-share",
    ];

    // Platform-specific features
    switch (stream.type) {
      case "twitch":
        features.push("microphone", "camera");
        break;
      case "instagram":
      case "tiktok":
        features.push("fullscreen");
        break;
      case "twitter":
      case "threads":
        features.push("fullscreen", "clipboard-read");
        break;
    }

    return features.join("; ");
  };

  if (error) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-slate-900 rounded-lg",
          className
        )}
      >
        <div className="text-center text-red-400 p-8 max-w-md">
          <AlertCircle className="w-12 h-12 mx-auto mb-4" />
          <p className="text-lg font-medium">
            {error.type === "iframe_blocked"
              ? "Embedding Blocked"
              : "Stream Unavailable"}
          </p>
          <p className="text-sm text-slate-400 mt-1 mb-4">{error.message}</p>

          <div className="flex flex-col space-y-3">
            {error.canRetry && (
              <button
                onClick={handleRetry}
                disabled={retryCount >= 3}
                className="flex items-center justify-center space-x-2 px-4 py-2 bg-untele hover:bg-red-700 disabled:bg-slate-800 disabled:cursor-not-allowed text-xs font-black uppercase tracking-widest transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry ({retryCount}/3)</span>
              </button>
            )}

            {error.externalUrl && (
              <button
                onClick={() =>
                  window.open(
                    error.externalUrl,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-xs font-black uppercase tracking-widest transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open in {stream.type}</span>
              </button>
            )}

            {error.type === "iframe_blocked" && (
              <div className="text-xs text-slate-500 mt-2 p-3 bg-slate-950 rounded-lg">
                <p className="font-medium mb-1">Why is this blocked?</p>
                <p>
                  {stream.type} prevents embedding on external sites for
                  security reasons. Click &quot;Open in {stream.type}&quot; to
                  watch directly on their platform.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("relative bg-black rounded-lg overflow-hidden", className)}
    >
      {/* Loading state */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
          <div className="text-center">
            <div className="loading-spinner w-8 h-8 mx-auto mb-4" />
            <p className="text-sm text-slate-400">
              Loading {stream.type} stream...
            </p>
          </div>
        </div>
      )}

      {/* Platform indicator — top-left */}
      <div className="absolute top-4 left-4 z-20">
        <div className="flex items-center space-x-2">
          {stream.status === "live" && (
            <div className="bg-red-600 text-white px-2 py-1 rounded text-xs font-medium">
              LIVE
            </div>
          )}
          <div className="bg-black/70 text-white px-2 py-1 rounded text-xs font-medium capitalize">
            {stream.type}
          </div>
        </div>
      </div>

      {/* Validation loading state */}
      {isValidating && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
          <div className="flex items-center space-x-2 text-white">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span>Validating stream...</span>
          </div>
        </div>
      )}

      {/* Iframe embed */}
      {!isValidating &&
        (() => {
          // Use validated embed URL for social streams, or fallback to getEmbedUrl for other types
          const finalEmbedUrl =
            stream.type === "social-stream" ? embedUrl : getEmbedUrl();

          if (!finalEmbedUrl) {
            // Handle case where embed URL generation failed
            const embedError: EmbedError = {
              type: "unsupported",
              message: `Unable to generate embed URL for ${stream.type}`,
              canRetry: false,
              externalUrl: stream.url,
            };
            setTimeout(() => {
              setError(embedError);
              setIsLoading(false);
              onError?.(embedError.message);
            }, 0);
            return null;
          }

          return (
            <>
              <iframe
                ref={iframeRef}
                src={finalEmbedUrl}
                className="absolute inset-0 w-full h-full border-0 overflow-hidden"
                allow={getAllowedFeatures()}
                allowFullScreen
                onLoad={handleLoad}
                onError={handleIframeError}
                title={`${stream.title} - ${stream.type} stream`}
                sandbox="allow-scripts allow-same-origin allow-presentation allow-forms"
              />
              {/* Block YouTube hover UI only — other platforms need native controls accessible */}
              {(stream.url.includes("youtube.com") || stream.url.includes("youtu.be")) && (
                <div className="absolute inset-0 z-[1]" />
              )}
            </>
          );
        })()}

      {/* Click overlay for interaction (some platforms require user interaction) */}
      {!isReady && !isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
          <button
            onClick={() => setIsReady(true)}
            className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-6 py-3 transition-colors"
          >
            <Play className="w-6 h-6" />
            <span className="font-medium">Start Stream</span>
          </button>
        </div>
      )}
    </div>
  );
};

// Platform-specific embed components for better control
export const TwitchEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "twitch" }} />;
};

export const YouTubeEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "youtube" }} />;
};

export const FacebookEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "facebook" }} />;
};

export const TikTokEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "tiktok" }} />;
};

export const RumbleEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "rumble" }} />;
};

export const InstagramEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "instagram" }} />;
};

export const TwitterEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "twitter" }} />;
};

export const ThreadsEmbed = ({ stream, ...props }: EmbedPlayerProps) => {
  return <EmbedPlayer {...props} stream={{ ...stream, type: "threads" }} />;
};
