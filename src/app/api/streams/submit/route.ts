import { NextRequest, NextResponse } from 'next/server'
import { StreamService } from '@/lib/services/stream-service'
import { validateUserFromRequest } from '@/lib/auth/jwt-validation'
import { UserService } from '@/lib/services/user-service'
import { z } from 'zod'

const submitStreamSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().optional(),
  url: z.string().url('Invalid URL'),
  type: z.enum(['hls', 'dash', 'rtmp', 'youtube', 'twitch']).optional(),
})

export async function POST(request: NextRequest) {
  try {
    // Validate authentication
    const stackUser = await validateUserFromRequest(request)
    if (!stackUser) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user from database
    const user = await UserService.getUserByStackAuthId(stackUser.sub)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validatedData = submitStreamSchema.parse(body)

    // Submit stream
    const submission = await StreamService.submitStream(user.id, validatedData)

    return NextResponse.json({
      success: true,
      submission,
      message: 'Stream submitted for review',
    })
  } catch (error) {
    console.error('Error submitting stream:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid input data',
          details: error.errors 
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to submit stream' 
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Validate authentication
    const stackUser = await validateUserFromRequest(request)
    if (!stackUser) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user from database
    const user = await UserService.getUserByStackAuthId(stackUser.sub)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Get user's submissions
    const submissions = await StreamService.getUserSubmissions(user.id)

    return NextResponse.json({
      success: true,
      submissions,
    })
  } catch (error) {
    console.error('Error getting user submissions:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get submissions' 
      },
      { status: 500 }
    )
  }
}
