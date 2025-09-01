import { NextRequest, NextResponse } from 'next/server'
import { getR2Storage } from '@/lib/r2-storage'
import { validateAuth, hasPermission } from '@/lib/auth'
import { nanoid } from 'nanoid'

const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/mov', 'video/avi']
const ALLOWED_AUDIO_TYPES = ['audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a']

// POST /api/storage/upload - Upload files to R2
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

    // Check upload permissions
    if (!hasPermission(authResult.user, 'storage.upload')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date(),
        },
        { status: 403 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as string || 'general'
    const folder = formData.get('folder') as string || 'uploads'

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          error: 'No file provided',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES,
    ]

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: 'File type not allowed',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Generate unique filename
    const fileExtension = file.name.split('.').pop()
    const uniqueId = nanoid()
    const timestamp = new Date().toISOString().split('T')[0]
    const key = `${folder}/${timestamp}/${uniqueId}.${fileExtension}`

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to R2
    const r2Storage = getR2Storage()
    let uploadUrl: string

    if (type === 'image' && ALLOWED_IMAGE_TYPES.includes(file.type)) {
      uploadUrl = await r2Storage.uploadImage(key, buffer, file.type)
    } else if (type === 'video' && ALLOWED_VIDEO_TYPES.includes(file.type)) {
      uploadUrl = await r2Storage.uploadVideo(key, buffer, file.type)
    } else if (type === 'thumbnail' && ALLOWED_IMAGE_TYPES.includes(file.type)) {
      uploadUrl = await r2Storage.uploadThumbnail(key, buffer, file.type)
    } else {
      uploadUrl = await r2Storage.upload(key, buffer, {
        contentType: file.type,
        metadata: {
          originalName: file.name,
          uploadedBy: authResult.user.id,
          uploadedAt: new Date().toISOString(),
          type,
        },
      })
    }

    // Log the upload
    console.log(`File uploaded by ${authResult.user.username}:`, {
      key,
      size: file.size,
      type: file.type,
      url: uploadUrl,
    })

    return NextResponse.json({
      success: true,
      data: {
        key,
        url: uploadUrl,
        size: file.size,
        type: file.type,
        originalName: file.name,
        uploadedAt: new Date(),
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}

// GET /api/storage/upload - Get signed upload URL for direct uploads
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

    // Check upload permissions
    if (!hasPermission(authResult.user, 'storage.upload')) {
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
    const contentType = url.searchParams.get('contentType')
    const folder = url.searchParams.get('folder') || 'uploads'
    const filename = url.searchParams.get('filename')

    if (!contentType || !filename) {
      return NextResponse.json(
        {
          success: false,
          error: 'contentType and filename are required',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Validate content type
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES,
    ]

    if (!allowedTypes.includes(contentType)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Content type not allowed',
          timestamp: new Date(),
        },
        { status: 400 }
      )
    }

    // Generate unique key
    const fileExtension = filename.split('.').pop()
    const uniqueId = nanoid()
    const timestamp = new Date().toISOString().split('T')[0]
    const key = `${folder}/${timestamp}/${uniqueId}.${fileExtension}`

    // Generate signed upload URL
    const r2Storage = getR2Storage()
    const signedUrl = await r2Storage.getSignedUploadUrl(key, contentType, 3600) // 1 hour

    return NextResponse.json({
      success: true,
      data: {
        uploadUrl: signedUrl,
        key,
        publicUrl: r2Storage.getPublicUrl(key),
        expiresIn: 3600,
      },
      timestamp: new Date(),
    })
  } catch (error) {
    console.error('Signed URL generation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate upload URL',
        timestamp: new Date(),
      },
      { status: 500 }
    )
  }
}
