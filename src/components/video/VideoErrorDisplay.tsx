"use client";

import { useState } from "react";
import { AlertCircle, ExternalLink, RefreshCw, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Stream } from "@/types";
import { VideoError, videoErrorHandler } from "@/lib/video-error-handler";

interface VideoErrorDisplayProps {
  error: VideoError;
  stream: Stream;
  className?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  showDetails?: boolean;
}

export const VideoErrorDisplay = ({
  error,
  stream,
  className,
  onRetry,
  onDismiss,
  showDetails = false,
}: VideoErrorDisplayProps) => {
  const [showFullDetails, setShowFullDetails] = useState(showDetails);
  
  const userMessage = videoErrorHandler.generateUserMessage(error, stream);

  const handleAction = (action: "retry" | "external" | "reload", url?: string) => {
    switch (action) {
      case "retry":
        onRetry?.();
        break;
      case "external":
        if (url) {
          window.open(url, "_blank", "noopener,noreferrer");
        }
        break;
      case "reload":
        window.location.reload();
        break;
    }
  };

  const getErrorIcon = () => {
    switch (error.type) {
      case "platform_restriction":
        return "🚫";
      case "cors":
        return "🔒";
      case "authentication":
        return "🔐";
      case "network":
        return "🌐";
      case "timeout":
        return "⏱️";
      case "format":
        return "📹";
      default:
        return "⚠️";
    }
  };

  const getErrorColor = () => {
    switch (error.type) {
      case "platform_restriction":
      case "cors":
      case "authentication":
        return "text-yellow-400";
      case "network":
      case "timeout":
        return "text-blue-400";
      case "format":
        return "text-purple-400";
      default:
        return "text-red-400";
    }
  };

  return (
    <div
      className={cn(
        "flex items-center justify-center bg-slate-900",
        className
      )}
    >
      <div className="text-center p-8 max-w-md relative">
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="absolute top-2 right-2 p-1 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4 text-slate-400" />
          </button>
        )}

        <div className={cn("mb-4", getErrorColor())}>
          <div className="text-4xl mb-2">{getErrorIcon()}</div>
          <AlertCircle className="w-8 h-8 mx-auto" />
        </div>

        <h3 className="text-lg font-black uppercase tracking-widest text-white mb-2">
          {userMessage.title}
        </h3>

        {userMessage.message && (
          <p className="text-sm text-slate-300 mb-4">
            {userMessage.message}
          </p>
        )}

        {/* Action buttons */}
        <div className="flex flex-col space-y-3 mb-4">
          {userMessage.actions.map((action, index) => (
            <button
              key={index}
              onClick={() => handleAction(action.action, action.url)}
              className={cn(
                "flex items-center justify-center space-x-2 px-4 py-2 text-xs font-black uppercase tracking-widest transition-colors",
                action.action === "retry"
                  ? "bg-untele hover:bg-red-700"
                  : action.action === "external"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-slate-800 hover:bg-slate-700"
              )}
            >
              {action.action === "retry" && <RefreshCw className="w-4 h-4" />}
              {action.action === "external" && <ExternalLink className="w-4 h-4" />}
              <span>{action.label}</span>
            </button>
          ))}
        </div>

        {/* Suggestions */}
        {userMessage.suggestions.length > 0 && (
          <div className="text-xs text-slate-400 p-3 bg-slate-950 ">
            <div className="flex items-center space-x-2 mb-2">
              <Info className="w-3 h-3" />
              <span className="font-medium">Troubleshooting Tips:</span>
            </div>
            <ul className="text-left space-y-1">
              {userMessage.suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start space-x-1">
                  <span className="text-slate-500 mt-0.5">•</span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Technical details toggle */}
        <button
          onClick={() => setShowFullDetails(!showFullDetails)}
          className="mt-3 text-xs text-slate-500 hover:text-slate-400 transition-colors"
        >
          {showFullDetails ? "Hide" : "Show"} technical details
        </button>

        {/* Technical details */}
        {showFullDetails && (
          <div className="mt-3 text-xs text-slate-500 p-3 bg-black  text-left">
            <div className="space-y-1">
              <div><strong>Error Type:</strong> {error.type}</div>
              {error.code && <div><strong>Code:</strong> {error.code}</div>}
              <div><strong>Stream Type:</strong> {stream.type}</div>
              <div><strong>URL:</strong> <span className="break-all">{stream.url}</span></div>
              <div><strong>Time:</strong> {error.timestamp.toLocaleString()}</div>
              {error.details && (
                <div><strong>Details:</strong> {error.details}</div>
              )}
            </div>
          </div>
        )}

        {/* Stream info */}
        <div className="mt-4 pt-3 border-t border-slate-700">
          <div className="text-xs text-slate-500">
            <div className="font-medium text-slate-400">{stream.title}</div>
            {stream.metadata?.streamerName && (
              <div>{stream.metadata.streamerName}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Specialized error displays for different contexts
export const EmbedErrorDisplay = (props: Omit<VideoErrorDisplayProps, "error"> & {
  error: VideoError;
}) => {
  return <VideoErrorDisplay {...props} />;
};

export const HLSErrorDisplay = (props: Omit<VideoErrorDisplayProps, "error"> & {
  error: VideoError;
}) => {
  return <VideoErrorDisplay {...props} />;
};

export const FileErrorDisplay = (props: Omit<VideoErrorDisplayProps, "error"> & {
  error: VideoError;
}) => {
  return <VideoErrorDisplay {...props} />;
};
