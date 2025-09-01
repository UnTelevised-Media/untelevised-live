'use client'

import { useEffect, useRef, useState } from 'react'
import { Stream } from '@/types'
import { cn } from '@/lib/utils'
import { Play, AlertCircle } from 'lucide-react'

interface EmbedPlayerProps {
  stream: Stream
  className?: string
  autoplay?: boolean
  muted?: boolean
  onLoad?: () => void
  onError?: (error: string) => void
}

export function EmbedPlayer({
  stream,
  className,
  autoplay = true,
  muted = true,
  onLoad,
  onError,
}: EmbedPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    setIsLoading(true)
    setError(null)
    setIsReady(false)
  }, [stream.url])

  const handleLoad = () => {
    setIsLoading(false)
    setIsReady(true)
    onLoad?.()
  }

  const handleError = () => {
    const errorMessage = `Failed to load ${stream.type} stream`
    setError(errorMessage)
    setIsLoading(false)
    onError?.(errorMessage)
  }

  const getEmbedUrl = () => {
    let embedUrl = stream.url
    const url = new URL(embedUrl)

    // Add common parameters for better integration
    switch (stream.type) {
      case 'twitch':
        if (!url.searchParams.has('parent')) {
          url.searchParams.set('parent', window.location.hostname)
        }
        if (autoplay) url.searchParams.set('autoplay', 'true')
        if (muted) url.searchParams.set('muted', 'true')
        break

      case 'youtube':
        if (autoplay) url.searchParams.set('autoplay', '1')
        if (muted) url.searchParams.set('mute', '1')
        url.searchParams.set('controls', '1')
        url.searchParams.set('rel', '0')
        url.searchParams.set('modestbranding', '1')
        url.searchParams.set('iv_load_policy', '3')
        break

      case 'facebook':
        if (autoplay) url.searchParams.set('autoplay', 'true')
        if (muted) url.searchParams.set('muted', 'true')
        url.searchParams.set('show_text', 'false')
        break
    }

    return url.toString()
  }

  const getAllowedFeatures = () => {
    const features = [
      'accelerometer',
      'autoplay',
      'clipboard-write',
      'encrypted-media',
      'gyroscope',
      'picture-in-picture',
      'web-share',
    ]

    if (stream.type === 'twitch') {
      features.push('microphone', 'camera')
    }

    return features.join('; ')
  }

  if (error) {
    return (
      <div className={cn('flex items-center justify-center bg-dark-800 rounded-lg', className)}>
        <div className="text-center text-red-400 p-8">
          <AlertCircle className="w-12 h-12 mx-auto mb-4" />
          <p className="text-lg font-medium">Stream Unavailable</p>
          <p className="text-sm text-gray-400 mt-1">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md text-sm font-medium transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('relative bg-black rounded-lg overflow-hidden', className)}>
      {/* Loading state */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-dark-800 z-10">
          <div className="text-center">
            <div className="loading-spinner w-8 h-8 mx-auto mb-4" />
            <p className="text-sm text-gray-400">Loading {stream.type} stream...</p>
          </div>
        </div>
      )}

      {/* Stream info overlay */}
      <div className="absolute top-4 left-4 bg-black/70 rounded-lg px-3 py-2 z-20">
        <h3 className="text-sm font-medium text-white">{stream.title}</h3>
        {stream.metadata?.streamerName && (
          <p className="text-xs text-gray-300">{stream.metadata.streamerName}</p>
        )}
      </div>

      {/* Platform indicator */}
      <div className="absolute top-4 right-4 z-20">
        <div className="flex items-center space-x-2">
          {stream.status === 'live' && (
            <div className="bg-red-600 text-white px-2 py-1 rounded text-xs font-medium">
              LIVE
            </div>
          )}
          <div className="bg-black/70 text-white px-2 py-1 rounded text-xs font-medium capitalize">
            {stream.type}
          </div>
        </div>
      </div>

      {/* Iframe embed */}
      <iframe
        ref={iframeRef}
        src={getEmbedUrl()}
        className="w-full h-full border-0"
        allow={getAllowedFeatures()}
        allowFullScreen
        onLoad={handleLoad}
        onError={handleError}
        title={`${stream.title} - ${stream.type} stream`}
      />

      {/* Click overlay for interaction (some platforms require user interaction) */}
      {!isReady && !isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
          <button
            onClick={() => setIsReady(true)}
            className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg px-6 py-3 transition-colors"
          >
            <Play className="w-6 h-6" />
            <span className="font-medium">Start Stream</span>
          </button>
        </div>
      )}
    </div>
  )
}

// Platform-specific embed components for better control
export function TwitchEmbed({ stream, ...props }: EmbedPlayerProps) {
  return <EmbedPlayer {...props} stream={{ ...stream, type: 'twitch' }} />
}

export function YouTubeEmbed({ stream, ...props }: EmbedPlayerProps) {
  return <EmbedPlayer {...props} stream={{ ...stream, type: 'youtube' }} />
}

export function FacebookEmbed({ stream, ...props }: EmbedPlayerProps) {
  return <EmbedPlayer {...props} stream={{ ...stream, type: 'facebook' }} />
}
