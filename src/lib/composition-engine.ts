import {
  CompositionEngine,
  LayoutTemplate,
  OverlayConfig,
  CompositeSettings,
  EngineStatus,
  PerformanceMetrics,
} from "@/types";

// Configuration for the Electron composition engine
interface CompositionEngineConfig {
  electronPath?: string;
  configPath: string;
  outputPath: string;
  streamwallPath: string;
  ffmpegPath?: string;
  enableHardwareAcceleration: boolean;
  maxConcurrentStreams: number;
  outputFormat: "hls" | "rtmp" | "webrtc";
  logLevel: "debug" | "info" | "warn" | "error";
}

// Default configuration based on streamwall architecture
const DEFAULT_CONFIG: CompositionEngineConfig = {
  configPath: "./streamwall-config.toml",
  outputPath: "./output",
  streamwallPath: "./streamwall",
  enableHardwareAcceleration: true,
  maxConcurrentStreams: 16,
  outputFormat: "hls",
  logLevel: "info",
};

class ElectronCompositionEngine implements CompositionEngine {
  private config: CompositionEngineConfig;
  private isRunning = false;
  private currentLayout: LayoutTemplate | null = null;
  private assignedStreams: Map<string, string> = new Map();
  private overlayConfig: OverlayConfig | null = null;
  private compositeSettings: CompositeSettings | null = null;
  private performanceMetrics: PerformanceMetrics = {
    fps: 0,
    encodingTime: 0,
    memoryUsage: 0,
    cpuUsage: 0,
  };
  private outputUrl = "";
  private processId: number | null = null;

  constructor(config: Partial<CompositionEngineConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      throw new Error("Composition engine is already running");
    }

