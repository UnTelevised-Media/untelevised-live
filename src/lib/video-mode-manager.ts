import {
  VideoDisplayMode,
  VideoModeConfig,
  PrimaryVideoConfig,
  StreamWallConfig,
  LayoutTemplate,
  VideoModeManager as IVideoModeManager,
  AdminAction,
  AdminActionType,
} from "@/types";

// Storage keys
const VIDEO_MODE_STORAGE_KEY = "untelevised_video_mode";
const LAYOUTS_STORAGE_KEY = "untelevised_layouts";
const ADMIN_ACTIONS_STORAGE_KEY = "untelevised_admin_actions";

// Default layout templates
const DEFAULT_LAYOUTS: LayoutTemplate[] = [
  {
    id: "single",
    name: "Single Stream",
    rows: 1,
    cols: 1,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "dual-horizontal",
    name: "2x1 Grid",
    rows: 1,
    cols: 2,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-1-0",
        x: 1,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "dual-vertical",
    name: "1x2 Grid",
    rows: 2,
    cols: 1,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-0-1",
        x: 0,
        y: 1,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "quad",
    name: "2x2 Grid",
    rows: 2,
    cols: 2,
    cells: [
      {
        id: "cell-0-0",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-1-0",
        x: 1,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-0-1",
        x: 0,
        y: 1,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-1-1",
        x: 1,
        y: 1,
        width: 1,
        height: 1,
        overlayPosition: "bottom-left",
      },
    ],
  },
  {
    id: "nine-grid",
    name: "3x3 Grid",
    rows: 3,
    cols: 3,
    cells: Array.from({ length: 9 }, (_, i) => ({
      id: `cell-${i % 3}-${Math.floor(i / 3)}`,
      x: i % 3,
      y: Math.floor(i / 3),
      width: 1,
      height: 1,
      overlayPosition: "bottom-left" as const,
    })),
  },
  {
    id: "picture-in-picture",
    name: "Picture in Picture",
    rows: 2,
    cols: 2,
    cells: [
      {
        id: "cell-main",
        x: 0,
        y: 0,
        width: 2,
        height: 2,
        overlayPosition: "bottom-left",
      },
      {
        id: "cell-pip",
        x: 1,
        y: 0,
        width: 1,
        height: 1,
        overlayPosition: "top-right",
      },
    ],
  },
];

class VideoModeManager implements IVideoModeManager {
  private static instance: VideoModeManager;
  private currentMode: VideoModeConfig | null = null;
  private layouts: LayoutTemplate[] = DEFAULT_LAYOUTS;
  private adminActions: AdminAction[] = [];
  private listeners: Set<(mode: VideoModeConfig) => void> = new Set();

  private constructor() {
    this.loadFromStorage();
  }

  static getInstance(): VideoModeManager {
    if (!VideoModeManager.instance) {
      VideoModeManager.instance = new VideoModeManager();
    }
    return VideoModeManager.instance;
  }

  // Load configuration from storage (browser only)
  private loadFromStorage(): void {
    // Only run in browser environment
    if (typeof window === "undefined") {
      this.initializeDefaults();
      return;
    }

    try {
      // Load video mode
      const storedMode = localStorage.getItem(VIDEO_MODE_STORAGE_KEY);
      if (storedMode) {
        this.currentMode = JSON.parse(storedMode);
        // Convert date strings back to Date objects
        if (this.currentMode?.lastUpdated) {
          this.currentMode.lastUpdated = new Date(this.currentMode.lastUpdated);
        }
      }

      // Load layouts
      const storedLayouts = localStorage.getItem(LAYOUTS_STORAGE_KEY);
      if (storedLayouts) {
        const parsedLayouts = JSON.parse(storedLayouts);
        this.layouts = [...DEFAULT_LAYOUTS, ...parsedLayouts];
      }

      // Load admin actions
      const storedActions = localStorage.getItem(ADMIN_ACTIONS_STORAGE_KEY);
      if (storedActions) {
        this.adminActions = JSON.parse(storedActions).map(
          (action: { timestamp: string; [key: string]: unknown }) => ({
            ...action,
            timestamp: new Date(action.timestamp),
          })
        );
      }
    } catch (error) {
      console.error(
        "Failed to load video mode configuration from storage:",
        error
      );
      this.initializeDefaults();
    }
  }

