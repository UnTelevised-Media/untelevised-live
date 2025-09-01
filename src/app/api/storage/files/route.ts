import { NextRequest, NextResponse } from 'next/server'
import { getR2Storage } from '@/lib/r2-storage'
import { validateAuth, hasPermission } from '@/lib/auth'

// GET /api/storage/files - List files in storage
export async function GET(request: NextRequest) {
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

    // Check read permissions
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

    const url = new URL(request.url)
    const prefix = url.searchParams.get('prefix') || ''
    const maxKeys = parseInt(url.searchParams.get('limit') || '100')
    const folder = url.searchParams.get('folder')

    const r2Storage = getR2Storage()
    const searchPrefix = folder ? `${folder}/${prefix}` : prefix
    
    const files = await r2Storage.list(searchPrefix, maxKeys)

    // Enhance file data with public URLs
    const enhancedFiles = files.map(file => ({
      ...file,
      url: r2Storage.getPublicUrl(file.key),
      folder: file.key.split('/').slice(0, -1).join('/'),
      filename: file.key.split('/').pop(),
      type: getFileType(file.key),
    }))

    return NextResponse.json({
      success: true,
      data: {
        files: enhancedFiles,
        total: files.length,
        prefix: searchPrefix,
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('File listing error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list files',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// DELETE /api/storage/files - Delete multiple files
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

    const body = await request.json()
    const { keys } = body

    if (!keys || !Array.isArray(keys) || keys.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Keys array is required',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    if (keys.length > 100) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete more than 100 files at once',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    const r2Storage = getR2Storage()
    
    // Delete files in parallel
    const deleteResults = await Promise.allSettled(
      keys.map(async (key: string) => {
        await r2Storage.delete(key)
        return key
      })
    )

    const successful = deleteResults
      .filter(result => result.status === 'fulfilled')
      .map(result => (result as PromiseFulfilledResult<string>).value)

    const failed = deleteResults
      .filter(result => result.status === 'rejected')
      .map((result, index) => ({
        key: keys[index],
        error: (result as PromiseRejectedResult).reason.message,
      }))

    // Log the deletion
    console.log(`Files deleted by ${authResult.user.username}:`, {
      successful: successful.length,
      failed: failed.length,
      keys: successful,
    })

    return NextResponse.json({
      success: true,
      data: {
        deleted: successful,
        failed,
        totalDeleted: successful.length,
        totalFailed: failed.length,
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('File deletion error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete files',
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