    try {
      // Generate streamwall configuration
      await this.generateStreamwallConfig();

      // Start the Electron process
      await this.startElectronProcess();

      this.isRunning = true;
      console.log("Composition engine started successfully");
    } catch (error) {
      console.error("Failed to start composition engine:", error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    try {
      // Stop the Electron process
      await this.stopElectronProcess();

      this.isRunning = false;
      this.processId = null;
      console.log("Composition engine stopped successfully");
    } catch (error) {
      console.error("Failed to stop composition engine:", error);
      throw error;
    }
  }

  async updateLayout(layout: LayoutTemplate): Promise<void> {
    this.currentLayout = layout;

    if (this.isRunning) {
      await this.regenerateConfig();
    }
  }

  async assignStream(cellId: string, streamUrl: string): Promise<void> {
    this.assignedStreams.set(cellId, streamUrl);

    if (this.isRunning) {
      await this.regenerateConfig();
    }
  }

  async removeStream(cellId: string): Promise<void> {
    this.assignedStreams.delete(cellId);

    if (this.isRunning) {
      await this.regenerateConfig();
    }
  }

  async updateOverlays(config: OverlayConfig): Promise<void> {
    this.overlayConfig = config;

    if (this.isRunning) {
      await this.regenerateConfig();
    }
  }

  async updateCompositeSettings(settings: CompositeSettings): Promise<void> {
    this.compositeSettings = settings;

    if (this.isRunning) {
      await this.regenerateConfig();
    }
  }

  getStatus(): EngineStatus {
    return {
      status: this.isRunning ? "running" : "stopped",
      uptime: this.isRunning ? Date.now() - (this.processId ?? 0) : 0,
      performance: this.performanceMetrics,
    };
  }

  getOutputUrl(): string {
    return this.outputUrl;
  }

  private async generateStreamwallConfig(): Promise<void> {
    if (!this.currentLayout) {
      throw new Error("No layout configured");
    }

    // Generate TOML configuration based on streamwall format
    const config = this.buildStreamwallConfig();

    try {
      // In a real implementation, this would write to the filesystem
      // For now, we'll simulate the configuration generation
      console.log("Generated streamwall configuration:", config);

      // Set output URL based on configuration
      this.outputUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/api/stream/composite.m3u8`;
    } catch (error) {
      console.error("Failed to generate streamwall config:", error);
      throw error;
    }
  }

  private buildStreamwallConfig(): string {
    if (!this.currentLayout ?? !this.compositeSettings) {
      throw new Error("Layout and composite settings are required");
    }

    const streams: string[] = [];
    const layout: string[] = [];

    // Build streams section
    this.assignedStreams.forEach((streamUrl, cellId) => {
      const cell = this.currentLayout!.cells.find((c) => c.id === cellId);
      if (cell) {
        streams.push(`[streams.${cellId}]`);
        streams.push(`url = "${streamUrl}"`);
        streams.push(
          `audio = ${this.compositeSettings!.audioMixing !== "muted"}`
        );
        streams.push("");
      }
    });

    // Build layout section
    layout.push("[layout]");
    layout.push(`resolution = "${this.compositeSettings.outputResolution}"`);
    layout.push(`framerate = ${this.compositeSettings.outputFps}`);
    layout.push("");

    this.currentLayout.cells.forEach((cell) => {
      const streamUrl = this.assignedStreams.get(cell.id);
      if (streamUrl) {
        layout.push(`[[layout.cells]]`);
        layout.push(`stream = "${cell.id}"`);
        layout.push(`x = ${cell.x}`);
        layout.push(`y = ${cell.y}`);
        layout.push(`width = ${cell.width}`);
        layout.push(`height = ${cell.height}`);

        if (
          this.overlayConfig?.showTitle ??
          this.overlayConfig?.showStreamerName
        ) {
          layout.push(`[layout.cells.overlay]`);
          layout.push(`enabled = ${this.overlayConfig?.showTitle ?? false}`);
          layout.push(
            `position = "${this.overlayConfig?.position ?? "bottom-left"}"`
          );
          layout.push(
            `style = "${JSON.stringify(this.overlayConfig?.style ?? {})}"`
          );
        }

        layout.push("");
      }
    });

    // Build output section
    const output = [
      "[output]",
      `format = "${this.config.outputFormat}"`,
      `bitrate = ${this.compositeSettings.outputBitrate}`,
      `path = "${this.config.outputPath}"`,
      `audio_mixing = "${this.compositeSettings.audioMixing}"`,
      "",
    ];

    return [...streams, ...layout, ...output].join("\n");
  }

  private async startElectronProcess(): Promise<void> {
    try {
      // In a real implementation, this would spawn the Electron process
      // For now, we'll simulate the process startup

      const command = this.buildElectronCommand();
      console.log("Starting Electron process with command:", command);

      // Simulate process ID
      this.processId = Date.now();

      // Start performance monitoring
      this.startPerformanceMonitoring();

      // Wait for process to be ready
      await this.waitForProcessReady();
    } catch (error) {
      console.error("Failed to start Electron process:", error);
      throw error;
    }
  }

  private buildElectronCommand(): string[] {
    const command = [
      this.config.electronPath ?? "electron",
      this.config.streamwallPath,
      "--config",
      this.config.configPath,
      "--output",
      this.config.outputPath,
      "--log-level",
      this.config.logLevel,
    ];

    if (this.config.enableHardwareAcceleration) {
      command.push("--enable-hardware-acceleration");
    }

    if (this.config.ffmpegPath) {
      command.push("--ffmpeg-path", this.config.ffmpegPath);
    }

    return command;
  }

  private async stopElectronProcess(): Promise<void> {
    if (!this.processId) {
      return;
    }

    try {
      // In a real implementation, this would kill the Electron process
      console.log("Stopping Electron process:", this.processId);

      // Stop performance monitoring
      this.stopPerformanceMonitoring();
    } catch (error) {
      console.error("Failed to stop Electron process:", error);
      throw error;
    }
  }

  private async regenerateConfig(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    try {
      await this.generateStreamwallConfig();

      // In a real implementation, this would signal the Electron process to reload config
      console.log("Configuration regenerated and reloaded");
    } catch (error) {
      console.error("Failed to regenerate configuration:", error);
      throw error;
    }
  }

  private async waitForProcessReady(): Promise<void> {
    // Simulate waiting for process to be ready
    return new Promise((resolve) => {
      setTimeout(resolve, 2000);
    });
  }

  private startPerformanceMonitoring(): void {
    // Simulate performance monitoring
    const updateMetrics = () => {
      if (!this.isRunning) {
        return;
      }

      this.performanceMetrics = {
        fps: 30 + Math.random() * 10,
        encodingTime: 16 + Math.random() * 8,
        memoryUsage: 512 + Math.random() * 256,
        cpuUsage: 25 + Math.random() * 50,
      };

      setTimeout(updateMetrics, 5000);
    };

    updateMetrics();
  }

  private stopPerformanceMonitoring(): void {
    // Performance monitoring will stop when isRunning becomes false
  }

  // Health check methods
  async healthCheck(): Promise<boolean> {
    if (!this.isRunning) {
      return false;
    }

    try {
      // In a real implementation, this would ping the Electron process
      return true;
    } catch (error) {
      console.error("Health check failed:", error);
      return false;
    }
  }

  async restart(): Promise<void> {
    console.log("Restarting composition engine...");

    if (this.isRunning) {
      await this.stop();
    }

    await this.start();
  }

  // Configuration export/import
  exportConfiguration(): string {
    return JSON.stringify(
      {
        layout: this.currentLayout,
        streams: Object.fromEntries(this.assignedStreams),
        overlayConfig: this.overlayConfig,
        compositeSettings: this.compositeSettings,
        config: this.config,
      },
      null,
      2
    );
  }

  async importConfiguration(configJson: string): Promise<void> {
    try {
      const config = JSON.parse(configJson);

      if (config.layout) {
        this.currentLayout = config.layout;
      }

      if (config.streams) {
        this.assignedStreams = new Map(Object.entries(config.streams));
      }

      if (config.overlayConfig) {
        this.overlayConfig = config.overlayConfig;
      }

      if (config.compositeSettings) {
        this.compositeSettings = config.compositeSettings;
      }

      if (this.isRunning) {
        await this.regenerateConfig();
      }
    } catch (error) {
      console.error("Failed to import configuration:", error);
      throw error;
    }
  }
}

// Singleton instance
let compositionEngineInstance: ElectronCompositionEngine | null = null;

export function getCompositionEngine(
  config?: Partial<CompositionEngineConfig>
): ElectronCompositionEngine {
  if (!compositionEngineInstance) {
    compositionEngineInstance = new ElectronCompositionEngine(config);
  }
  return compositionEngineInstance;
}

export { ElectronCompositionEngine };
export default getCompositionEngine;
