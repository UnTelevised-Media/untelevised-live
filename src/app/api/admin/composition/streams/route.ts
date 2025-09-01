import { NextRequest, NextResponse } from 'next/server'
import { getCompositionEngine } from '@/lib/composition-engine'

// POST /api/admin/composition/streams - Assign stream to cell
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { cellId, streamUrl } = body

    if (!cellId || typeof cellId !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'cellId is required and must be a string',
        },
        { status: 400 }
      )
    }

    if (!streamUrl || typeof streamUrl !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'streamUrl is required and must be a string',
        },
        { status: 400 }
      )
    }

    const engine = getCompositionEngine()
    await engine.assignStream(cellId, streamUrl)

    return NextResponse.json({
      success: true,
      message: `Stream assigned to cell ${cellId}`,
      cellId,
      streamUrl,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error assigning stream:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to assign stream',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/composition/streams - Remove stream from cell
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const cellId = searchParams.get('cellId')

    if (!cellId) {
      return NextResponse.json(
        {
          success: false,
          error: 'cellId query parameter is required',
        },
        { status: 400 }
      )
    }

    const engine = getCompositionEngine()
    await engine.removeStream(cellId)

    return NextResponse.json({
      success: true,
      message: `Stream removed from cell ${cellId}`,
      cellId,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error removing stream:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to remove stream',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
