import { NextRequest, NextResponse } from 'next/server'
import { StreamManager } from '@/lib/stream-utils'
import { validateAuth, hasPermission } from '@/lib/auth'

interface RouteParams {
  params: {
    streamId: string
  }
}

// GET /api/streams/[streamId] - Get a specific stream
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { streamId } = params
    
    const streamManager = StreamManager.getInstance()
    const stream = streamManager.getStream(streamId)

    if (!stream) {
      return NextResponse.json(
        {
          success: false,
          error: 'Stream not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: stream,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error fetching stream:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch stream',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// PUT /api/streams/[streamId] - Update a stream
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

    const { streamId } = params
    const body = await request.json()

    const streamManager = StreamManager.getInstance()
    const existingStream = streamManager.getStream(streamId)

    if (!existingStream) {
      return NextResponse.json(
        {
          success: false,
          error: 'Stream not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    // Update stream properties
    const updatedStream = {
      ...existingStream,
      ...body,
      id: streamId, // Prevent ID changes
      updatedAt: new Date(),
    }

    // Validate the updated stream
    if (body.url && typeof body.url !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid URL format',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Update the stream in the manager
    streamManager.updateStream(streamId, updatedStream)

    // Log the action
    console.log(`Stream ${streamId} updated by ${authResult.user.username}`)

    return NextResponse.json({
      success: true,
      data: updatedStream,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error updating stream:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update stream',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// DELETE /api/streams/[streamId] - Delete a stream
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

    const { streamId } = params

    const streamManager = StreamManager.getInstance()
    const stream = streamManager.getStream(streamId)

    if (!stream) {
      return NextResponse.json(
        {
          success: false,
          error: 'Stream not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    // Remove the stream
    streamManager.removeStream(streamId)

    // Log the action
    console.log(`Stream ${streamId} deleted by ${authResult.user.username}`)

    return NextResponse.json({
      success: true,
      data: { deletedStreamId: streamId },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error deleting stream:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete stream',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// PATCH /api/streams/[streamId] - Partial update (status, metadata, etc.)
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

    const { streamId } = params
    const body = await request.json()

    const streamManager = StreamManager.getInstance()
    const existingStream = streamManager.getStream(streamId)

    if (!existingStream) {
      return NextResponse.json(
        {
          success: false,
          error: 'Stream not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    // Apply partial updates
    const updates = { ...body }
    delete updates.id // Prevent ID changes
    
    // Handle status updates
    if (updates.status) {
      await streamManager.updateStreamStatus(streamId, updates.status)
    }

    // Update other properties
    const updatedStream = {
      ...existingStream,
      ...updates,
      updatedAt: new Date(),
    }

    streamManager.updateStream(streamId, updatedStream)

    // Log the action
    console.log(`Stream ${streamId} patched by ${authResult.user.username}:`, Object.keys(updates))

    return NextResponse.json({
      success: true,
      data: updatedStream,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error patching stream:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to patch stream',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}
