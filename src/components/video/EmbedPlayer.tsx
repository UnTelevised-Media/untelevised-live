"use client";

import { useEffect, useRef, useState } from "react";
import { Stream } from "@/types";
import { cn } from "@/lib/utils";
import { Play, AlertCircle } from "lucide-react";

interface EmbedPlayerProps {
  stream: Stream;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  onLoad?: () => void;
  onError?: (error: string) => void;
}

export const EmbedPlayer = ({
  stream,
  className,
  autoplay = true,
  muted = true,
  onLoad,
  onError,
}: EmbedPlayerProps) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    setIsReady(false);
  }, [stream.url]);

  const handleLoad = () => {
    setIsLoading(false);
    setIsReady(true);
    onLoad?.();
  };

  const handleError = () => {
    const errorMessage = `Failed to load ${stream.type} stream`;
    setError(errorMessage);
    setIsLoading(false);
    onError?.(errorMessage);
  };

  const getEmbedUrl = () => {
    const originalUrl = stream.url;

    // Handle URL transformation for different platforms
    switch (stream.type) {
      case "youtube": {
        // Extract video ID from various YouTube URL formats
        let videoId = "";
        const url = new URL(originalUrl);

        if (url.hostname === "youtu.be") {
          videoId = url.pathname.slice(1);
        } else if (url.hostname.includes("youtube.com")) {
          videoId = url.searchParams.get("v") ?? "";
          // Handle live streams
          if (!videoId && url.pathname.includes("/live/")) {
            videoId = url.pathname.split("/live/")[1] ?? "";
          }
        }

        if (videoId) {
          const embedUrl = new URL(`https://www.youtube.com/embed/${videoId}`);
          if (autoplay) {
            embedUrl.searchParams.set("autoplay", "1");
          }
          if (muted) {
            embedUrl.searchParams.set("mute", "1");
          }
          embedUrl.searchParams.set("controls", "1");
          embedUrl.searchParams.set("rel", "0");
          embedUrl.searchParams.set("modestbranding", "1");
          embedUrl.searchParams.set("iv_load_policy", "3");
          return embedUrl.toString();
        }
        break;
      }

      case "twitch": {
        // Extract channel name from Twitch URL
        const url = new URL(originalUrl);
        const pathParts = url.pathname.split("/");
        const channel = pathParts[1];

        if (channel) {
          const embedUrl = new URL(`https://player.twitch.tv/`);
          embedUrl.searchParams.set("channel", channel);
          embedUrl.searchParams.set("parent", window.location.hostname);
          if (autoplay) {
            embedUrl.searchParams.set("autoplay", "true");
          }
          if (muted) {
            embedUrl.searchParams.set("muted", "true");
          }
          return embedUrl.toString();
        }
        break;
      }

      case "facebook": {
        // Facebook video embed
        const embedUrl = new URL("https://www.facebook.com/plugins/video.php");
        embedUrl.searchParams.set("href", originalUrl);
        embedUrl.searchParams.set("width", "560");
        embedUrl.searchParams.set("show_text", "false");
        if (autoplay) {
          embedUrl.searchParams.set("autoplay", "true");
        }
        return embedUrl.toString();
      }

      case "tiktok": {
        // TikTok embed - extract video ID
        const tiktokMatch = originalUrl.match(/\/video\/(\d+)/);
        if (tiktokMatch) {
          const videoId = tiktokMatch[1];
          return `https://www.tiktok.com/embed/v2/${videoId}`;
        }
        break;
      }

      case "rumble": {
        // Rumble embed - extract video ID
        const rumbleMatch = originalUrl.match(/rumble\.com\/([^\/\?]+)/);
        if (rumbleMatch) {
          const videoId = rumbleMatch[1];
          return `https://rumble.com/embed/${videoId}/`;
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
    }

    // Fallback: return original URL
    return originalUrl;
  };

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
          "flex items-center justify-center bg-dark-800 rounded-lg",
          className
        )}
      >
        <div className="text-center text-red-400 p-8">
          <AlertCircle className="w-12 h-12 mx-auto mb-4" />
          <p className="text-lg font-medium">Stream Unavailable</p>
          <p className="text-sm text-gray-400 mt-1">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md text-sm font-medium transition-colors"
          >
            Retry
          </button>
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
        <div className="absolute inset-0 flex items-center justify-center bg-dark-800 z-10">
          <div className="text-center">
            <div className="loading-spinner w-8 h-8 mx-auto mb-4" />
            <p className="text-sm text-gray-400">
              Loading {stream.type} stream...
            </p>
          </div>
        </div>
      )}

      {/* Stream info overlay */}
      <div className="absolute top-4 left-4 bg-black/70 rounded-lg px-3 py-2 z-20">
        <h3 className="text-sm font-medium text-white">{stream.title}</h3>
        {stream.metadata?.streamerName && (
          <p className="text-xs text-gray-300">
            {stream.metadata.streamerName}
          </p>
        )}
      </div>

      {/* Platform indicator */}
      <div className="absolute top-4 right-4 z-20">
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

      {/* Iframe embed */}
      <iframe
        ref={iframeRef}
        src={getEmbedUrl()}
        className="w-full h-full border-0"
        allow={getAllowedFeatures()}
        allowFullScreen
        onLoad={handleLoad}
        onError={handleError}
        title={`${stream.title} - ${stream.type} stream`}
      />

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
