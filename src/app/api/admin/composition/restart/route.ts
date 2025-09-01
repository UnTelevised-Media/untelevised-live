import { NextRequest, NextResponse } from 'next/server'
import { getCompositionEngine } from '@/lib/composition-engine'

// POST /api/admin/composition/restart - Restart composition engine
export async function POST() {
  try {
    const engine = getCompositionEngine()
    await engine.restart()

    const status = engine.getStatus()
    const outputUrl = engine.getOutputUrl()

    return NextResponse.json({
      success: true,
      message: 'Composition engine restarted successfully',
      status,
      outputUrl,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error restarting composition engine:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to restart composition engine',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
