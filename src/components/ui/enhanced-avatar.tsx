"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "./avatar";
import { cn } from "@/lib/utils";

interface EnhancedAvatarProps {
  src?: string | null;
  alt?: string;
  fallbackText?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  onImageError?: (error: Event) => void;
  showErrorIndicator?: boolean;
}

const sizeClasses = {
  sm: "w-6 h-6",
  md: "w-8 h-8",
  lg: "w-12 h-12",
  xl: "w-20 h-20",
};

const fallbackSizeClasses = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-xl",
};

export const EnhancedAvatar = React.forwardRef<
  HTMLDivElement,
  EnhancedAvatarProps
>(
  (
    {
      src,
      alt = "Avatar",
      fallbackText = "?",
      className,
      size = "md",
      onImageError,
      showErrorIndicator = false,
      ...props
    },
    ref
  ) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [cacheBuster, setCacheBuster] = useState<string>("");

    const handleImageError = (
      event: React.SyntheticEvent<HTMLImageElement, Event>
    ) => {
      setImageError(true);
      console.warn("Avatar image failed to load:", src);
      onImageError?.(event.nativeEvent);
    };

    const handleImageLoad = () => {
      setImageError(false);
      setImageLoaded(true);
    };

    // Set cache buster only on client side to avoid hydration mismatch
    useEffect(() => {
      setCacheBuster(Date.now().toString());
    }, []);

    // Generate cache-busting URL if src is provided (but not for data URLs)
    const imageUrl = src
      ? src.startsWith("data:")
        ? src
        : cacheBuster
          ? `${src}?t=${cacheBuster}`
          : src
      : undefined;

    return (
      <div className="relative" ref={ref} {...props}>
        <Avatar className={cn(sizeClasses[size], className)}>
          {imageUrl && !imageError && (
            <AvatarImage
              src={imageUrl}
              alt={alt}
              onError={handleImageError}
              onLoad={handleImageLoad}
            />
          )}
          <AvatarFallback
            className={cn(
              "bg-primary-600 text-white font-medium",
              fallbackSizeClasses[size],
              imageError && showErrorIndicator && "bg-red-500"
            )}
          >
            {fallbackText.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        {/* Error indicator */}
        {imageError && showErrorIndicator && (
          <div
            className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border border-white"
            title="Avatar image failed to load"
          />
        )}
      </div>
    );
  }
);

EnhancedAvatar.displayName = "EnhancedAvatar";
