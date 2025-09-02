import {
  db,
  users,
  userSessions,
  type User,
  type NewUser,
  type NewUserSession,
} from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { AuthUser } from "@/lib/auth/jwt-validation";
import { NeonAuthService } from "@/lib/auth/neon-auth";

export class UserService {
  /**
   * Create or update user from Stack Auth data
   */
  static async syncUserFromStackAuth(stackUser: StackAuthUser): Promise<User> {
    try {
      // Check if user already exists
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.stackAuthId, stackUser.sub))
        .limit(1);

      if (existingUser.length > 0) {
        // Update existing user
        const updatedUser = await db
          .update(users)
          .set({
            email: stackUser.email,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(users.stackAuthId, stackUser.sub))
          .returning();

        return updatedUser[0];
      } else {
        // Create new user
        const newUser: NewUser = {
          stackAuthId: stackUser.sub,
          email: stackUser.email,
          displayName: stackUser.email.split("@")[0], // Default display name
          role: "user",
          permissions: [],
          preferences: {},
          isActive: true,
          lastLoginAt: new Date(),
        };

        const createdUser = await db.insert(users).values(newUser).returning();

        return createdUser[0];
      }
    } catch (error) {
      console.error("Error syncing user from Stack Auth:", error);
      throw new Error("Failed to sync user data");
    }
  }

  /**
   * Get user by Stack Auth ID
   */
  static async getUserByStackAuthId(stackAuthId: string): Promise<User | null> {
    try {
      const result = await db
        .select()
        .from(users)
        .where(eq(users.stackAuthId, stackAuthId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error("Error getting user by Stack Auth ID:", error);
      return null;
    }
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId: string): Promise<User | null> {
    try {
      const result = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error("Error getting user by ID:", error);
      return null;
    }
  }

  /**
   * Update user profile
   */
  static async updateUser(
    userId: string,
    updates: Partial<User>
  ): Promise<User | null> {
    try {
      const updatedUser = await db
        .update(users)
        .set({
          ...updates,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();

      return updatedUser.length > 0 ? updatedUser[0] : null;
    } catch (error) {
      console.error("Error updating user:", error);
      throw new Error("Failed to update user");
    }
  }

  /**
   * Update user preferences
   */
  static async updateUserPreferences(
    userId: string,
    preferences: any
  ): Promise<User | null> {
    try {
      const user = await this.getUserById(userId);
      if (!user) return null;

      const mergedPreferences = { ...user.preferences, ...preferences };

      return await this.updateUser(userId, { preferences: mergedPreferences });
    } catch (error) {
      console.error("Error updating user preferences:", error);
      throw new Error("Failed to update user preferences");
    }
  }

  /**
   * Create user session
   */
  static async createUserSession(
    userId: string,
    sessionToken: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

      const newSession: NewUserSession = {
        userId,
        sessionToken,
        ipAddress,
        userAgent,
        isActive: true,
        expiresAt,
      };

      await db.insert(userSessions).values(newSession);
    } catch (error) {
      console.error("Error creating user session:", error);
      throw new Error("Failed to create user session");
    }
  }

  /**
   * Invalidate user session
   */
  static async invalidateUserSession(sessionToken: string): Promise<void> {
    try {
      await db
        .update(userSessions)
        .set({ isActive: false })
        .where(eq(userSessions.sessionToken, sessionToken));
    } catch (error) {
      console.error("Error invalidating user session:", error);
      throw new Error("Failed to invalidate user session");
    }
  }

  /**
   * Get active user sessions
   */
  static async getActiveUserSessions(userId: string) {
    try {
      return await db
        .select()
        .from(userSessions)
        .where(
          and(eq(userSessions.userId, userId), eq(userSessions.isActive, true))
        );
    } catch (error) {
      console.error("Error getting active user sessions:", error);
      return [];
    }
  }

  /**
   * Check if user has permission
   */
  static async hasPermission(
    userId: string,
    permission: string
  ): Promise<boolean> {
    try {
      const user = await this.getUserById(userId);
      if (!user) return false;

      // Admin has all permissions
      if (user.role === "admin") return true;

      // Check specific permissions
      return user.permissions.includes(permission);
    } catch (error) {
      console.error("Error checking user permission:", error);
      return false;
    }
  }

  /**
   * Check if user is admin
   */
  static async isAdmin(userId: string): Promise<boolean> {
    try {
      const user = await this.getUserById(userId);
      return user?.role === "admin" || false;
    } catch (error) {
      console.error("Error checking if user is admin:", error);
      return false;
    }
  }

  /**
   * Check if user is moderator or admin
   */
  static async isModerator(userId: string): Promise<boolean> {
    try {
      const user = await this.getUserById(userId);
      return user?.role === "moderator" || user?.role === "admin" || false;
    } catch (error) {
      console.error("Error checking if user is moderator:", error);
      return false;
    }
  }

  /**
   * Get user from Stack Auth token and sync with database
   */
  static async getUserFromToken(token: string): Promise<User | null> {
    try {
      // Get user from Stack Auth
      const stackUser = await stackServerApp.getUser({ accessToken: token });
      if (!stackUser) return null;

      // Convert Stack Auth user to our StackAuthUser format
      const authUser: StackAuthUser = {
        sub: stackUser.id,
        email: stackUser.primaryEmail || "",
        email_verified: stackUser.primaryEmailVerified || false,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
        aud: process.env.NEXT_PUBLIC_STACK_PROJECT_ID!,
        iss: `https://api.stack-auth.com/api/v1/projects/${process.env.NEXT_PUBLIC_STACK_PROJECT_ID}`,
      };

      // Sync with our database
      return await this.syncUserFromStackAuth(authUser);
    } catch (error) {
      console.error("Error getting user from token:", error);
      return null;
    }
  }
}
