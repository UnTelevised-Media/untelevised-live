import { NextRequest, NextResponse } from 'next/server'
import { getR2Storage } from '@/lib/r2-storage'
import { validateAuth, hasPermission } from '@/lib/auth'

interface RouteParams {
  params: {
    key: string
  }
}

// GET /api/storage/files/[key] - Get file metadata or download file
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const url = new URL(request.url)
    const download = url.searchParams.get('download') === 'true'
    const signed = url.searchParams.get('signed') === 'true'
    
    // Decode the key (it may be URL encoded)
    const key = decodeURIComponent(params.key)

    const r2Storage = getR2Storage()

    if (download) {
      // Validate authentication for downloads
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

      if (!hasPermission(authResult.user, 'storage.read')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Insufficient permissions',
            timestamp: new Date(),
          },
          { status: 403 }
        )
      }

      // Download the file
      const fileData = await r2Storage.download(key)
      const metadata = await r2Storage.getMetadata(key)

      if (!metadata) {
        return NextResponse.json(
          {
            success: false,
            error: 'File not found',
            timestamp: new Date(),
          },
          { status: 404 }
        )
      }

      return new Response(fileData, {
        headers: {
          'Content-Type': metadata.contentType || 'application/octet-stream',
          'Content-Length': metadata.size.toString(),
          'Content-Disposition': `attachment; filename="${key.split('/').pop()}"`,
          'Cache-Control': 'public, max-age=31536000',
        },
      })
    }

    if (signed) {
      // Generate signed URL for temporary access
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

      if (!hasPermission(authResult.user, 'storage.read')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Insufficient permissions',
            timestamp: new Date(),
          },
          { status: 403 }
        )
      }

      const expiresIn = parseInt(url.searchParams.get('expires') || '3600')
      const signedUrl = await r2Storage.getSignedDownloadUrl(key, expiresIn)

      return NextResponse.json({
        success: true,
        data: {
          signedUrl,
          expiresIn,
          expiresAt: new Date(Date.now() + expiresIn * 1000),
        },
        timestamp: new Date(),
      })
    }

    // Get file metadata
    const metadata = await r2Storage.getMetadata(key)

    if (!metadata) {
      return NextResponse.json(
        {
          success: false,
          error: 'File not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        ...metadata,
        url: r2Storage.getPublicUrl(key),
        folder: key.split('/').slice(0, -1).join('/'),
        filename: key.split('/').pop(),
        type: getFileType(key),
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('File operation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'File operation failed',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// DELETE /api/storage/files/[key] - Delete a specific file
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

    // Check delete permissions
    if (!hasPermission(authResult.user, 'storage.delete')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    // Decode the key
    const key = decodeURIComponent(params.key)

    const r2Storage = getR2Storage()

    // Check if file exists
    const exists = await r2Storage.exists(key)
    if (!exists) {
      return NextResponse.json(
        {
          success: false,
          error: 'File not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    // Delete the file
    await r2Storage.delete(key)

    // Log the deletion
    console.log(`File deleted by ${authResult.user.username}:`, key)

    return NextResponse.json({
      success: true,
      data: {
        deletedKey: key,
        deletedAt: new Date(),
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('File deletion error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete file',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// PUT /api/storage/files/[key] - Copy or move file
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

    // Check manage permissions
    if (!hasPermission(authResult.user, 'storage.manage')) {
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
    const { action, destinationKey } = body

    if (!action || !destinationKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'Action and destinationKey are required',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Decode the source key
    const sourceKey = decodeURIComponent(params.key)

    const r2Storage = getR2Storage()

    // Check if source file exists
    const exists = await r2Storage.exists(sourceKey)
    if (!exists) {
      return NextResponse.json(
        {
          success: false,
          error: 'Source file not found',
          timestamp: new Date(),
        },
        { status: 404 }
      )
    }

    let result: any = {}

    switch (action) {
      case 'copy':
        await r2Storage.copyObject(sourceKey, destinationKey)
        result = {
          action: 'copy',
          sourceKey,
          destinationKey,
          sourceUrl: r2Storage.getPublicUrl(sourceKey),
          destinationUrl: r2Storage.getPublicUrl(destinationKey),
        }
        break

      case 'move':
        await r2Storage.copyObject(sourceKey, destinationKey)
        await r2Storage.delete(sourceKey)
        result = {
          action: 'move',
          sourceKey,
          destinationKey,
          destinationUrl: r2Storage.getPublicUrl(destinationKey),
        }
        break

      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid action. Use "copy" or "move"',
            timestamp: new Date(),
          },
          { status: 400 }
        )
    }

    // Log the operation
    console.log(`File ${action} by ${authResult.user.username}:`, {
      sourceKey,
      destinationKey,
    })

    return NextResponse.json({
      success: true,
      data: result,
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('File operation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'File operation failed',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

function getFileType(key: string): string {
  const extension = key.split('.').pop()?.toLowerCase()
  
  if (!extension) return 'unknown'
  
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp']
  const videoExtensions = ['mp4', 'webm', 'mov', 'avi', 'mkv', 'flv', 'm4v']
  const audioExtensions = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac']
  const documentExtensions = ['pdf', 'doc', 'docx', 'txt', 'rtf']
  
  if (imageExtensions.includes(extension)) return 'image'
  if (videoExtensions.includes(extension)) return 'video'
  if (audioExtensions.includes(extension)) return 'audio'
  if (documentExtensions.includes(extension)) return 'document'
  
  return 'other'
}
