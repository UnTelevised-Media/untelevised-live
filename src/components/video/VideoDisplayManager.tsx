"use client";

import { useCallback, useEffect } from "react";
import {
  VideoDisplayMode,
  PrimaryVideoConfig,
  StreamWallConfig,
  GridLayout,
  LayoutTemplate,
} from "@/types";
import PrimaryVideoPlayer from "./PrimaryVideoPlayer";
import StreamGrid from "../stream/StreamGrid";
import { OfflineFallback } from "./OfflineFallback";
import { MusicVideoPlayer } from "./MusicVideoPlayer";
import { AdminMusicVideoDrawer } from "./AdminMusicVideoDrawer";
import { DocumentaryPlayer } from "./DocumentaryPlayer";
import { useVideoMode } from "@/hooks/useVideoMode";
import { useScheduleAutoplay } from "@/hooks/useScheduleAutoplay";
import { useSyncedMusicVideo } from "@/hooks/useSyncedMusicVideo";
import { useUser } from "@/stores/user-store";
import { cn } from "@/lib/utils";
import { AlertTriangle, Monitor, Grid3X3, Tv2, CalendarClock, WifiOff, Music, Library } from "lucide-react";
import { VideoModeConfig } from "@/types";

interface VideoDisplayManagerProps {
  className?: string;
  showModeIndicator?: boolean;
  allowModeSwitch?: boolean;
  /** When provided, bypasses the internal hook and uses this mode directly. Use this in
   *  admin previews so the display stays in sync with the parent page's state. */
  overrideMode?: VideoModeConfig | null;
}

function getAuthHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const t = localStorage.getItem("authToken");
    if (t) { h["Authorization"] = `Bearer ${t}`; }
  }
  return h;
}

