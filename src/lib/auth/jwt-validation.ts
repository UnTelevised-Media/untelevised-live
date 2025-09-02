import { jwtVerify, createRemoteJWKSet } from 'jose'
import { NextRequest } from 'next/server'

if (!process.env.STACK_JWKS_URL) {
  throw new Error('STACK_JWKS_URL environment variable is required')
}

// Create JWKS instance for Stack Auth
const JWKS = createRemoteJWKSet(new URL(process.env.STACK_JWKS_URL))

export interface StackAuthUser {
  sub: string // Stack Auth user ID
  email: string
  email_verified: boolean
  iat: number
  exp: number
  aud: string
  iss: string
}

/**
 * Verify JWT token from Stack Auth using JWKS
 */
export async function verifyStackAuthToken(token: string): Promise<StackAuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://api.stack-auth.com/api/v1/projects/${process.env.NEXT_PUBLIC_STACK_PROJECT_ID}`,
      audience: process.env.NEXT_PUBLIC_STACK_PROJECT_ID,
    })

    return payload as StackAuthUser
  } catch (error) {
    console.error('JWT verification failed:', error)
    return null
  }
}

/**
 * Extract JWT token from Authorization header or cookies
 */
export function extractTokenFromRequest(request: NextRequest): string | null {
  // Try Authorization header first
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  // Try cookies as fallback
  const tokenCookie = request.cookies.get('stack-auth-token')
  if (tokenCookie) {
    return tokenCookie.value
  }

  return null
}

/**
 * Validate user authentication from request
 */
export async function validateUserFromRequest(request: NextRequest): Promise<StackAuthUser | null> {
  const token = extractTokenFromRequest(request)
  if (!token) {
    return null
  }

  return await verifyStackAuthToken(token)
}

/**
 * Check if user has required permissions
 */
export function hasPermission(user: StackAuthUser, requiredPermissions: string[]): boolean {
  // This would need to be enhanced based on how Stack Auth handles permissions
  // For now, we'll implement basic role-based checks
  return true // Placeholder - implement based on your permission system
}

/**
 * Check if user is admin
 */
export function isAdmin(user: StackAuthUser): boolean {
  // Implement admin check based on your user roles
  // This might involve checking the database for user role
  return false // Placeholder
}

/**
 * Check if user is moderator or admin
 */
export function isModerator(user: StackAuthUser): boolean {
  // Implement moderator check
  return false // Placeholder
}
