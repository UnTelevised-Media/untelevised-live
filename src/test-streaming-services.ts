/**
 * Test file for new streaming services functionality
 * This file demonstrates the new video intake types
 */

import { Stream, StreamType } from "@/types";
import { SocialStreamService } from "@/lib/services/social-stream-service";

// Test data for different intake types
const testStreams: Array<{
  url: string;
  expectedType: StreamType;
  description: string;
}> = [
  // HLS/DASH (existing)
  {
    url: "https://example.com/stream.m3u8",
    expectedType: "hls",
    description: "HLS stream",
  },
  {
    url: "https://example.com/stream.mpd",
    expectedType: "dash",
    description: "DASH stream",
  },

  // Social Stream Intake (new)
  {
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    expectedType: "social-stream",
    description: "YouTube video",
  },
  {
    url: "https://www.youtube.com/live/abc123",
    expectedType: "social-stream",
    description: "YouTube live stream",
  },
  {
    url: "https://www.twitch.tv/ninja",
    expectedType: "social-stream",
    description: "Twitch stream",
  },
  {
    url: "https://www.tiktok.com/@username/video/1234567890",
    expectedType: "social-stream",
    description: "TikTok video",
  },
  {
    url: "https://www.facebook.com/page/live/123456789",
    expectedType: "social-stream",
    description: "Facebook live stream",
  },

  // File URL Player (new)
  {
    url: "https://example.com/video.mp4",
    expectedType: "file-url",
    description: "MP4 video file",
  },
  {
    url: "https://example.com/video.webm",
    expectedType: "file-url",
    description: "WebM video file",
  },
  {
    url: "https://example.com/video.avi",
    expectedType: "file-url",
    description: "AVI video file",
  },

  // Stream Wall (new placeholder)
  {
    url: "stream-wall://composite",
    expectedType: "stream-wall",
    description: "Stream Wall composite",
  },
];

// Test Social Stream Service
export async function testSocialStreamService(): Promise<void> {
  console.log("Testing Social Stream Service...");

  const socialUrls = [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.twitch.tv/ninja",
    "https://www.tiktok.com/@username/video/1234567890",
    "https://www.facebook.com/page/live/123456789",
    "https://invalid-url",
  ];

  for (const url of socialUrls) {
    const result = await SocialStreamService.validateSocialStreamUrl(url);
    console.log(`URL: ${url}`);
    console.log(`Valid: ${result.isValid}`);
    if (result.isValid && result.metadata) {
      console.log(`Platform: ${result.metadata.platform}`);
      console.log(`Embed URL: ${result.metadata.embedUrl}`);
      console.log(`Is Live: ${result.metadata.isLive}`);
    } else {
      console.log(`Error: ${result.error}`);
    }
    console.log("---");
  }
}

// Test stream creation
export async function testStreamCreation(): Promise<void> {
  console.log("Testing Stream Creation...");

  for (const testStream of testStreams) {
    console.log(`Testing: ${testStream.description}`);
    console.log(`URL: ${testStream.url}`);
    console.log(`Expected Type: ${testStream.expectedType}`);

    if (testStream.expectedType === "social-stream") {
      const result = await SocialStreamService.createSocialStream(
        testStream.url,
        testStream.description
      );

      if (result.success && result.stream) {
        console.log(`✅ Created stream: ${result.stream.id}`);
        console.log(`   Type: ${result.stream.type}`);
        console.log(`   Title: ${result.stream.title}`);
        console.log(`   Status: ${result.stream.status}`);
      } else {
        console.log(`❌ Failed: ${result.error}`);
      }
    } else {
      // For other types, we would create them through the API
      const mockStream: Stream = {
        id: `test_${Date.now()}`,
        title: testStream.description,
        url: testStream.url,
        type: testStream.expectedType,
        status: "offline",
        startedAt: new Date(),
      };
      console.log(`✅ Mock stream created: ${mockStream.id}`);
    }
    console.log("---");
  }
}

// Test supported platforms
export function testSupportedPlatforms(): void {
  console.log("Testing Supported Platforms...");

  const platforms = SocialStreamService.getSupportedPlatforms();
  platforms.forEach((platform) => {
    console.log(`Platform: ${platform.name}`);
    console.log(`Type: ${platform.platform}`);
    console.log(`Description: ${platform.description}`);
    console.log(`Example: ${platform.urlExample}`);
    console.log("---");
  });
}

// Main test function
export function runStreamingServicesTests(): void {
  console.log("🚀 Running Streaming Services Tests...");
  console.log("=====================================");

  testSupportedPlatforms();
  testSocialStreamService();

  // Async test
  testStreamCreation()
    .then(() => {
      console.log("✅ All tests completed!");
    })
    .catch((error) => {
      console.error("❌ Test failed:", error);
    });
}

// Example usage of new intake types
export const exampleUsage = {
  // Social Stream Intake
  socialStream: {
    type: "social-stream" as StreamType,
    supportedPlatforms: ["youtube", "twitch", "tiktok", "facebook"],
    features: [
      "Automatic embed URL generation",
      "Platform-specific metadata extraction",
      "Live stream detection",
      "Channel/user information parsing",
    ],
  },

  // File URL Player
  fileUrlPlayer: {
    type: "file-url" as StreamType,
    supportedFormats: ["mp4", "webm", "avi", "mov", "mkv", "m4v", "flv"],
    features: [
      "Direct video file playback",
      "Custom video controls",
      "Seek functionality",
      "Quality detection",
      "Fullscreen support",
    ],
  },

  // Stream Wall (placeholder)
  streamWall: {
    type: "stream-wall" as StreamType,
    plannedFeatures: [
      "Server-side Electron-based composition",
      "Real-time overlay metadata",
      "Dynamic layout switching",
      "Multi-stream synchronization",
      "Performance optimization",
    ],
  },
};

// Export for testing in browser console
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).streamingServicesTest = {
    runTests: runStreamingServicesTests,
    testSocialStream: testSocialStreamService,
    testPlatforms: testSupportedPlatforms,
    exampleUsage,
  };
}