  // Save configuration to storage (browser only)
  private saveToStorage(): void {
    // Only run in browser environment
    if (typeof window === "undefined") {
      return;
    }

    try {
      if (this.currentMode) {
        localStorage.setItem(
          VIDEO_MODE_STORAGE_KEY,
          JSON.stringify(this.currentMode)
        );
      }

      // Save custom layouts (exclude defaults)
      const customLayouts = this.layouts.filter(
        (layout) =>
          !DEFAULT_LAYOUTS.some(
            (defaultLayout) => defaultLayout.id === layout.id
          )
      );
      localStorage.setItem(LAYOUTS_STORAGE_KEY, JSON.stringify(customLayouts));

      // Save recent admin actions (keep last 100)
      const recentActions = this.adminActions.slice(-100);
      localStorage.setItem(
        ADMIN_ACTIONS_STORAGE_KEY,
        JSON.stringify(recentActions)
      );
    } catch (error) {
      console.error(
        "Failed to save video mode configuration to storage:",
        error
      );
    }
  }

  // Initialize with default configuration
  private initializeDefaults(): void {
    this.currentMode = this.createDefaultConfig("primary");
    this.layouts = [...DEFAULT_LAYOUTS];
    this.adminActions = [];
    this.saveToStorage();
  }

  // Create default configuration for a mode
  private createDefaultConfig(mode: VideoDisplayMode): VideoModeConfig {
    const config: VideoModeConfig = {
      mode,
      lastUpdated: new Date(),
    };

    if (mode === "primary") {
      config.primaryVideo = {
        streamUrl: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
        title: "UnTelevised Live",
        autoplay: true,
        controls: true,
        muted: false,
      };
    } else if (mode === "stream-wall") {
      const defaultLayout =
        this.layouts.find((l) => l.id === "dual-horizontal") ?? this.layouts[0];
      if (!defaultLayout) {
        throw new Error("No layout templates available");
      }
      config.streamWall = {
        layoutTemplate: defaultLayout,
        selectedStreams: [],
        showOverlays: true,
        overlayConfig: {
          showTitle: true,
          showStreamerName: true,
          showViewerCount: true,
          showStatus: true,
          position: "bottom-left",
          style: {
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            textColor: "#ffffff",
            fontSize: 12,
            padding: 8,
            borderRadius: 4,
            opacity: 0.9,
          },
        },
        compositeSettings: {
          outputResolution: "1920x1080",
          outputBitrate: 6000,
          outputFps: 30,
          audioMixing: "single",
          transitionEffects: false,
        },
      };
    }

    return config;
  }

  // Log admin action
  private logAdminAction(
    type: AdminActionType,
    description: string,
    metadata?: Record<string, unknown>
  ): void {
    const action: AdminAction = {
      id: `action_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      type,
      description,
      userId: "system", // In a real app, this would come from the authenticated user
      timestamp: new Date(),
      metadata,
    };

    this.adminActions.push(action);
    this.saveToStorage();
  }

  // Notify listeners of mode changes
  private notifyListeners(): void {
    if (this.currentMode) {
      this.listeners.forEach((listener) => listener(this.currentMode!));
    }
  }

  // Public API methods
  getCurrentMode(): VideoModeConfig {
    if (!this.currentMode) {
      this.initializeDefaults();
    }
    return this.currentMode!;
  }

  // Server-safe method to get current mode without localStorage
  getCurrentModeServerSafe(): VideoModeConfig | null {
    return this.currentMode;
  }

  async switchMode(
    mode: VideoDisplayMode,
    config?: Partial<VideoModeConfig>
  ): Promise<void> {
    const previousMode = this.currentMode?.mode;

    this.currentMode = {
      ...this.createDefaultConfig(mode),
      ...config,
      mode,
      lastUpdated: new Date(),
    };

    this.saveToStorage();
    this.logAdminAction(
      "video.mode.changed",
      `Switched from ${previousMode ?? "none"} to ${mode}`,
      { previousMode, newMode: mode }
    );
    this.notifyListeners();
  }

  async updatePrimaryVideo(config: PrimaryVideoConfig): Promise<void> {
    if (!this.currentMode || this.currentMode.mode !== "primary") {
      throw new Error("Current mode is not primary video");
    }

    this.currentMode = {
      ...this.currentMode,
      primaryVideo: config,
      lastUpdated: new Date(),
    };

    this.saveToStorage();
    this.logAdminAction(
      "video.mode.changed",
      "Updated primary video configuration",
      { config }
    );
    this.notifyListeners();
  }

  async updateStreamWall(config: Partial<StreamWallConfig>): Promise<void> {
    if (!this.currentMode || this.currentMode.mode !== "stream-wall") {
      throw new Error("Current mode is not stream wall");
    }

    this.currentMode = {
      ...this.currentMode,
      streamWall: {
        ...this.currentMode.streamWall!,
        ...config,
      },
      lastUpdated: new Date(),
    };

    this.saveToStorage();
    this.logAdminAction(
      "video.mode.changed",
      "Updated stream wall configuration",
      { config }
    );
    this.notifyListeners();
  }

  getAvailableLayouts(): LayoutTemplate[] {
    return [...this.layouts];
  }

  async createLayout(
    template: Omit<LayoutTemplate, "id">
  ): Promise<LayoutTemplate> {
    const newLayout: LayoutTemplate = {
      ...template,
      id: `layout_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
    };

    this.layouts.push(newLayout);
    this.saveToStorage();
    this.logAdminAction(
      "layout.template.created",
      `Created new layout template: ${newLayout.name}`,
      { layoutId: newLayout.id, template: newLayout }
    );

    return newLayout;
  }

