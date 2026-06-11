"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import VideoModeControls from "@/components/admin/VideoModeControls";
import { MODE_OPTIONS } from "@/components/admin/VideoModeControls";
import PrimaryVideoControls from "@/components/admin/PrimaryVideoControls";
import StreamWallControls from "@/components/admin/StreamWallControls";
import { BroadcastSchedulerPanel } from "@/components/admin/BroadcastSchedulerPanel";
import { RmtvControlPanel } from "@/components/admin/RmtvControlPanel";
import { StreamIntakeSyncPanel } from "@/components/admin/StreamIntakeSyncPanel";
import { MediaLibraryBrowserPanel } from "@/components/admin/MediaLibraryBrowserPanel";
const VideoDisplayManager = dynamic(
  () =>
    import("@/components/video/VideoDisplayManager").then((m) => ({
      default: m.VideoDisplayManager,
    })),
  { ssr: false }
);

import { useUser } from "@/stores/user-store";
import { useVideoMode, createDefaultVideoModeConfig } from "@/hooks/useVideoMode";
import { useStream } from "@/stores/stream-store";
import {
  VideoDisplayMode,
  VideoModeConfig,
  PrimaryVideoConfig,
  StreamWallConfig,
  LayoutTemplate,
} from "@/types";
import {
  AlertTriangle,
  Clock,
  Activity,
  Shield,
  Music,
  ChevronRight,
  WifiOff,
  CalendarClock,
  MonitorPlay,
  Grid3X3,
  Film,
  Library,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FALLBACK_PRIMARY_VIDEO: PrimaryVideoConfig = {
  streamUrl: "",
  title: "UnTelevised Live",
  autoplay: true,
  controls: true,
  muted: true,
};

function normalizeMode(mode: VideoDisplayMode): VideoDisplayMode {
  return mode === "primary" ? "stream-intake" : mode;
}

const MODE_LABEL: Record<string, string> = {
  primary: "Stream Intake",
  "stream-intake": "Stream Intake",
  "stream-wall": "Stream Wall",
  offline: "Offline",
  scheduler: "Scheduler",
  "music-video": "Music Video Feed",
  "media-library": "Media Library",
};

const MODE_ICON: Record<string, React.ElementType> = {
  primary: MonitorPlay,
  "stream-intake": MonitorPlay,
  "stream-wall": Grid3X3,
  offline: WifiOff,
  scheduler: CalendarClock,
  "music-video": Music,
  "media-library": Library,
};

const MODE_ICON_COLOR: Record<string, string> = {
  primary: "text-untele",
  "stream-intake": "text-untele",
  "stream-wall": "text-purple-400",
  offline: "text-red-400",
  scheduler: "text-blue-400",
  "music-video": "text-orange-400",
  "media-library": "text-green-400",
};

// ─── Loading spinner ──────────────────────────────────────────────────────────

const LoadingSpinner = ({ label }: { label: string }) => (
  <div className="flex items-center justify-center min-h-[400px]">
    <div className="text-center">
      <div className="w-12 h-12 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-4" />
      <h2 className="text-lg font-semibold text-white mb-1">Loading…</h2>
      <p className="text-slate-400">{label}</p>
    </div>
  </div>
);

// ─── Page ─────────────────────────────────────────────────────────────────────

const AdminVideoPage = () => {
  const {
    currentMode,
    switchMode,
    getAvailableLayouts,
  } = useVideoMode();
  const { getAllStreams } = useStream();
  const { state, hasPermission } = useUser();
  const user = state.currentUser;
  const isUserLoading = state.isLoading;

  const hasAdminAccess = hasPermission("admin.access");
  const canManageVideo = hasPermission("video.mode.switch");

  // ── Broadcast-mode edit state ───────────────────────────────────────────────

  const activeMode: VideoDisplayMode = normalizeMode(
    currentMode?.mode ?? "stream-intake"
  );

  const [isEditing, setIsEditing] = useState(false);
  const [pendingMode, setPendingMode] = useState<VideoDisplayMode>(activeMode);
  const [localConfig, setLocalConfig] = useState<VideoModeConfig | null>(null);
  const [selectedStreams, setSelectedStreams] = useState<string[]>([]);
  const [availableLayouts, setAvailableLayouts] = useState<LayoutTemplate[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const localConfigRef = useRef<VideoModeConfig | null>(null);
  useEffect(() => { localConfigRef.current = localConfig; }, [localConfig]);

  // Sync local config when server config changes (and we're not mid-edit)
  useEffect(() => {
    if (currentMode && !isEditing) {
      setLocalConfig(currentMode);
      setPendingMode(normalizeMode(currentMode.mode));
      if (currentMode.streamWall?.selectedStreams) {
        setSelectedStreams(currentMode.streamWall.selectedStreams);
      }
    }
    if (currentMode?.lastUpdated) {
      setLastUpdate(
        currentMode.lastUpdated instanceof Date
          ? currentMode.lastUpdated
          : new Date(currentMode.lastUpdated)
      );
    }
  }, [currentMode, isEditing]);

  useEffect(() => {
    getAvailableLayouts()
      .then(setAvailableLayouts)
      .catch(() => {/* use defaults */});
  }, [getAvailableLayouts]);

  // ── Edit / save / cancel ────────────────────────────────────────────────────

  const handleEditStart = useCallback(() => {
    setPendingMode(activeMode);
    setLocalConfig(currentMode);
    setIsEditing(true);
  }, [activeMode, currentMode]);

  const handleCancel = useCallback(() => {
    setPendingMode(activeMode);
    setLocalConfig(currentMode);
    setIsEditing(false);
  }, [activeMode, currentMode]);

  const handleTileClick = useCallback((mode: VideoDisplayMode) => {
    setPendingMode(mode);
    // Pre-seed localConfig.mode so sub-panels reflect the pending selection
    setLocalConfig((prev) => prev ? { ...prev, mode } : null);
  }, []);

  const stopMusicVideo = useCallback(async () => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
    if (token) headers["Authorization"] = `Bearer ${token}`;
    try {
      await fetch("/api/admin/rmtv?action=stop", { method: "POST", headers });
    } catch (err) {
      console.error("Failed to stop music video feed:", err);
    }
  }, []);

  const handleMediaLibraryGoLive = useCallback(async (url: string, title: string) => {
    try {
      setIsSaving(true);
      if (activeMode === "music-video") await stopMusicVideo();
      const primaryVideo: PrimaryVideoConfig = {
        streamUrl: url,
        title,
        autoplay: true,
        controls: false,
        muted: false,
      };
      // Optimistic UI: immediately update local state to show media-library mode
      setPendingMode("media-library");
      setLocalConfig((prev) => prev ? { ...prev, mode: "media-library", primaryVideo } : null);

      // Switch mode + file URL in D1
      await switchMode("media-library", { primaryVideo });

      // Write sync signal to KV so all viewer instances start playing from position 0
      const syncHeaders: Record<string, string> = { "Content-Type": "application/json" };
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      if (token) syncHeaders["Authorization"] = `Bearer ${token}`;
      await fetch("/api/admin/stream-intake-sync?action=play", { method: "POST", headers: syncHeaders });
      setLastUpdate(new Date());
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to go live with media library file:", err);
    } finally {
      setIsSaving(false);
    }
  }, [activeMode, stopMusicVideo, switchMode]);

  const handleSave = useCallback(async () => {
    const config = localConfigRef.current;
    try {
      setIsSaving(true);

      // If leaving music-video mode, stop the feed before switching
      if (activeMode === "music-video" && pendingMode !== "music-video") {
        await stopMusicVideo();
      }

      // Build sub-config to send atomically with the mode change
      const isPrimaryLike =
        pendingMode === "stream-intake" ||
        pendingMode === "scheduler" ||
        pendingMode === "primary" ||
        pendingMode === "media-library";

      const subConfig: Partial<VideoModeConfig> = {};
      if (isPrimaryLike && config?.primaryVideo) {
        subConfig.primaryVideo = config.primaryVideo;
      } else if (pendingMode === "stream-wall" && config?.streamWall) {
        subConfig.streamWall = config.streamWall;
      }

      // Single atomic PUT: mode + sub-config together
      await switchMode(pendingMode, Object.keys(subConfig).length > 0 ? subConfig : undefined);

      setLastUpdate(new Date());
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to save broadcast mode:", err);
    } finally {
      setIsSaving(false);
    }
  }, [activeMode, pendingMode, switchMode, stopMusicVideo]);

  // ── Sub-config change handlers ──────────────────────────────────────────────

  const handlePrimaryVideoChange = useCallback(
    (updates: Partial<PrimaryVideoConfig>) => {
      const current = localConfigRef.current;
      if (!current) return;
      setLocalConfig({
        ...current,
        primaryVideo: { ...(current.primaryVideo ?? FALLBACK_PRIMARY_VIDEO), ...updates },
      });
    },
    []
  );

  const handleStreamWallChange = useCallback(
    (updates: Partial<StreamWallConfig>) => {
      const current = localConfigRef.current;
      if (!current) return;
      setLocalConfig({
        ...current,
        mode: "stream-wall",
        streamWall: {
          ...(current.streamWall ??
            createDefaultVideoModeConfig("stream-wall").streamWall!),
          ...updates,
        },
      });
    },
    []
  );

  const handleLayoutSelect = useCallback(
    (layout: LayoutTemplate) => handleStreamWallChange({ layoutTemplate: layout }),
    [handleStreamWallChange]
  );

  const handleStreamToggle = useCallback(
    (streamId: string) => {
      const next = selectedStreams.includes(streamId)
        ? selectedStreams.filter((id) => id !== streamId)
        : [...selectedStreams, streamId];
      setSelectedStreams(next);
      handleStreamWallChange({ selectedStreams: next });
    },
    [selectedStreams, handleStreamWallChange]
  );

  // Effective sub-configs for sub-panels
  const effectivePrimaryVideo =
    localConfig?.primaryVideo ?? FALLBACK_PRIMARY_VIDEO;
  const effectiveStreamWall =
    localConfig?.streamWall ?? createDefaultVideoModeConfig("stream-wall").streamWall!;

  // The mode to base sub-panel rendering on:
  // while editing → show panel for pendingMode (preview what's about to be saved)
  // while locked  → show panel for activeMode (what's currently live)
  const displayMode = isEditing ? pendingMode : activeMode;

  // ── Auth guards ─────────────────────────────────────────────────────────────

  if (isUserLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner label="Checking authentication status" />
      </div>
    );
  }

  const hasToken =
    typeof window !== "undefined" && localStorage.getItem("authToken");

  if (!user && !hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-yellow-500" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Authentication Required</h2>
            <p className="text-slate-400">Please log in to access the admin panel.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user && hasToken) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner label="Verifying your credentials" />
      </div>
    );
  }

  if (!hasAdminAccess && !canManageVideo) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-untele" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Access Denied</h2>
            <p className="text-slate-400 mb-2">
              You don&apos;t have permission to access video management.
            </p>
            <p className="text-slate-500 text-sm">
              Required: admin.access or video.mode.switch permission
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const ModeIcon = MODE_ICON[activeMode] ?? MonitorPlay;
  const modeIconColor = MODE_ICON_COLOR[activeMode] ?? "text-slate-400";

  return (
    <div className="container mx-auto px-4 py-8">
      {/* ── Page header ────────────────────────────────────────────────────── */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-widest text-white mb-1">
            Video Management
          </h1>
          <p className="text-slate-400 text-sm">
            Configure broadcast mode, stream sources, and display layouts
          </p>
        </div>
        <Link
          href="/admin/media-library"
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white rounded-lg transition-all text-sm shrink-0"
        >
          <Film className="w-4 h-4" />
          Media Libraries
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="space-y-6">

        {/* ── Two-column row: selector left, preview right ─────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5 items-start">

          {/* Left: Broadcast mode selector + status cards */}
          <div className="space-y-4">
            <VideoModeControls
              activeMode={activeMode}
              pendingMode={pendingMode}
              isEditing={isEditing}
              isSaving={isSaving}
              lastUpdated={currentMode?.lastUpdated}
              updatedBy={currentMode?.updatedBy}
              onTileClick={handleTileClick}
              onEditStart={handleEditStart}
              onSave={handleSave}
              onCancel={handleCancel}
            />

            {/* Status indicators */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-950 border border-slate-800 p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <ModeIcon className={cn("w-4 h-4", modeIconColor)} />
                  <span className="text-xs font-medium text-slate-400">Mode</span>
                </div>
                <p className="text-sm font-bold text-white truncate">
                  {MODE_LABEL[activeMode] ?? activeMode}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-400">Updated</span>
                </div>
                <p className="text-sm font-bold text-white">
                  {lastUpdate ? lastUpdate.toLocaleTimeString() : "—"}
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Activity className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-medium text-slate-400">Status</span>
                </div>
                <p className="text-sm font-bold text-emerald-400">Operational</p>
              </div>
            </div>
          </div>

          {/* Right: Live output preview */}
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
              Live Output Preview
            </p>
            <div className="aspect-video w-full bg-black border border-slate-800 overflow-hidden">
              <VideoDisplayManager
                className="w-full h-full"
                showModeIndicator
                allowModeSwitch={false}
                overrideMode={currentMode}
              />
            </div>
          </div>
        </div>

        {/* ── Full-width sub-panels ─────────────────────────────────────────── */}

        {/* Offline */}
        {displayMode === "offline" && (
          <div className="bg-slate-950 border border-red-900/40 p-6">
            <div className="flex items-center gap-3 mb-2">
              <WifiOff className="w-5 h-5 text-red-400 shrink-0" />
              <h4 className="text-sm font-black uppercase tracking-widest text-white">
                {isEditing ? "Switching to Offline" : "Station Offline"}
              </h4>
            </div>
            <p className="text-sm text-slate-400">
              {isEditing
                ? "Viewers will see the offline screen once you save."
                : "Viewers are currently seeing the offline screen. Select a different mode to resume broadcasting."}
            </p>
          </div>
        )}

        {/* Scheduler */}
        {displayMode === "scheduler" && <BroadcastSchedulerPanel />}

        {/* Stream Intake */}
        {(displayMode === "stream-intake" || displayMode === "primary") && (
          <div className="space-y-4">
            <PrimaryVideoControls
              config={effectivePrimaryVideo}
              isEditing={isEditing}
              onChange={handlePrimaryVideoChange}
            />
            <StreamIntakeSyncPanel />
          </div>
        )}

        {/* Stream Wall */}
        {displayMode === "stream-wall" && (
          <StreamWallControls
            config={effectiveStreamWall}
            availableLayouts={availableLayouts}
            availableStreams={getAllStreams()}
            selectedStreams={selectedStreams}
            isEditing={isEditing}
            onLayoutSelect={handleLayoutSelect}
            onStreamToggle={handleStreamToggle}
            onChange={handleStreamWallChange}
          />
        )}

        {/* Music Video Feed */}
        {displayMode === "music-video" && (
          <div className="space-y-4">
            <RmtvControlPanel />
            <div className="bg-slate-950 border border-slate-800 p-4 flex items-center justify-between">
              <span className="text-sm text-slate-400">
                Manage the music video library
              </span>
              <Link
                href="/admin/media-library"
                className="flex items-center gap-1.5 text-sm text-orange-400 hover:text-orange-300 transition-colors"
              >
                Open Media Libraries
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* Media Library — on-demand R2 file playback */}
        {displayMode === "media-library" && (
          <div className="space-y-4">
            <MediaLibraryBrowserPanel
              currentStreamUrl={effectivePrimaryVideo.streamUrl}
              isLive={activeMode === "media-library"}
              isSaving={isSaving}
              onGoLive={handleMediaLibraryGoLive}
            />
            <StreamIntakeSyncPanel />
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminVideoPage;
