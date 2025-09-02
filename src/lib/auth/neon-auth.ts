import { db } from '@/lib/db'
import { users, userSessions } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomBytes } from 'crypto'
import type { AuthUser } from './jwt-validation'

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required')
}

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET environment variable is required')
}

export interface RegisterData {
  email: string
  username: string
  password: string
  displayName?: string
}

export interface LoginData {
  email: string
  password: string
}

export interface SessionData {
  id: string
  userId: string
  sessionToken: string
  expiresAt: Date
  isActive: boolean
}

export class NeonAuthService {
  private static readonly JWT_EXPIRES_IN = '7d'
  private static readonly SESSION_EXPIRES_IN = 7 * 24 * 60 * 60 * 1000 // 7 days in ms

  /**
   * Register a new user
   */
  static async register(data: RegisterData) {
    const { email, username, password, displayName } = data

    // Check if user already exists
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)

    if (existingUser.length > 0) {
      throw new Error('User with this email already exists')
    }

    // Check if username is taken
    const existingUsername = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1)

    if (existingUsername.length > 0) {
      throw new Error('Username is already taken')
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({
        email,
        username,
        displayName: displayName || username,
        passwordHash,
        role: 'viewer',
        permissions: [],
        emailVerified: false,
      })
      .returning()

    return newUser
  }

  /**
   * Login user and create session
   */
  static async login(data: LoginData) {
    const { email, password } = data

    // Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)

    if (!user) {
      throw new Error('Invalid email or password')
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash)
    if (!isValidPassword) {
      throw new Error('Invalid email or password')
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Account is deactivated')
    }

    // Create session
    const sessionToken = this.generateSessionToken()
    const expiresAt = new Date(Date.now() + this.SESSION_EXPIRES_IN)

    const [session] = await db
      .insert(userSessions)
      .values({
        userId: user.id,
        sessionToken,
        expiresAt,
        isActive: true,
      })
      .returning()

    // Update last login
    await db
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, user.id))

    // Generate JWT
    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role as AuthUser['role'],
      permissions: user.permissions || [],
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor((Date.now() + this.SESSION_EXPIRES_IN) / 1000),
    }

    const token = jwt.sign(authUser, process.env.JWT_SECRET!, {
      expiresIn: this.JWT_EXPIRES_IN,
    })

    return {
      user: authUser,
      token,
      sessionToken,
      expiresAt,
    }
  }

  /**
   * Validate session token
   */
  static async validateSession(sessionToken: string) {
    const [session] = await db
      .select({
        session: userSessions,
        user: users,
      })
      .from(userSessions)
      .innerJoin(users, eq(userSessions.userId, users.id))
      .where(
        and(
          eq(userSessions.sessionToken, sessionToken),
          eq(userSessions.isActive, true)
        )
      )
      .limit(1)

    if (!session) {
      return null
    }

    // Check if session is expired
    if (session.session.expiresAt < new Date()) {
      await this.invalidateSession(sessionToken)
      return null
    }

    // Update last activity
    await db
      .update(userSessions)
      .set({ lastActivityAt: new Date() })
      .where(eq(userSessions.sessionToken, sessionToken))

    return {
      user: session.user,
      session: session.session,
    }
  }

  /**
   * Logout user by invalidating session
   */
  static async logout(sessionToken: string) {
    await this.invalidateSession(sessionToken)
  }

  /**
   * Invalidate a session
   */
  static async invalidateSession(sessionToken: string) {
    await db
      .update(userSessions)
      .set({ isActive: false })
      .where(eq(userSessions.sessionToken, sessionToken))
  }

  /**
   * Generate a secure session token
   */
  private static generateSessionToken(): string {
    return randomBytes(32).toString('hex')
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId: string) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    return user || null
  }

  /**
   * Update user role (admin only)
   */
  static async updateUserRole(userId: string, role: AuthUser['role']) {
    const [updatedUser] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning()

    return updatedUser
  }

  /**
   * Update user permissions (admin only)
   */
  static async updateUserPermissions(userId: string, permissions: string[]) {
    const [updatedUser] = await db
      .update(users)
      .set({ permissions, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning()

    return updatedUser
  }
}