export const VideoDisplayManager = ({
  className,
  showModeIndicator = true,
  allowModeSwitch = false,
  overrideMode,
}: VideoDisplayManagerProps) => {
  const { currentMode: hookMode, switchMode, updatePrimaryVideo, updateStreamWall } = useVideoMode();
  // Use the override when provided (admin preview); otherwise use the live hook value
  const currentMode = overrideMode !== undefined ? overrideMode : hookMode;
  const { autoPlayBySchedule, setAutoPlayBySchedule, isRmtvActive, activeDocumentarySlot } = useScheduleAutoplay();
  const { refresh: refreshSync } = useSyncedMusicVideo();
  const { state: userState } = useUser();

  const isAdminOrMod = ["admin", "owner", "streamer", "moderator"].includes(
    userState.currentUser?.role ?? ""
  );
  const isAdmin = ["admin", "owner"].includes(userState.currentUser?.role ?? "");

  // Mode is server-authoritative; syncState.isActive alone (stale poll) must not override it
  const isMusicVideoActive = currentMode?.mode === "music-video";

  // Schedule-triggered start — only admins can write to the server session
  useEffect(() => {
    if (!isAdmin) { return; }
    if (autoPlayBySchedule && isRmtvActive && !isMusicVideoActive) {
      fetch("/api/admin/rmtv?action=start", { method: "POST", headers: getAuthHeaders() })
        .then(() => refreshSync())
        .catch(() => {/* silent */});
    }
  }, [autoPlayBySchedule, isRmtvActive, isMusicVideoActive, isAdmin, refreshSync]);

  const handlePrimaryVideoConfigChange = useCallback(
    async (config: Partial<PrimaryVideoConfig>) => {
      try { await updatePrimaryVideo(config); }
      catch (err) { console.error("Failed to update primary video config:", err); }
    },
    [updatePrimaryVideo]
  );

  const handleStreamWallConfigChange = useCallback(
    async (config: Partial<StreamWallConfig>) => {
      try { await updateStreamWall(config); }
      catch (err) { console.error("Failed to update stream wall config:", err); }
    },
    [updateStreamWall]
  );

  const handleModeSwitch = useCallback(
    async (mode: VideoDisplayMode) => {
      try { await switchMode(mode); }
      catch (err) { console.error("Failed to switch video mode:", err); }
    },
    [switchMode]
  );

  const handleError = useCallback((errorMessage: string) => {
    console.error("Video display error:", errorMessage);
  }, []);

  // Music video mode: render player + admin drawer (if applicable), no normal UI
  if (isMusicVideoActive) {
    return (
      <div className={cn("relative flex flex-col", className)}>
        {showModeIndicator && (
          <div className="absolute top-3 left-3 z-30">
            <div className="glass-dark flex items-center gap-2 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-slate-300 border border-slate-700/50">
              <Tv2 className="w-3.5 h-3.5 text-orange-400" />
              RM.tv
            </div>
          </div>
        )}
        <div className="w-full h-full min-h-[400px]">
          <MusicVideoPlayer className="w-full h-full" />
        </div>
        {/* Admin/mod drawer — NOT overlaid on video, slides from left */}
        {isAdminOrMod && <AdminMusicVideoDrawer />}
      </div>
    );
  }

  if (!currentMode) {
    return (
      <div className={cn("relative w-full h-full", className)}>
        <OfflineFallback className="w-full h-full" showControls autoplay muted />
      </div>
    );
  }

  const renderVideoDisplay = () => {
    switch (currentMode.mode) {
      case "offline":
        return <OfflineFallback className="w-full h-full" showControls={false} intentional showSubmitButton />;

      case "music-video":
        return (
          <div className="w-full h-full min-h-[400px]">
            <MusicVideoPlayer className="w-full h-full" />
          </div>
        );

      case "scheduler":
        // When a documentary slot is currently active, play the documentary queue
        if (activeDocumentarySlot?.documentary_keys?.length) {
          return (
            <DocumentaryPlayer
              documentaryKeys={activeDocumentarySlot.documentary_keys}
              className="w-full h-full"
            />
          );
        }
        // Fall through to PrimaryVideoPlayer for other scheduler content (HLS/RM.tv)
        if (!currentMode.primaryVideo) {
          return (
            <div className="flex items-center justify-center h-full bg-black text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto mb-4">
                  <Monitor className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">No Stream Configured</h3>
                <p className="text-sm text-slate-600">Configure the stream source in the admin dashboard</p>
              </div>
            </div>
          );
        }
        return (
          <PrimaryVideoPlayer
            config={currentMode.primaryVideo}
            onConfigChange={handlePrimaryVideoConfigChange}
            onError={handleError}
            className="w-full h-full"
          />
        );

      case "media-library":
        if (!currentMode.primaryVideo?.streamUrl) {
          return (
            <div className="flex items-center justify-center h-full bg-black text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto mb-4">
                  <Library className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">No File Selected</h3>
                <p className="text-sm text-slate-600">Use the Media Library browser to pick a file and go live</p>
              </div>
            </div>
          );
        }
        return (
          <PrimaryVideoPlayer
            config={currentMode.primaryVideo}
            onConfigChange={handlePrimaryVideoConfigChange}
            onError={handleError}
            className="w-full h-full"
          />
        );

      case "primary":
      case "stream-intake":
        if (!currentMode.primaryVideo) {
          return (
            <div className="flex items-center justify-center h-full bg-black text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto mb-4">
                  <Monitor className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">No Stream Configured</h3>
                <p className="text-sm text-slate-600">Configure the stream source in the admin dashboard</p>
              </div>
            </div>
          );
        }
        return (
          <PrimaryVideoPlayer
            config={currentMode.primaryVideo}
            onConfigChange={handlePrimaryVideoConfigChange}
            onError={handleError}
            className="w-full h-full"
          />
        );

      case "stream-wall":
        if (!currentMode.streamWall) {
          return (
            <div className="flex items-center justify-center h-full bg-black text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 border border-slate-700 flex items-center justify-center mx-auto mb-4">
                  <Grid3X3 className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">Stream Wall Not Configured</h3>
                <p className="text-sm text-slate-600">Configure the stream wall in the admin dashboard</p>
              </div>
            </div>
          );
        }
        return (
          <StreamGrid
            layout={currentMode.streamWall.layoutTemplate}
            maxStreams={currentMode.streamWall.selectedStreams.length}
            allowResize={false}
            allowDragDrop={false}
            className="w-full h-full"
            onLayoutChange={(layout: GridLayout | LayoutTemplate) => {
              handleStreamWallConfigChange({ layoutTemplate: layout });
            }}
          />
        );

      default:
        return (
          <div className="flex items-center justify-center h-full bg-black text-slate-500">
            <div className="text-center">
              <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-untele/40" />
              <h3 className="text-base font-black uppercase tracking-widest text-slate-300 mb-1">Unknown Mode</h3>
              <p className="text-sm text-slate-600">{currentMode.mode}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={cn("relative flex flex-col", className)}>
      {/* Mode indicator */}
      {showModeIndicator && (
        <div className="absolute top-3 left-3 z-30">
          <div className="glass-dark flex items-center gap-2 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-slate-300 border border-slate-700/50">
            {(currentMode.mode === "primary" || currentMode.mode === "stream-intake") && <Monitor className="w-3.5 h-3.5 text-untele" />}
            {currentMode.mode === "scheduler" && <CalendarClock className="w-3.5 h-3.5 text-blue-400" />}
            {currentMode.mode === "stream-wall" && <Grid3X3 className="w-3.5 h-3.5 text-purple-400" />}
            {currentMode.mode === "offline" && <WifiOff className="w-3.5 h-3.5 text-red-400" />}
            {currentMode.mode === "music-video" && <Music className="w-3.5 h-3.5 text-orange-400" />}
            {currentMode.mode === "media-library" && <Library className="w-3.5 h-3.5 text-green-400" />}
            {(currentMode.mode === "primary" || currentMode.mode === "stream-intake") ? "Stream Intake" :
             currentMode.mode === "scheduler" ? "Scheduler" :
             currentMode.mode === "stream-wall" ? "Stream Wall" :
             currentMode.mode === "offline" ? "Offline" :
             currentMode.mode === "music-video" ? "Music Video" :
             currentMode.mode === "media-library" ? "Media Library" :
             currentMode.mode}
          </div>
        </div>
      )}

      {/* Mode switch (admin) */}
      {allowModeSwitch && (
        <div className="absolute top-3 right-3 z-30 flex gap-1">
          <button onClick={() => handleModeSwitch("stream-intake")}
            className={cn("p-2 rounded-lg transition-all text-sm",
              currentMode.mode === "stream-intake" || currentMode.mode === "primary"
                ? "bg-untele text-white shadow-[0_0_12px_theme(colors.untele/50%)]"
                : "glass-dark text-slate-400 hover:text-white border border-slate-700/50"
            )} title="Stream Intake">
            <Monitor className="w-4 h-4" />
          </button>
          <button onClick={() => handleModeSwitch("stream-wall")}
            className={cn("p-2 rounded-lg transition-all",
              currentMode.mode === "stream-wall"
                ? "bg-purple-600 text-white shadow-[0_0_12px_theme(colors.purple.600/50%)]"
                : "glass-dark text-slate-400 hover:text-white border border-slate-700/50"
            )} title="Stream Wall">
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button onClick={() => handleModeSwitch("offline")}
            className={cn("p-2 rounded-lg transition-all",
              currentMode.mode === "offline"
                ? "bg-red-700 text-white"
                : "glass-dark text-slate-400 hover:text-white border border-slate-700/50"
            )} title="Go Offline">
            <WifiOff className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* RM.tv floating controls for stream-wall mode */}
      {currentMode.mode === "stream-wall" && (
        <div className="absolute bottom-3 right-3 z-30 flex flex-col items-end gap-1.5">
          <div className="glass-dark flex items-center gap-2 px-3 py-1.5 border border-slate-700/50">
            <div className="flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-300">Auto Play by Schedule</span>
            </div>
            <button
              onClick={() => setAutoPlayBySchedule(!autoPlayBySchedule)}
              className={cn("relative inline-flex h-4 w-8 items-center rounded-full transition-colors",
                autoPlayBySchedule ? "bg-orange-500" : "bg-slate-700"
              )}
            >
              <span className={cn("inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform",
                autoPlayBySchedule ? "translate-x-4" : "translate-x-1"
              )} />
            </button>
          </div>
        </div>
      )}

      <div className="w-full h-full min-h-[400px]">{renderVideoDisplay()}</div>

      {currentMode.lastUpdated && (
        <div className="px-3 pt-1.5">
          <span className="text-[10px] text-slate-700">
            Updated {new Date(currentMode.lastUpdated).toLocaleTimeString()}
            {currentMode.updatedBy && <span className="ml-1">by {currentMode.updatedBy}</span>}
          </span>
        </div>
      )}
    </div>
  );
};

export const DEFAULT_PRIMARY_CONFIG: PrimaryVideoConfig = {
  streamUrl: process.env.NEXT_PUBLIC_DEFAULT_HLS_URL ?? "",
  title: "UnTelevised Live",
  autoplay: true,
  controls: true,
  muted: true,
};
