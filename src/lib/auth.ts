import { NextRequest } from 'next/server'
import { User, Permission } from '@/types'

export interface AuthResult {
  success: boolean
  user?: User
  error?: string
}

// Mock authentication for development
// In production, this would validate JWT tokens, sessions, etc.
export async function validateAuth(request: NextRequest): Promise<AuthResult> {
  try {
    const authHeader = request.headers.get('Authorization')
    const token = authHeader?.replace('Bearer ', '')

    if (!token) {
      return {
        success: false,
        error: 'No authentication token provided',
      }
    }

    // Mock token validation
    // In production, verify JWT or validate session
    const user = await validateToken(token)
    
    if (!user) {
      return {
        success: false,
        error: 'Invalid or expired token',
      }
    }

    return {
      success: true,
      user,
    }
  } catch (error) {
    return {
      success: false,
      error: 'Authentication failed',
    }
  }
}

// Mock token validation
async function validateToken(token: string): Promise<User | null> {
  // In production, this would:
  // 1. Verify JWT signature
  // 2. Check token expiration
  // 3. Validate against database/cache
  // 4. Return user data

  // For development, create mock users based on token
  if (token.startsWith('admin_')) {
    return {
      id: 'admin_1',
      username: 'admin',
      displayName: 'Administrator',
      role: 'admin',
      permissions: [
        'chat.send',
        'chat.moderate',
        'stream.manage',
        'stream.create',
        'user.ban',
        'user.timeout',
        'admin.access',
      ],
      preferences: {
        theme: 'dark',
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: 'auto',
      },
      createdAt: new Date('2024-01-01'),
      lastActiveAt: new Date(),
    }
  }

  if (token.startsWith('mod_')) {
    return {
      id: 'mod_1',
      username: 'moderator',
      displayName: 'Moderator',
      role: 'moderator',
      permissions: [
        'chat.send',
        'chat.moderate',
        'stream.manage',
        'user.ban',
        'user.timeout',
      ],
      preferences: {
        theme: 'dark',
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: 'auto',
      },
      createdAt: new Date('2024-01-01'),
      lastActiveAt: new Date(),
    }
  }

  if (token.startsWith('streamer_')) {
    return {
      id: 'streamer_1',
      username: 'streamer',
      displayName: 'Content Creator',
      role: 'streamer',
      permissions: [
        'chat.send',
        'stream.create',
        'stream.manage',
      ],
      preferences: {
        theme: 'dark',
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: 'auto',
      },
      createdAt: new Date('2024-01-01'),
      lastActiveAt: new Date(),
    }
  }

  if (token.startsWith('user_')) {
    return {
      id: 'user_1',
      username: 'viewer',
      displayName: 'Viewer',
      role: 'viewer',
      permissions: ['chat.send'],
      preferences: {
        theme: 'dark',
        chatNotifications: true,
        streamNotifications: true,
        autoplay: true,
        defaultVolume: 0.7,
        preferredQuality: 'auto',
      },
      createdAt: new Date('2024-01-01'),
      lastActiveAt: new Date(),
    }
  }

  return null
}

export function hasPermission(user: User, permission: Permission): boolean {
  return user.permissions.includes(permission)
}

export function hasRole(user: User, role: User['role']): boolean {
  return user.role === role
}

export function isAdmin(user: User): boolean {
  return user.role === 'admin'
}

export function isModerator(user: User): boolean {
  return user.role === 'moderator' || user.role === 'admin'
}

export function isStreamer(user: User): boolean {
  return user.role === 'streamer' || user.role === 'admin'
}

// Rate limiting utilities
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 60000
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now()
  const windowStart = now - windowMs
  
  // Clean up old entries
  for (const [key, value] of rateLimitMap.entries()) {
    if (value.resetTime < now) {
      rateLimitMap.delete(key)
    }
  }

  const current = rateLimitMap.get(identifier)
  
  if (!current || current.resetTime < now) {
    // New window
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    })
    
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetTime: now + windowMs,
    }
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: current.resetTime,
    }
  }

  current.count++
  
  return {
    allowed: true,
    remaining: maxRequests - current.count,
    resetTime: current.resetTime,
  }
}

// API key validation for external integrations
export async function validateApiKey(apiKey: string): Promise<AuthResult> {
  // In production, validate against database
  if (apiKey === 'dev_api_key_123') {
    return {
      success: true,
      user: {
        id: 'api_user',
        username: 'api',
        displayName: 'API User',
        role: 'admin',
        permissions: [
          'stream.manage',
          'stream.create',
          'chat.moderate',
          'admin.access',
        ],
        preferences: {
          theme: 'dark',
          chatNotifications: false,
          streamNotifications: false,
          autoplay: false,
          defaultVolume: 0.7,
          preferredQuality: 'auto',
        },
        createdAt: new Date('2024-01-01'),
        lastActiveAt: new Date(),
      },
    }
  }

  return {
    success: false,
    error: 'Invalid API key',
  }
}