  async updateLayout(
    id: string,
    updates: Partial<LayoutTemplate>
  ): Promise<void> {
    const layoutIndex = this.layouts.findIndex((layout) => layout.id === id);
    if (layoutIndex === -1) {
      throw new Error(`Layout with id ${id} not found`);
    }

    const currentLayout = this.layouts[layoutIndex];
    if (!currentLayout) {
      throw new Error(`Layout with id ${id} not found`);
    }

    // Create updated layout with proper type safety
    const updatedLayout: LayoutTemplate = {
      id: currentLayout.id,
      name: updates.name ?? currentLayout.name,
      rows: updates.rows ?? currentLayout.rows,
      cols: updates.cols ?? currentLayout.cols,
      cells: updates.cells ?? currentLayout.cells,
      previewImage: updates.previewImage ?? currentLayout.previewImage,
    };

    this.layouts[layoutIndex] = updatedLayout;

    this.saveToStorage();
    this.logAdminAction(
      "layout.template.updated",
      `Updated layout template: ${updatedLayout.name}`,
      { layoutId: id, updates }
    );
  }

  async deleteLayout(id: string): Promise<void> {
    // Prevent deletion of default layouts
    if (DEFAULT_LAYOUTS.some((layout) => layout.id === id)) {
      throw new Error("Cannot delete default layout templates");
    }

    const layoutIndex = this.layouts.findIndex((layout) => layout.id === id);
    if (layoutIndex === -1) {
      throw new Error(`Layout with id ${id} not found`);
    }

    const deletedLayout = this.layouts[layoutIndex];
    if (!deletedLayout) {
      throw new Error(`Layout with id ${id} not found`);
    }

    this.layouts.splice(layoutIndex, 1);

    this.saveToStorage();
    this.logAdminAction(
      "layout.template.updated",
      `Deleted layout template: ${deletedLayout.name}`,
      { layoutId: id }
    );
  }

  // Additional utility methods
  getAdminActions(limit: number = 50): AdminAction[] {
    return this.adminActions.slice(-limit).reverse();
  }

  subscribe(listener: (mode: VideoModeConfig) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Export/Import configuration
  exportConfiguration(): string {
    return JSON.stringify(
      {
        currentMode: this.currentMode,
        layouts: this.layouts.filter(
          (layout) =>
            !DEFAULT_LAYOUTS.some(
              (defaultLayout) => defaultLayout.id === layout.id
            )
        ),
        adminActions: this.adminActions.slice(-50),
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  async importConfiguration(configJson: string): Promise<void> {
    try {
      const config = JSON.parse(configJson);

      if (config.currentMode) {
        this.currentMode = {
          ...config.currentMode,
          lastUpdated: new Date(config.currentMode.lastUpdated),
        };
      }

      if (config.layouts && Array.isArray(config.layouts)) {
        // Merge with existing custom layouts
        const customLayouts = config.layouts.filter(
          (layout: LayoutTemplate) =>
            !DEFAULT_LAYOUTS.some(
              (defaultLayout) => defaultLayout.id === layout.id
            )
        );
        this.layouts = [...DEFAULT_LAYOUTS, ...customLayouts];
      }

      this.saveToStorage();
      this.logAdminAction(
        "system.restart",
        "Imported configuration from backup",
        { importedAt: new Date().toISOString() }
      );
      this.notifyListeners();
    } catch (error) {
      throw new Error(
        `Failed to import configuration: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
}

// Export singleton instance
export const videoModeManager = VideoModeManager.getInstance();
export default videoModeManager;
