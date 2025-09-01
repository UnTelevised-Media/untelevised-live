import { NextRequest, NextResponse } from 'next/server'
import { StreamManager, checkStreamHealth } from '@/lib/stream-utils'
import { validateAuth, hasPermission } from '@/lib/auth'

// GET /api/streams/health - Check health of all streams
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const streamId = url.searchParams.get('streamId')
    const includeDetails = url.searchParams.get('details') === 'true'

    const streamManager = StreamManager.getInstance()
    
    if (streamId) {
      // Check health of specific stream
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

      const health = await checkStreamHealth(stream)
      
      return NextResponse.json({
        success: true,
        data: {
          streamId,
          health,
          stream: includeDetails ? stream : undefined,
        },
        timestamp: new Date(),
      })
    }

    // Check health of all streams
    const streams = streamManager.getAllStreams()
    const healthChecks = await Promise.all(
      streams.map(async (stream) => {
        const health = await checkStreamHealth(stream)
        return {
          streamId: stream.id,
          title: stream.title,
          type: stream.type,
          status: stream.status,
          health,
          stream: includeDetails ? stream : undefined,
        }
      })
    )

    // Calculate overall health statistics
    const healthyStreams = healthChecks.filter(check => check.health.isHealthy).length
    const unhealthyStreams = healthChecks.filter(check => !check.health.isHealthy).length
    const averageLatency = healthChecks
      .filter(check => check.health.latency)
      .reduce((sum, check) => sum + (check.health.latency || 0), 0) / 
      healthChecks.filter(check => check.health.latency).length || 0

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalStreams: streams.length,
          healthyStreams,
          unhealthyStreams,
          averageLatency: Math.round(averageLatency),
        },
        streams: healthChecks,
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error checking stream health:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to check stream health',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// POST /api/streams/health - Force health check and update stream status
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
    const { streamId, updateStatus = true } = body

    const streamManager = StreamManager.getInstance()
    
    if (streamId) {
      // Force health check for specific stream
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

      const health = await checkStreamHealth(stream)
      
      // Update stream status based on health check
      if (updateStatus) {
        const newStatus = health.isHealthy ? 'live' : 'error'
        if (stream.status !== newStatus) {
          await streamManager.updateStreamStatus(streamId, newStatus)
        }
      }

      // Log the action
      console.log(`Health check forced by ${authResult.user.username} for stream ${streamId}`)

      return NextResponse.json({
        success: true,
        data: {
          streamId,
          health,
          statusUpdated: updateStatus,
        },
        timestamp: new Date(),
      })
    }

    // Force health check for all streams
    const streams = streamManager.getAllStreams()
    const results = []

    for (const stream of streams) {
      const health = await checkStreamHealth(stream)
      
      // Update stream status based on health check
      if (updateStatus) {
        const newStatus = health.isHealthy ? 'live' : 'error'
        if (stream.status !== newStatus) {
          await streamManager.updateStreamStatus(stream.id, newStatus)
        }
      }

      results.push({
        streamId: stream.id,
        health,
        statusUpdated: updateStatus,
      })
    }

    // Log the action
    console.log(`Health check forced by ${authResult.user.username} for all streams`)

    return NextResponse.json({
      success: true,
      data: {
        totalStreams: streams.length,
        results,
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Error forcing health check:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to force health check',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}
