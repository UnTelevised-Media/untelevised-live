import { NextRequest, NextResponse } from 'next/server'
import { videoModeManager } from '@/lib/video-mode-manager'
import { LayoutTemplate } from '@/types'

// GET /api/admin/layouts/[id] - Get a specific layout template
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const layouts = videoModeManager.getAvailableLayouts()
    const layout = layouts.find(l => l.id === params.id)

    if (!layout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout template not found',
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      layout,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error getting layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get layout template',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/layouts/[id] - Update a layout template
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const layouts = videoModeManager.getAvailableLayouts()
    const existingLayout = layouts.find(l => l.id === params.id)

    if (!existingLayout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout template not found',
        },
        { status: 404 }
      )
    }

    // Validate updates
    const updates: Partial<LayoutTemplate> = {}

    if (body.name !== undefined) {
      if (typeof body.name !== 'string') {
        return NextResponse.json(
          {
            success: false,
            error: 'name must be a string',
          },
          { status: 400 }
        )
      }
      updates.name = body.name
    }

    if (body.rows !== undefined) {
      if (typeof body.rows !== 'number' || body.rows < 1) {
        return NextResponse.json(
          {
            success: false,
            error: 'rows must be a positive number',
          },
          { status: 400 }
        )
      }
      updates.rows = body.rows
    }

    if (body.cols !== undefined) {
      if (typeof body.cols !== 'number' || body.cols < 1) {
        return NextResponse.json(
          {
            success: false,
            error: 'cols must be a positive number',
          },
          { status: 400 }
        )
      }
      updates.cols = body.cols
    }

    if (body.cells !== undefined) {
      if (!Array.isArray(body.cells)) {
        return NextResponse.json(
          {
            success: false,
            error: 'cells must be an array',
          },
          { status: 400 }
        )
      }
      updates.cells = body.cells
    }

    if (body.previewImage !== undefined) {
      if (typeof body.previewImage !== 'string') {
        return NextResponse.json(
          {
            success: false,
            error: 'previewImage must be a string',
          },
          { status: 400 }
        )
      }
      updates.previewImage = body.previewImage
    }

    await videoModeManager.updateLayout(params.id, updates)
    
    // Get updated layout
    const updatedLayouts = videoModeManager.getAvailableLayouts()
    const updatedLayout = updatedLayouts.find(l => l.id === params.id)

    return NextResponse.json({
      success: true,
      layout: updatedLayout,
      message: 'Layout template updated successfully',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error updating layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update layout template',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/layouts/[id] - Delete a layout template
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const layouts = videoModeManager.getAvailableLayouts()
    const layout = layouts.find(l => l.id === params.id)

    if (!layout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout template not found',
        },
        { status: 404 }
      )
    }

    await videoModeManager.deleteLayout(params.id)

    return NextResponse.json({
      success: true,
      message: 'Layout template deleted successfully',
      deletedLayout: layout,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error deleting layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete layout template',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
