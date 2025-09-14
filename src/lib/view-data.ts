import {
  ViewData,
  VideoModeConfig,
  LayoutTemplate,
  Stream,
  OverlayConfig,
} from "@/types";

/**
 * ViewData System - Inspired by Anchor's elegant approach
 *
 * This module provides utilities to convert between the legacy VideoModeConfig
 * system and the new ViewData system, enabling gradual migration.
 */

// Convert legacy VideoModeConfig to ViewData
export function videoModeConfigToViewData(config: VideoModeConfig): ViewData {
  switch (config.mode) {
    case "primary":
      if (!config.primaryVideo) {
        throw new Error("Primary video config is required for primary mode");
      }
      return {
        kind: "primary",
        title: config.primaryVideo.title,
        url: config.primaryVideo.streamUrl,
        fill: true,
        autoplay: config.primaryVideo.autoplay,
        controls: config.primaryVideo.controls,
        muted: config.primaryVideo.muted,
      };

    case "stream-wall":
      if (!config.streamWall) {
        throw new Error("Stream wall config is required for stream-wall mode");
      }

      // Convert selected stream IDs to Stream objects
      // This would need to be enhanced with actual stream lookup
      const streams: Stream[] = config.streamWall.selectedStreams.map(
        (streamId) => ({
          id: streamId,
          title: `Stream ${streamId}`,
          url: "", // No URL - will show offline placeholder
          type: "hls" as const,
          status: "offline" as const,
          viewerCount: 0,
          thumbnail: "",
          startedAt: new Date(),
          metadata: {
            streamerName: "Unknown",
            platform: "unknown",
            category: "General",
          },
        })
      );

      return {
        kind: "stream-wall",
        title: "Stream Wall",
        streams,
        layoutTemplate: config.streamWall.layoutTemplate,
        showOverlays: config.streamWall.showOverlays,
        overlayConfig: config.streamWall.overlayConfig,
        fill: true,
      };

    default:
      return {
        kind: "offline",
        title: "UnTelevised Live",
        message: "No stream currently active",
        fill: true,
      };
  }
}

// Convert ViewData to legacy VideoModeConfig
export function viewDataToVideoModeConfig(view: ViewData): VideoModeConfig {
  const baseConfig = {
    lastUpdated: new Date(),
    updatedBy: "system",
  };

  switch (view.kind) {
    case "primary":
      return {
        ...baseConfig,
        mode: "primary" as const,
        primaryVideo: {
          streamUrl: view.url,
          title: view.title,
          autoplay: view.autoplay ?? true,
          controls: view.controls ?? true,
          muted: view.muted ?? false,
        },
      };

    case "stream-wall":
      // Create a default layout if none provided
      const defaultLayout: LayoutTemplate = view.layoutTemplate || {
        id: "default",
        name: "Default Layout",
        rows: 2,
        cols: 2,
        cells: [
          { row: 0, col: 0, width: 1, height: 1 },
          { row: 0, col: 1, width: 1, height: 1 },
          { row: 1, col: 0, width: 1, height: 1 },
          { row: 1, col: 1, width: 1, height: 1 },
        ],
      };

      const defaultOverlayConfig: OverlayConfig = view.overlayConfig ?? {
        showTitle: true,
        showStreamerName: true,
        showViewerCount: false,
        showStatus: true,
        position: "bottom-left",
        style: {
          backgroundColor: "rgba(0, 0, 0, 0.7)",
          textColor: "#ffffff",
          fontSize: 14,
          padding: 8,
          borderRadius: 4,
          opacity: 0.9,
        },
      };

      return {
        ...baseConfig,
        mode: "stream-wall" as const,
        streamWall: {
          layoutTemplate: defaultLayout,
          selectedStreams: view.streams.map((s) => s.id),
          showOverlays: view.showOverlays ?? true,
          overlayConfig: defaultOverlayConfig,
          compositeSettings: {
            outputResolution: "1920x1080",
            outputBitrate: 5000,
            outputFps: 30,
            audioMixing: "mixed",
            transitionEffects: false,
          },
        },
      };

    case "offline":
    case "embed":
    default:
      // For offline/embed modes, create a primary config with placeholder
      return {
        ...baseConfig,
        mode: "primary" as const,
        primaryVideo: {
          streamUrl: view.kind === "embed" ? view.url : "",
          title: view.title ?? "UnTelevised Live",
          autoplay: false,
          controls: true,
          muted: true,
        },
      };
  }
}

// Create default ViewData for different scenarios
export function createDefaultViewData(kind: ViewData["kind"]): ViewData {
  switch (kind) {
    case "primary":
      return {
        kind: "primary",
        title: "UnTelevised Live",
        url: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
        fill: true,
        autoplay: true,
        controls: true,
        muted: false,
      };

    case "stream-wall":
      return {
        kind: "stream-wall",
        title: "Stream Wall",
        streams: [],
        layoutTemplate: {
          id: "dual-horizontal",
          name: "Dual Horizontal",
          rows: 1,
          cols: 2,
          cells: [
            {
              id: "cell-1",
              x: 0,
              y: 0,
              width: 1,
              height: 1,
              overlayPosition: "bottom-left",
            },
            {
              id: "cell-2",
              x: 1,
              y: 0,
              width: 1,
              height: 1,
              overlayPosition: "bottom-left",
            },
          ],
        },
        showOverlays: true,
        fill: true,
      };

    case "offline":
      return {
        kind: "offline",
        title: "UnTelevised Live",
        message: "Stream is currently offline. Check back soon!",
        fill: true,
      };

    case "embed":
      return {
        kind: "embed",
        title: "Embedded Content",
        url: "",
        fill: true,
      };

    default:
      return {
        kind: "offline",
        title: "UnTelevised Live",
        message: "No content available",
        fill: true,
      };
  }
}

// Validate ViewData
export function validateViewData(view: ViewData): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!view.kind) {
    errors.push("ViewData must have a kind");
  }

  switch (view.kind) {
    case "primary":
    case "embed":
      if (!view.url || typeof view.url !== "string") {
        errors.push("Primary and embed views must have a valid URL");
      }
      break;

    case "stream-wall":
      if (!Array.isArray(view.streams)) {
        errors.push("Stream wall views must have a streams array");
      }
      if (!view.layoutTemplate) {
        errors.push("Stream wall views must have a layout template");
      }
      break;

    case "offline":
      // Offline views are always valid
      break;

    default:
      errors.push(`Unknown view kind: ${(view as { kind: unknown }).kind}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Check if two ViewData objects are equivalent
export function viewDataEquals(a: ViewData, b: ViewData): boolean {
  if (a.kind !== b.kind) {
    return false;
  }
  if (a.title !== b.title) {
    return false;
  }
  if (a.fill !== b.fill) {
    return false;
  }

  switch (a.kind) {
    case "primary":
      return (
        a.url === (b as typeof a).url &&
        a.autoplay === (b as typeof a).autoplay &&
        a.controls === (b as typeof a).controls &&
        a.muted === (b as typeof a).muted
      );
    case "embed":
      return a.url === (b as typeof a).url;

    case "stream-wall":
      const bStreamWall = b as typeof a;
      return (
        a.streams.length === bStreamWall.streams.length &&
        a.streams.every(
          (stream, i) => stream.id === bStreamWall.streams[i]?.id
        ) &&
        a.layoutTemplate.id === bStreamWall.layoutTemplate.id &&
        a.showOverlays === bStreamWall.showOverlays
      );

    case "offline":
      return a.message === (b as typeof a).message;

    default:
      return false;
  }
}
