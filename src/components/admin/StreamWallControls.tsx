"use client";

import { useState, useCallback } from "react";
import {
  StreamWallConfig,
  LayoutTemplate,
  Stream,
  OverlayConfig,
  OverlayPosition,
  AudioMixingMode,
} from "@/types";
import { cn } from "@/lib/utils";
import {
  Grid3X3,
  Layout,
  Eye,
  Palette,
  Settings,
  Check,
  Monitor,
  Users,
  Signal,
  Volume2,
  VolumeX,
  RotateCcw,
} from "lucide-react";

interface StreamWallControlsProps {
  config: StreamWallConfig;
  availableLayouts: LayoutTemplate[];
  availableStreams: Stream[];
  selectedStreams: string[];
  isEditing: boolean;
  onLayoutSelect: (layout: LayoutTemplate) => void;
  onStreamToggle: (streamId: string) => void;
  onChange: (updates: Partial<StreamWallConfig>) => void;
  className?: string;
}

const StreamWallControls = ({
  config,
  availableLayouts,
  availableStreams,
  selectedStreams,
  isEditing,
  onLayoutSelect,
  onStreamToggle,
  onChange,
  className,
}: StreamWallControlsProps) => {
  const [activeTab, setActiveTab] = useState<
    "layout" | "streams" | "overlays" | "composite"
  >("layout");

  const handleOverlayToggle = useCallback(() => {
    onChange({ showOverlays: !config.showOverlays });
  }, [onChange, config.showOverlays]);

  const handleOverlayConfigChange = useCallback(
    (updates: Partial<OverlayConfig>) => {
      onChange({
        overlayConfig: {
          ...config.overlayConfig,
          ...updates,
        },
      });
    },
    [config.overlayConfig, onChange]
  );

  const handleCompositeSettingsChange = useCallback(
    (updates: Partial<StreamWallConfig["compositeSettings"]>) => {
      onChange({
        compositeSettings: {
          ...config.compositeSettings,
          ...updates,
        },
      });
    },
    [config.compositeSettings, onChange]
  );

  const resetToDefaults = useCallback(() => {
    const defaultConfig: Partial<StreamWallConfig> = {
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
    onChange(defaultConfig);
  }, [onChange]);

  const tabs = [
    { id: "layout", label: "Layout", icon: Layout },
    { id: "streams", label: "Streams", icon: Monitor },
    { id: "overlays", label: "Overlays", icon: Palette },
    { id: "composite", label: "Output", icon: Settings },
  ] as const;

  return (
    <div className={cn("bg-dark-800 rounded-lg p-6", className)}>
      <div className="flex items-center mb-6">
        <Grid3X3 className="w-6 h-6 text-primary-500 mr-3" />
        <h3 className="text-lg font-semibold text-white">
          Stream Wall Configuration
        </h3>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6 bg-dark-700 rounded-lg p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-md transition-colors",
                activeTab === tab.id
                  ? "bg-primary-600 text-white"
                  : "text-gray-400 hover:text-white hover:bg-dark-600"
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="text-sm font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {/* Layout Tab */}
        {activeTab === "layout" && (
          <div>
            <h4 className="text-sm font-medium text-gray-300 mb-4">
              Choose Layout Template
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {availableLayouts.map((layout) => (
                <button
                  key={layout.id}
                  onClick={() => onLayoutSelect(layout)}
                  disabled={!isEditing}
                  className={cn(
                    "p-4 rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                    config.layoutTemplate.id === layout.id
                      ? "bg-primary-600 border-primary-500 text-white"
                      : "bg-dark-700 border-dark-600 text-gray-300 hover:border-primary-500"
                  )}
                >
                  <div className="aspect-video bg-dark-600 rounded mb-2 flex items-center justify-center">
                    <div
                      className={cn(
                        "grid gap-1 w-8 h-6",
                        layout.rows === 1 &&
                          layout.cols === 1 &&
                          "grid-cols-1 grid-rows-1",
                        layout.rows === 1 &&
                          layout.cols === 2 &&
                          "grid-cols-2 grid-rows-1",
                        layout.rows === 2 &&
                          layout.cols === 1 &&
                          "grid-cols-1 grid-rows-2",
                        layout.rows === 2 &&
                          layout.cols === 2 &&
                          "grid-cols-2 grid-rows-2",
                        layout.rows === 3 &&
                          layout.cols === 3 &&
                          "grid-cols-3 grid-rows-3"
                      )}
                    >
                      {Array.from({ length: layout.rows * layout.cols }).map(
                        (_, i) => (
                          <div key={i} className="bg-primary-400 rounded-sm" />
                        )
                      )}
                    </div>
                  </div>
                  <p className="text-sm font-medium">{layout.name}</p>
                  <p className="text-xs opacity-70">
                    {layout.rows}×{layout.cols}
                  </p>
                </button>
              ))}
            </div>

            <div className="mt-4 p-4 bg-dark-700 rounded-lg">
              <h5 className="text-sm font-medium text-white mb-2">
                Current Layout
              </h5>
              <p className="text-sm text-gray-300">
                {config.layoutTemplate.name}
              </p>
              <p className="text-xs text-gray-400">
                {config.layoutTemplate.rows}×{config.layoutTemplate.cols} grid
                with {config.layoutTemplate.cells.length} cells
              </p>
            </div>
          </div>
        )}

        {/* Streams Tab */}
        {activeTab === "streams" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-medium text-gray-300">
                Select Streams
              </h4>
              <span className="text-xs text-gray-400">
                {selectedStreams.length} of {availableStreams.length} selected
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {availableStreams.map((stream) => (
                <div
                  key={stream.id}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-lg border transition-colors",
                    selectedStreams.includes(stream.id)
                      ? "bg-primary-600/20 border-primary-500"
                      : "bg-dark-700 border-dark-600"
                  )}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={cn(
                        "w-3 h-3 rounded-full",
                        stream.status === "live" ? "bg-green-500" : "bg-red-500"
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium text-white">
                        {stream.title}
                      </p>
                      <p className="text-xs text-gray-400">
                        {stream.type.toUpperCase()} • {stream.status}
                        {stream.viewerCount &&
                          ` • ${stream.viewerCount.toLocaleString()} viewers`}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onStreamToggle(stream.id)}
                    disabled={!isEditing}
                    className={cn(
                      "px-3 py-1 rounded text-xs font-medium transition-colors disabled:opacity-50",
                      selectedStreams.includes(stream.id)
                        ? "bg-red-600 text-white hover:bg-red-700"
                        : "bg-primary-600 text-white hover:bg-primary-700"
                    )}
                  >
                    {selectedStreams.includes(stream.id) ? "Remove" : "Add"}
                  </button>
                </div>
              ))}
            </div>

            {availableStreams.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <Monitor className="w-12 h-12 mx-auto mb-2" />
                <p>No streams available</p>
              </div>
            )}
          </div>
        )}

        {/* Overlays Tab */}
        {activeTab === "overlays" && (
          <div className="space-y-6">
            {/* Show Overlays Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-300">
                  Show Stream Overlays
                </span>
              </div>
              <button
                onClick={handleOverlayToggle}
                disabled={!isEditing}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  config.showOverlays ? "bg-primary-600" : "bg-dark-600"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    config.showOverlays ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {config.showOverlays && (
              <>
                {/* Overlay Content */}
                <div>
                  <h5 className="text-sm font-medium text-gray-300 mb-3">
                    Display Information
                  </h5>
                  <div className="space-y-3">
                    {[
                      {
                        key: "showTitle",
                        label: "Stream Title",
                        icon: Monitor,
                      },
                      {
                        key: "showStreamerName",
                        label: "Streamer Name",
                        icon: Users,
                      },
                      {
                        key: "showViewerCount",
                        label: "Viewer Count",
                        icon: Eye,
                      },
                      {
                        key: "showStatus",
                        label: "Stream Status",
                        icon: Signal,
                      },
                    ].map(({ key, label, icon: Icon }) => (
                      <div
                        key={key}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center space-x-2">
                          <Icon className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-300">{label}</span>
                        </div>
                        <button
                          onClick={() =>
                            handleOverlayConfigChange({
                              [key]:
                                !config.overlayConfig[
                                  key as keyof OverlayConfig
                                ],
                            })
                          }
                          disabled={!isEditing}
                          className={cn(
                            "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                            config.overlayConfig[key as keyof OverlayConfig]
                              ? "bg-primary-600"
                              : "bg-dark-600"
                          )}
                        >
                          <span
                            className={cn(
                              "inline-block h-3 w-3 transform rounded-full bg-white transition-transform",
                              config.overlayConfig[key as keyof OverlayConfig]
                                ? "translate-x-5"
                                : "translate-x-1"
                            )}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Overlay Position */}
                <div>
                  <h5 className="text-sm font-medium text-gray-300 mb-3">
                    Overlay Position
                  </h5>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "top-left", label: "Top Left" },
                      { value: "top-right", label: "Top Right" },
                      { value: "center", label: "Center" },
                      { value: "bottom-left", label: "Bottom Left" },
                      { value: "bottom-right", label: "Bottom Right" },
                    ].map((position) => (
                      <button
                        key={position.value}
                        onClick={() =>
                          handleOverlayConfigChange({
                            position: position.value as OverlayPosition,
                          })
                        }
                        disabled={!isEditing}
                        className={cn(
                          "p-2 text-xs rounded border transition-colors disabled:opacity-50",
                          config.overlayConfig.position === position.value
                            ? "bg-primary-600 border-primary-500 text-white"
                            : "bg-dark-700 border-dark-600 text-gray-300 hover:border-primary-500"
                        )}
                      >
                        {position.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Overlay Style */}
                <div>
                  <h5 className="text-sm font-medium text-gray-300 mb-3">
                    Overlay Style
                  </h5>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">
                        Font Size
                      </label>
                      <input
                        type="range"
                        min="8"
                        max="24"
                        value={config.overlayConfig.style.fontSize}
                        onChange={(e) =>
                          handleOverlayConfigChange({
                            style: {
                              ...config.overlayConfig.style,
                              fontSize: parseInt(e.target.value),
                            },
                          })
                        }
                        disabled={!isEditing}
                        className="w-full"
                      />
                      <span className="text-xs text-gray-400">
                        {config.overlayConfig.style.fontSize}px
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-400 mb-1">
                        Opacity
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={config.overlayConfig.style.opacity}
                        onChange={(e) =>
                          handleOverlayConfigChange({
                            style: {
                              ...config.overlayConfig.style,
                              opacity: parseFloat(e.target.value),
                            },
                          })
                        }
                        disabled={!isEditing}
                        className="w-full"
                      />
                      <span className="text-xs text-gray-400">
                        {Math.round(config.overlayConfig.style.opacity * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Composite Tab */}
        {activeTab === "composite" && (
          <div className="space-y-6">
            <div>
              <h5 className="text-sm font-medium text-gray-300 mb-3">
                Output Settings
              </h5>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Resolution
                  </label>
                  <select
                    value={config.compositeSettings.outputResolution}
                    onChange={(e) =>
                      handleCompositeSettingsChange({
                        outputResolution: e.target.value,
                      })
                    }
                    disabled={!isEditing}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded text-white text-sm disabled:opacity-50"
                  >
                    <option value="1920x1080">1920×1080 (1080p)</option>
                    <option value="1280x720">1280×720 (720p)</option>
                    <option value="854x480">854×480 (480p)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Frame Rate
                  </label>
                  <select
                    value={config.compositeSettings.outputFps}
                    onChange={(e) =>
                      handleCompositeSettingsChange({
                        outputFps: parseInt(e.target.value),
                      })
                    }
                    disabled={!isEditing}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-600 rounded text-white text-sm disabled:opacity-50"
                  >
                    <option value={60}>60 FPS</option>
                    <option value={30}>30 FPS</option>
                    <option value={24}>24 FPS</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h5 className="text-sm font-medium text-gray-300 mb-3">
                Audio Settings
              </h5>
              <div className="space-y-3">
                {[
                  {
                    value: "single",
                    label: "Single Stream Audio",
                    desc: "Audio from one selected stream",
                  },
                  {
                    value: "mixed",
                    label: "Mixed Audio",
                    desc: "Combine audio from all streams",
                  },
                  {
                    value: "muted",
                    label: "No Audio",
                    desc: "Mute all audio output",
                  },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() =>
                      handleCompositeSettingsChange({
                        audioMixing: option.value as AudioMixingMode,
                      })
                    }
                    disabled={!isEditing}
                    className={cn(
                      "w-full p-3 text-left rounded-lg border transition-colors disabled:opacity-50",
                      config.compositeSettings.audioMixing === option.value
                        ? "bg-primary-600/20 border-primary-500"
                        : "bg-dark-700 border-dark-600 hover:border-primary-500"
                    )}
                  >
                    <div className="flex items-center space-x-2 mb-1">
                      {option.value === "muted" ? (
                        <VolumeX className="w-4 h-4 text-gray-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-gray-400" />
                      )}
                      <span className="text-sm font-medium text-white">
                        {option.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400">{option.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        {isEditing && (
          <div className="flex items-center justify-between pt-6 border-t border-dark-600">
            <button
              onClick={resetToDefaults}
              className="flex items-center space-x-2 px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </button>

            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <Check className="w-4 h-4 text-green-400" />
              <span>Changes will be saved automatically</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StreamWallControls;
