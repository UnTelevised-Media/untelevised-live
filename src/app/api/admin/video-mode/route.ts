import { NextRequest, NextResponse } from 'next/server'
import { videoModeManager } from '@/lib/video-mode-manager'
import { VideoDisplayMode, VideoModeConfig } from '@/types'

// GET /api/admin/video-mode - Get current video mode configuration
export async function GET() {
  try {
    const currentMode = videoModeManager.getCurrentMode()
    
    return NextResponse.json({
      success: true,
      mode: currentMode,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error getting video mode:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get video mode configuration',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// PUT /api/admin/video-mode - Switch video mode
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { mode, ...config } = body

    if (!mode || !['primary', 'stream-wall'].includes(mode)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid video mode. Must be "primary" or "stream-wall"',
        },
        { status: 400 }
      )
    }

    await videoModeManager.switchMode(mode as VideoDisplayMode, config)
    const updatedMode = videoModeManager.getCurrentMode()

    return NextResponse.json({
      success: true,
      mode: updatedMode,
      message: `Successfully switched to ${mode} mode`,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error switching video mode:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to switch video mode',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/video-mode - Update current mode configuration
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const currentMode = videoModeManager.getCurrentMode()

    if (!currentMode) {
      return NextResponse.json(
        {
          success: false,
          error: 'No video mode is currently configured',
        },
        { status: 400 }
      )
    }

    // Update based on current mode
    if (currentMode.mode === 'primary' && body.primaryVideo) {
      await videoModeManager.updatePrimaryVideo(body.primaryVideo)
    } else if (currentMode.mode === 'stream-wall' && body.streamWall) {
      await videoModeManager.updateStreamWall(body.streamWall)
    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid configuration for current mode',
        },
        { status: 400 }
      )
    }

    const updatedMode = videoModeManager.getCurrentMode()

    return NextResponse.json({
      success: true,
      mode: updatedMode,
      message: 'Configuration updated successfully',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error updating video mode configuration:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update configuration',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
