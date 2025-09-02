# Fallback Assets for UnTelevised Live

This directory should contain the following fallback assets for when the main video stream is offline:

## Required Files

### 1. Background Video (`fallback-background.mp4`)
- **Purpose**: Looping background video displayed when no stream is available
- **Format**: MP4 (H.264 codec recommended)
- **Resolution**: 1920x1080 (1080p) or 1280x720 (720p)
- **Duration**: 30-60 seconds (will loop continuously)
- **Content**: Should be branded content, ambient visuals, or "please stand by" animation
- **File Size**: Keep under 10MB for fast loading

### 2. Overlay Image (`fallback-overlay.png`)
- **Purpose**: Semi-transparent overlay displayed on top of the background video
- **Format**: PNG with transparency support
- **Resolution**: 1920x1080 (1080p) or 1280x720 (720p)
- **Content**: Logo, "Stream Offline" message, or branded overlay
- **Transparency**: Should have transparent background with 70-90% opacity elements
- **File Size**: Keep under 2MB

## Usage

These assets are automatically used by the `OfflineFallback` component when:
- No stream URL is configured in Primary Video Mode
- The main video stream fails to load
- The stream goes offline or encounters errors

## Implementation Details

The fallback system:
1. Displays the background video in a continuous loop
2. Overlays the PNG image with high opacity (semi-transparent)
3. Shows playback controls for the background video
4. Provides a "Retry Connection" button to attempt reconnection
5. Only appears in Primary Video Display Mode (not Stream Wall Mode)

## File Paths

The component expects these files at:
- `/public/fallback-background.mp4`
- `/public/fallback-overlay.png`

You can customize these paths by modifying the `OfflineFallback` component props:
```tsx
<OfflineFallback
  backgroundVideoPath="/custom-background.mp4"
  overlayImagePath="/custom-overlay.png"
/>
```

## Testing

To test the fallback system:
1. Go to the admin dashboard (`/admin/video`)
2. Set the video mode to "Primary Video"
3. Leave the stream URL empty or enter an invalid URL
4. The fallback content should automatically display
5. Test the video controls and retry functionality
