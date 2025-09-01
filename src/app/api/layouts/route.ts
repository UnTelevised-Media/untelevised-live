import { NextRequest, NextResponse } from 'next/server'
import { validateAuth, hasPermission } from '@/lib/auth'
import { GridLayout, GridCell } from '@/types'
import { calculateGridDimensions } from '@/lib/utils'

// In-memory storage for layouts (in production, use database)
const layouts = new Map<string, GridLayout>()

// Initialize with default layouts
const defaultLayouts: GridLayout[] = [
  {
    id: 'default-1x1',
    name: '1x1 Single View',
    rows: 1,
    cols: 1,
    cells: [
      {
        id: 'cell-0-0',
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        streamId: undefined,
        isActive: false,
      },
    ],
  },
  {
    id: 'default-2x2',
    name: '2x2 Quad View',
    rows: 2,
    cols: 2,
    cells: [
      { id: 'cell-0-0', x: 0, y: 0, width: 1, height: 1, streamId: undefined, isActive: false },
      { id: 'cell-1-0', x: 1, y: 0, width: 1, height: 1, streamId: undefined, isActive: false },
      { id: 'cell-0-1', x: 0, y: 1, width: 1, height: 1, streamId: undefined, isActive: false },
      { id: 'cell-1-1', x: 1, y: 1, width: 1, height: 1, streamId: undefined, isActive: false },
    ],
  },
  {
    id: 'default-3x3',
    name: '3x3 Grid View',
    rows: 3,
    cols: 3,
    cells: Array.from({ length: 9 }, (_, i) => ({
      id: `cell-${i % 3}-${Math.floor(i / 3)}`,
      x: i % 3,
      y: Math.floor(i / 3),
      width: 1,
      height: 1,
      streamId: undefined,
      isActive: false,
    })),
  },
]

// Initialize default layouts
defaultLayouts.forEach(layout => layouts.set(layout.id, layout))

// GET /api/layouts - Get all layouts
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const includeDefault = url.searchParams.get('includeDefault') !== 'false'
    
    let allLayouts = Array.from(layouts.values())
    
    if (!includeDefault) {
      allLayouts = allLayouts.filter(layout => !layout.id.startsWith('default-'))
    }

    return NextResponse.json({
      success: true,
      data: allLayouts,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error fetching layouts:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch layouts',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// POST /api/layouts - Create a new layout
export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const { name, rows, cols, cells } = body

    if (!name || !rows || !cols) {
      return NextResponse.json(
        {
          success: false,
          error: 'Name, rows, and cols are required',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Validate dimensions
    if (rows < 1 || rows > 10 || cols < 1 || cols > 10) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rows and columns must be between 1 and 10',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    const layoutId = `layout-${Date.now()}-${Math.random().toString(36).substring(2)}`
    
    // Generate cells if not provided
    let layoutCells: GridCell[]
    if (cells && Array.isArray(cells)) {
      layoutCells = cells
    } else {
      layoutCells = []
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          layoutCells.push({
            id: `cell-${x}-${y}`,
            x,
            y,
            width: 1,
            height: 1,
            streamId: undefined,
            isActive: false,
          })
        }
      }
    }

    const layout: GridLayout = {
      id: layoutId,
      name,
      rows,
      cols,
      cells: layoutCells,
    }

    layouts.set(layoutId, layout)

    // Log the action
    console.log(`Layout created by ${authResult.user.username}:`, layoutId)

    return NextResponse.json({
      success: true,
      data: layout,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error creating layout:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create layout',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// DELETE /api/layouts - Delete all custom layouts (admin only)
export async function DELETE(request: NextRequest) {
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

    // Check admin permissions
    if (authResult.user.role !== 'admin') {
      return NextResponse.json(
        {
          success: false,
          error: 'Admin access required',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    // Remove all custom layouts (keep defaults)
    const customLayouts = Array.from(layouts.keys()).filter(
      id => !id.startsWith('default-')
    )
    
    customLayouts.forEach(id => layouts.delete(id))

    // Log the action
    console.log(`All custom layouts deleted by ${authResult.user.username}`)

    return NextResponse.json({
      success: true,
      data: { deletedCount: customLayouts.length },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error deleting layouts:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete layouts',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}
