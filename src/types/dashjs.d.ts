declare module "dashjs" {
  export interface MediaPlayerClass {
    create(): MediaPlayerInstance;
  }

  export interface MediaPlayerInstance {
    initialize(
      video: HTMLVideoElement,
      source: string,
      autoStart?: boolean
    ): void;
    updateSettings(settings: DashSettings): void;
    on(event: "error", callback: (error: DashErrorEvent) => void): void;
    on(
      event: "qualityChangeRendered",
      callback: (event: QualityChangeEvent) => void
    ): void;
    on(event: string, callback: (data?: unknown) => void): void;
    off(event: string, callback?: (data?: unknown) => void): void;
    reset(): void;
    getBitrateInfoListFor(type: "video" | "audio"): BitrateInfo[] | null;
  }

  export interface DashSettings {
    streaming?: {
      lowLatencyEnabled?: boolean;
      liveDelay?: number;
      liveCatchUpMinDrift?: number;
      liveCatchUpMaxDrift?: number;
      fastSwitchEnabled?: boolean;
    };
    debug?: {
      logLevel?: number;
    };
  }

  export interface BitrateInfo {
    width: number;
    height: number;
    bitrate: number;
    qualityIndex?: number;
  }

  export interface DashErrorEvent {
    error?: {
      code?: string;
      message?: string;
    };
  }

  export interface QualityChangeEvent {
    newQuality?: {
      width: number;
      height: number;
      bitrate: number;
    };
  }

  export function MediaPlayer(): MediaPlayerClass;
}
