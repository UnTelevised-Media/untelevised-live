import { NextRequest, NextResponse } from 'next/server'
import { AuthService } from '@/lib/auth/auth-service'
import { z } from 'zod'

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  username: z.string().min(3, 'Username must be at least 3 characters').max(20, 'Username must be less than 20 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validationResult = registerSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json({
        success: false,
        message: 'Invalid input data',
        errors: validationResult.error.errors,
      }, { status: 400 })
    }

    const { email, username, password, displayName } = validationResult.data

    // Register user
    const result = await AuthService.register({
      email,
      username,
      password,
      displayName,
    })

    if (!result.success) {
      return NextResponse.json({
        success: false,
        message: result.message,
      }, { status: 400 })
    }

    // Set HTTP-only cookie with JWT token
    const response = NextResponse.json({
      success: true,
      message: result.message,
      user: {
        id: result.user!.id,
        email: result.user!.email,
        username: result.user!.username,
        displayName: result.user!.displayName,
        role: result.user!.role,
        avatar: result.user!.avatar,
        preferences: result.user!.preferences,
      },
    })

    // Set secure HTTP-only cookie
    response.cookies.set('auth-token', result.token!, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    return response
  } catch (error) {
    console.error('Registration API error:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
    }, { status: 500 })
  }
}
