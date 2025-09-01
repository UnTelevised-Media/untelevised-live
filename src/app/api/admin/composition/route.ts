import { NextRequest, NextResponse } from 'next/server'
import { getCompositionEngine } from '@/lib/composition-engine'
import { LayoutTemplate, OverlayConfig, CompositeSettings } from '@/types'

// GET /api/admin/composition - Get composition engine status
export async function GET() {
  try {
    const engine = getCompositionEngine()
    const status = engine.getStatus()
    const outputUrl = engine.getOutputUrl()

    return NextResponse.json({
      success: true,
      status,
      outputUrl,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error getting composition engine status:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get composition engine status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// POST /api/admin/composition/start - Start composition engine
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { layout, streams, overlayConfig, compositeSettings } = body

    const engine = getCompositionEngine()

    // Configure the engine before starting
    if (layout) {
      await engine.updateLayout(layout as LayoutTemplate)
    }

    if (streams && typeof streams === 'object') {
      // Clear existing streams
      const currentStatus = engine.getStatus()
      
      // Assign new streams
      for (const [cellId, streamUrl] of Object.entries(streams)) {
        if (typeof streamUrl === 'string') {
          await engine.assignStream(cellId, streamUrl)
        }
      }
    }

    if (overlayConfig) {
      await engine.updateOverlays(overlayConfig as OverlayConfig)
    }

    if (compositeSettings) {
      await engine.updateCompositeSettings(compositeSettings as CompositeSettings)
    }

    // Start the engine
    await engine.start()

    const status = engine.getStatus()
    const outputUrl = engine.getOutputUrl()

    return NextResponse.json({
      success: true,
      message: 'Composition engine started successfully',
      status,
      outputUrl,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error starting composition engine:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to start composition engine',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/composition/stop - Stop composition engine
export async function DELETE() {
  try {
    const engine = getCompositionEngine()
    await engine.stop()

    return NextResponse.json({
      success: true,
      message: 'Composition engine stopped successfully',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error stopping composition engine:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to stop composition engine',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
