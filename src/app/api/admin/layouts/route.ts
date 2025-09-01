import { NextRequest, NextResponse } from 'next/server'
import { videoModeManager } from '@/lib/video-mode-manager'
import { LayoutTemplate } from '@/types'

// GET /api/admin/layouts - Get all available layout templates
export async function GET() {
  try {
    const layouts = videoModeManager.getAvailableLayouts()
    
    return NextResponse.json({
      success: true,
      layouts,
      count: layouts.length,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error getting layouts:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get layout templates',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// POST /api/admin/layouts - Create a new layout template
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!body.name || typeof body.name !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'name is required and must be a string',
        },
        { status: 400 }
      )
    }

    if (!body.rows || typeof body.rows !== 'number' || body.rows < 1) {
      return NextResponse.json(
        {
          success: false,
          error: 'rows is required and must be a positive number',
        },
        { status: 400 }
      )
    }

    if (!body.cols || typeof body.cols !== 'number' || body.cols < 1) {
      return NextResponse.json(
        {
          success: false,
          error: 'cols is required and must be a positive number',
        },
        { status: 400 }
      )
    }

    if (!body.cells || !Array.isArray(body.cells)) {
      return NextResponse.json(
        {
          success: false,
          error: 'cells is required and must be an array',
        },
        { status: 400 }
      )
    }

    // Validate cells
    for (let i = 0; i < body.cells.length; i++) {
      const cell = body.cells[i]
      if (!cell.id || typeof cell.id !== 'string') {
        return NextResponse.json(
          {
            success: false,
            error: `Cell ${i} must have a valid id`,
          },
          { status: 400 }
        )
      }

      if (typeof cell.x !== 'number' || typeof cell.y !== 'number' ||
          typeof cell.width !== 'number' || typeof cell.height !== 'number') {
        return NextResponse.json(
          {
            success: false,
            error: `Cell ${i} must have valid numeric x, y, width, and height properties`,
          },
          { status: 400 }
        )
      }

      if (!cell.overlayPosition || typeof cell.overlayPosition !== 'string') {
        return NextResponse.json(
          {
            success: false,
            error: `Cell ${i} must have a valid overlayPosition`,
          },
          { status: 400 }
        )
      }
    }

    const templateData: Omit<LayoutTemplate, 'id'> = {
      name: body.name,
      rows: body.rows,
      cols: body.cols,
      cells: body.cells,
      previewImage: body.previewImage,
    }

    const newLayout = await videoModeManager.createLayout(templateData)

    return NextResponse.json({
      success: true,
      layout: newLayout,
      message: 'Layout template created successfully',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error creating layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create layout template',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
