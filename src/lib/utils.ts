import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Grid layout utilities
export function calculateGridDimensions(streamCount: number): {
  rows: number;
  cols: number;
} {
  if (streamCount <= 0) {
    return { rows: 1, cols: 1 };
  }
  if (streamCount === 1) {
    return { rows: 1, cols: 1 };
  }
  if (streamCount <= 4) {
    return { rows: 2, cols: 2 };
  }
  if (streamCount <= 9) {
    return { rows: 3, cols: 3 };
  }
  if (streamCount <= 16) {
    return { rows: 4, cols: 4 };
  }
  if (streamCount <= 25) {
    return { rows: 5, cols: 5 };
  }

  // For larger numbers, calculate optimal grid
  const sqrt = Math.sqrt(streamCount);
  const cols = Math.ceil(sqrt);
  const rows = Math.ceil(streamCount / cols);

  return { rows, cols };
}

// URL validation utilities
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// Stream platform detection
export function getStreamPlatform(
  url: string
):
  | "twitch"
  | "youtube"
  | "facebook"
  | "tiktok"
  | "rumble"
  | "instagram"
  | "twitter"
  | "threads"
  | "hls"
  | "unknown" {
  if (!isValidUrl(url)) {
    return "unknown";
  }

  const urlObj = new URL(url);
  const hostname = urlObj.hostname.toLowerCase();

  if (hostname.includes("twitch.tv")) {
    return "twitch";
  }
  if (hostname.includes("youtube.com") || hostname.includes("youtu.be")) {
    return "youtube";
  }
  if (hostname.includes("facebook.com") || hostname.includes("fb.com")) {
    return "facebook";
  }
  if (hostname.includes("tiktok.com")) {
    return "tiktok";
  }
  if (hostname.includes("rumble.com")) {
    return "rumble";
  }
  if (hostname.includes("instagram.com")) {
    return "instagram";
  }
  if (hostname.includes("twitter.com") || hostname.includes("x.com")) {
    return "twitter";
  }
  if (hostname.includes("threads.net")) {
    return "threads";
  }
  if (url.includes(".m3u8") || url.includes("hls")) {
    return "hls";
  }

  return "unknown";
}

// Extract stream ID from various platforms
export function extractStreamId(url: string): string | null {
  if (!isValidUrl(url)) {
    return null;
  }

  const urlObj = new URL(url);
  const platform = getStreamPlatform(url);

  switch (platform) {
    case "twitch":
      // Extract from twitch.tv/username or twitch.tv/videos/123456
      const twitchPath = urlObj.pathname.split("/").filter(Boolean);
      if (twitchPath.length > 0) {
        return twitchPath[twitchPath.length - 1] ?? null;
      }
      return null;

    case "youtube":
      // Extract from youtube.com/watch?v=ID or youtu.be/ID
      if (urlObj.hostname.includes("youtu.be")) {
        return urlObj.pathname.slice(1); // Remove leading slash
      }
      return urlObj.searchParams.get("v");

    case "hls":
      // For HLS streams, use the filename or a hash of the URL
      const pathParts = urlObj.pathname.split("/");
      const filename = pathParts[pathParts.length - 1];
      return filename?.replace(".m3u8", "") ?? generateStreamId(url);

    default:
      return generateStreamId(url);
  }
}

// Generate a unique stream ID from URL
function generateStreamId(url: string): string {
  // Simple hash function for generating consistent IDs
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    const char = url.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Extract video ID from YouTube URLs
 */
export function extractVideoId(url: string): string | null {
  if (!isValidUrl(url)) {
    return null;
  }

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    if (hostname.includes("youtu.be")) {
      return urlObj.pathname.slice(1); // Remove leading slash
    } else if (hostname.includes("youtube.com")) {
      // Check for video parameter
      const videoId = urlObj.searchParams.get("v");
      if (videoId) {
        return videoId;
      }

      // Check for live stream URLs
      if (urlObj.pathname.includes("/live/")) {
        const pathParts = urlObj.pathname.split("/live/");
        return pathParts[1] ?? null;
      }

      // Check for embed URLs
      if (urlObj.pathname.includes("/embed/")) {
        const pathParts = urlObj.pathname.split("/embed/");
        return pathParts[1] ?? null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Extract channel name from social media URLs
 */
export function extractChannelName(url: string): string | null {
  if (!isValidUrl(url)) {
    return null;
  }

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    const pathParts = urlObj.pathname.split("/").filter(Boolean);

    if (hostname.includes("twitch.tv")) {
      // For Twitch: twitch.tv/channelname
      return pathParts[0] ?? null;
    } else if (hostname.includes("tiktok.com")) {
      // For TikTok: tiktok.com/@username
      const userMatch = urlObj.pathname.match(/@([^\/]+)/);
      return userMatch?.[1] ?? null;
    } else if (hostname.includes("youtube.com")) {
      // For YouTube: youtube.com/c/channelname or youtube.com/@username
      if (urlObj.pathname.includes("/c/")) {
        return pathParts[pathParts.indexOf("c") + 1] ?? null;
      } else if (urlObj.pathname.includes("/@")) {
        const userMatch = urlObj.pathname.match(/@([^\/]+)/);
        return userMatch?.[1] ?? null;
      } else if (urlObj.pathname.includes("/channel/")) {
        return pathParts[pathParts.indexOf("channel") + 1] ?? null;
      }
    } else if (hostname.includes("facebook.com")) {
      // For Facebook: facebook.com/pagename
      return pathParts[0] ?? null;
    }
  } catch {
    return null;
  }

  return null;
}
