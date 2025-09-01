import { NextRequest, NextResponse } from 'next/server'
import { validateAuth, hasPermission } from '@/lib/auth'
import { GridLayout } from '@/types'

// Import the layouts map from the main route
// In production, this would be in a shared database/cache
const layouts = new Map<string, GridLayout>()

interface RouteParams {
  params: {
    layoutId: string
  }
}

// GET /api/layouts/[layoutId] - Get a specific layout
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { layoutId } = params
    
    const layout = layouts.get(layoutId)

    if (!layout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: layout,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error fetching layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch layout',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// PUT /api/layouts/[layoutId] - Update a layout
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Validate authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required',
          timestamp: new Date(),
        },
        { status: 401 }
      )
    }

    // Check permissions
    if (!hasPermission(authResult.user, 'stream.manage')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    const { layoutId } = params
    const body = await request.json()

    // Prevent updating default layouts
    if (layoutId.startsWith('default-')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot modify default layouts',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    const existingLayout = layouts.get(layoutId)
    if (!existingLayout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    // Update layout properties
    const updatedLayout: GridLayout = {
      ...existingLayout,
      ...body,
      id: layoutId, // Prevent ID changes
    }

    // Validate the updated layout
    if (updatedLayout.rows < 1 || updatedLayout.rows > 10 || 
        updatedLayout.cols < 1 || updatedLayout.cols > 10) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rows and columns must be between 1 and 10',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    layouts.set(layoutId, updatedLayout)

    // Log the action
    console.log(`Layout ${layoutId} updated by ${authResult.user.username}`)

    return NextResponse.json({
      success: true,
      data: updatedLayout,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error updating layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update layout',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// DELETE /api/layouts/[layoutId] - Delete a layout
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Validate authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required',
          timestamp: new Date(),
        },
        { status: 401 }
      )
    }

    // Check permissions
    if (!hasPermission(authResult.user, 'stream.manage')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    const { layoutId } = params

    // Prevent deleting default layouts
    if (layoutId.startsWith('default-')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete default layouts',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    const layout = layouts.get(layoutId)
    if (!layout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    layouts.delete(layoutId)

    // Log the action
    console.log(`Layout ${layoutId} deleted by ${authResult.user.username}`)

    return NextResponse.json({
      success: true,
      data: { deletedLayoutId: layoutId },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error deleting layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete layout',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// PATCH /api/layouts/[layoutId] - Apply layout to streams
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    // Validate authentication
    const authResult = await validateAuth(request)
    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required',
          timestamp: new Date(),
        },
        { status: 401 }
      )
    }

    // Check permissions
    if (!hasPermission(authResult.user, 'stream.manage')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    const { layoutId } = params
    const body = await request.json()
    const { streamAssignments } = body

    const layout = layouts.get(layoutId)
    if (!layout) {
      return NextResponse.json(
        {
          success: false,
          error: 'Layout not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    // Apply stream assignments to layout cells
    if (streamAssignments && typeof streamAssignments === 'object') {
      const updatedCells = layout.cells.map(cell => {
        const assignment = streamAssignments[cell.id]
        return {
          ...cell,
          streamId: assignment?.streamId || cell.streamId,
          isActive: assignment?.isActive !== undefined ? assignment.isActive : cell.isActive,
        }
      })

      const updatedLayout = {
        ...layout,
        cells: updatedCells,
      }

      layouts.set(layoutId, updatedLayout)

      // Log the action
      console.log(`Layout ${layoutId} stream assignments updated by ${authResult.user.username}`)

      return NextResponse.json({
        success: true,
        data: updatedLayout,
        timestamp: new Date(),
      })
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Invalid stream assignments',
        timestamp: new Date(),
      },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error applying layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to apply layout',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}
