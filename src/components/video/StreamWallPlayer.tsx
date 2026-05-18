"use client";

import { useState, useEffect } from "react";
import { Stream } from "@/types";
import { cn } from "@/lib/utils";
import { Settings, Monitor, Layers, Zap } from "lucide-react";

interface StreamWallPlayerProps {
  stream: Stream;
  className?: string;
  onError?: (error: string) => void;
}

export const StreamWallPlayer = ({
  stream,
  className,
  onError: _onError,
}: StreamWallPlayerProps) => {
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [electronStatus, setElectronStatus] = useState<
    "disconnected" | "connecting" | "connected"
  >("disconnected");

  useEffect(() => {
    // Simulate checking for Electron server connection
    const checkElectronServer = async () => {
      setElectronStatus("connecting");

      // This would be replaced with actual Electron server communication
      setTimeout(() => {
        setElectronStatus("disconnected");
      }, 2000);
    };

    checkElectronServer();
  }, []);

  const features = [
    {
      icon: <Monitor className="w-8 h-8" />,
      title: "Server-side Composition",
      description:
        "Electron-based video compositing for high-performance stream walls",
    },
    {
      icon: <Layers className="w-8 h-8" />,
      title: "Overlay Metadata",
      description:
        "Real-time overlay of stream information, viewer counts, and chat",
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Low Latency",
      description:
        "Optimized for minimal delay between source streams and output",
    },
    {
      icon: <Settings className="w-8 h-8" />,
      title: "Dynamic Layouts",
      description:
        "Configurable grid layouts with drag-and-drop stream positioning",
    },
  ];

  return (
    <div className={cn("stream-wall-player relative", className)}>
      {/* Background pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-slate-950 to-black">
        <div className="absolute inset-0 opacity-10">
          <div className="grid grid-cols-8 grid-rows-6 h-full">
            {Array.from({ length: 48 }).map((_, i) => (
              <div
                key={i}
                className="border border-slate-700 animate-pulse"
                style={{
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: "3s",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center p-8 text-white">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="text-8xl mb-6">??</div>
          <h1 className="text-4xl font-bold mb-4">Stream Wall</h1>
          <p className="text-xl text-slate-300 max-w-2xl">
            Advanced multi-stream composition with server-side rendering and
            real-time overlay metadata
          </p>
        </div>

        {/* Status indicator */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 bg-slate-900/50 backdrop-blur-sm rounded-lg px-6 py-3">
            <div
              className={cn(
                "w-3 h-3 rounded-full",
                electronStatus === "connected"
                  ? "bg-green-500"
                  : electronStatus === "connecting"
                    ? "bg-yellow-500 animate-pulse"
                    : "bg-red-500"
              )}
            />
            <span className="text-sm font-medium">
              Electron Server:{" "}
              {electronStatus === "connected"
                ? "Connected"
                : electronStatus === "connecting"
                  ? "Connecting..."
                  : "Disconnected"}
            </span>
          </div>
        </div>

        {/* Features grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mb-12">
          {features.map((feature, index) => (
            <div
              key={index}
              className="bg-slate-900/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/50"
            >
              <div className="flex items-start space-x-4">
                <div className="text-untele flex-shrink-0">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="text-lg font-black mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-slate-300 text-sm">{feature.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Configuration section */}
        <div className="bg-slate-900/50 backdrop-blur-sm rounded-lg p-6 border border-slate-700/50 max-w-2xl w-full">
          <h3 className="text-lg font-black mb-4 flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            Configuration
          </h3>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-300">Stream URL:</span>
              <span className="font-mono text-untele truncate ml-4">
                {stream.url}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-300">Stream ID:</span>
              <span className="font-mono text-emerald-400">{stream.id}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-300">Status:</span>
              <span
                className={cn(
                  "px-2 py-1 rounded text-xs font-medium",
                  stream.status === "live"
                    ? "bg-green-500/20 text-emerald-400"
                    : stream.status === "offline"
                      ? "bg-slate-800/20 text-slate-400"
                      : "bg-yellow-500/20 text-yellow-400"
                )}
              >
                {stream.status.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-700">
            <button
              onClick={() => setIsConfiguring(!isConfiguring)}
              className="w-full bg-untele hover:bg-red-700 text-white font-black uppercase tracking-widest text-xs py-2 px-4 transition-colors"
            >
              {isConfiguring ? "Hide Configuration" : "Show Configuration"}
            </button>
          </div>

          {isConfiguring && (
            <div className="mt-4 p-4 bg-slate-950/50 rounded-lg">
              <h4 className="font-medium mb-3">Planned Features:</h4>
              <ul className="text-sm text-slate-300 space-y-2">
                <li>� Electron server integration for video composition</li>
                <li>� Real-time stream health monitoring</li>
                <li>� Dynamic layout switching</li>
                <li>� Overlay metadata configuration</li>
                <li>� Stream source management</li>
                <li>� Performance optimization controls</li>
              </ul>
            </div>
          )}
        </div>

        {/* Development note */}
        <div className="mt-8 text-center">
          <p className="text-sm text-slate-500">
            This feature is currently in development. The Stream Wall will
            provide server-side video composition using Electron for optimal
            performance.
          </p>
        </div>
      </div>
    </div>
  );
};

// Types for Stream Wall service
export interface StreamWallOverlay {
  id: string;
  type: "text" | "image" | "metadata" | "chat";
  position: { x: number; y: number };
  size: { width: number; height: number };
  content: string;
  style: Record<string, unknown>;
}

export interface CompositionHealth {
  status: "healthy" | "degraded" | "error";
  latency: number;
  fps: number;
  bitrate: number;
  errors: string[];
}

export interface StreamHealth {
  status: "healthy" | "degraded" | "error";
  bitrate: number;
  resolution: string;
  fps: number;
  latency: number;
  errors: string[];
}

// Service interface for future Stream Wall implementation
export interface StreamWallService {
  // Electron server communication
  connectToElectronServer(serverUrl: string): Promise<boolean>;
  disconnectFromElectronServer(): Promise<void>;

  // Stream composition
  createComposition(streams: Stream[], layout: string): Promise<string>;
  updateComposition(compositionId: string, streams: Stream[]): Promise<void>;
  destroyComposition(compositionId: string): Promise<void>;

  // Overlay management
  addOverlay(compositionId: string, overlay: StreamWallOverlay): Promise<void>;
  updateOverlay(
    compositionId: string,
    overlayId: string,
    data: Partial<StreamWallOverlay>
  ): Promise<void>;
  removeOverlay(compositionId: string, overlayId: string): Promise<void>;

  // Health monitoring
  getCompositionHealth(compositionId: string): Promise<CompositionHealth>;
  getStreamHealth(streamId: string): Promise<StreamHealth>;
}

// Placeholder service implementation
export class StreamWallServiceImpl implements StreamWallService {
  async connectToElectronServer(serverUrl: string): Promise<boolean> {
    console.log(`Connecting to Electron server at ${serverUrl}`);
    return false; // Not implemented yet
  }

  async disconnectFromElectronServer(): Promise<void> {
    console.log("Disconnecting from Electron server");
  }

  async createComposition(streams: Stream[], layout: string): Promise<string> {
    console.log(
      `Creating composition with ${streams.length} streams using layout ${layout}`
    );
    return "placeholder-composition-id";
  }

  async updateComposition(
    compositionId: string,
    streams: Stream[]
  ): Promise<void> {
    console.log(
      `Updating composition ${compositionId} with ${streams.length} streams`
    );
  }

  async destroyComposition(compositionId: string): Promise<void> {
    console.log(`Destroying composition ${compositionId}`);
  }

  async addOverlay(
    compositionId: string,
    overlay: StreamWallOverlay
  ): Promise<void> {
    console.log(`Adding overlay to composition ${compositionId}`, overlay);
  }

  async updateOverlay(
    compositionId: string,
    overlayId: string,
    data: Partial<StreamWallOverlay>
  ): Promise<void> {
    console.log(
      `Updating overlay ${overlayId} in composition ${compositionId}`,
      data
    );
  }

  async removeOverlay(compositionId: string, overlayId: string): Promise<void> {
    console.log(
      `Removing overlay ${overlayId} from composition ${compositionId}`
    );
  }

  async getCompositionHealth(
    compositionId: string
  ): Promise<CompositionHealth> {
    console.log(`Getting health for composition ${compositionId}`);
    return {
      status: "healthy",
      latency: 50,
      fps: 30,
      bitrate: 5000,
      errors: [],
    };
  }

  async getStreamHealth(streamId: string): Promise<StreamHealth> {
    console.log(`Getting health for stream ${streamId}`);
    return {
      status: "healthy",
      bitrate: 2500,
      resolution: "1920x1080",
      fps: 30,
      latency: 100,
      errors: [],
    };
  }
}
