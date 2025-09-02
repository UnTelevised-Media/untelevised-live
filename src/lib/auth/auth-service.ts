import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db, users, userSessions, type User, type NewUser } from "@/lib/db";
import { nanoid } from "nanoid";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-key";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

export interface AuthResult {
  success: boolean;
  user?: User;
  token?: string;
  message?: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  displayName?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  static async verifyPassword(
    password: string,
    hashedPassword: string
  ): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static generateSessionToken(): string {
    return nanoid(32);
  }

  static generateJWT(userId: string, sessionToken: string): string {
    return jwt.sign(
      {
        userId,
        sessionToken,
        iat: Math.floor(Date.now() / 1000),
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
  }

  static verifyJWT(
    token: string
  ): { userId: string; sessionToken: string } | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return { userId: decoded.userId, sessionToken: decoded.sessionToken };
    } catch (error) {
      return null;
    }
  }

  static async register(data: RegisterData): Promise<AuthResult> {
    try {
      // Check if user already exists
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.email, data.email))
        .limit(1);

      if (existingUser.length > 0) {
        return {
          success: false,
          message: "User with this email already exists",
        };
      }

      // Check if username is taken
      if (data.username) {
        const existingUsername = await db
          .select()
          .from(users)
          .where(eq(users.username, data.username))
          .limit(1);

        if (existingUsername.length > 0) {
          return {
            success: false,
            message: "Username is already taken",
          };
        }
      }

      // Hash password
      const hashedPassword = await this.hashPassword(data.password);

      // Create user
      const newUser: NewUser = {
        stackAuthId: null, // Local auth, no Stack Auth ID
        email: data.email,
        username: data.username,
        displayName:
          data.displayName || data.username || data.email.split("@")[0],
        passwordHash: hashedPassword,
        role: "user",
        permissions: [],
        preferences: {},
        isActive: true,
        lastLoginAt: new Date(),
      };

      const [createdUser] = await db.insert(users).values(newUser).returning();

      // Create session
      const sessionToken = this.generateSessionToken();
      const jwtToken = this.generateJWT(createdUser.id, sessionToken);

      await db.insert(userSessions).values({
        userId: createdUser.id,
        sessionToken,
        isActive: true,
        lastActivityAt: new Date(),
        expiresAt: new Date(Date.now() + SESSION_DURATION),
      });

      return {
        success: true,
        user: createdUser,
        token: jwtToken,
        message: "Registration successful",
      };
    } catch (error) {
      console.error("Registration error:", error);
      return {
        success: false,
        message: "Registration failed. Please try again.",
      };
    }
  }

  static async login(data: LoginData): Promise<AuthResult> {
    try {
      // Find user by email
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, data.email))
        .limit(1);

      if (!user) {
        return {
          success: false,
          message: "Invalid email or password",
        };
      }

      if (!user.isActive) {
        return {
          success: false,
          message: "Account is deactivated",
        };
      }

      // Verify password
      if (!user.passwordHash) {
        return {
          success: false,
          message: "Invalid email or password",
        };
      }

      const isPasswordValid = await this.verifyPassword(
        data.password,
        user.passwordHash
      );
      if (!isPasswordValid) {
        return {
          success: false,
          message: "Invalid email or password",
        };
      }

      // Create session
      const sessionToken = this.generateSessionToken();
      const jwtToken = this.generateJWT(user.id, sessionToken);

      // Update last login
      await db
        .update(users)
        .set({ lastLoginAt: new Date() })
        .where(eq(users.id, user.id));

      // Create new session
      await db.insert(userSessions).values({
        userId: user.id,
        sessionToken,
        isActive: true,
        lastActivityAt: new Date(),
        expiresAt: new Date(Date.now() + SESSION_DURATION),
      });

      return {
        success: true,
        user,
        token: jwtToken,
        message: "Login successful",
      };
    } catch (error) {
      console.error("Login error:", error);
      return {
        success: false,
        message: "Login failed. Please try again.",
      };
    }
  }

  static async validateSession(token: string): Promise<User | null> {
    try {
      const decoded = this.verifyJWT(token);
      if (!decoded) return null;

      // Check if session exists and is active
      const [session] = await db
        .select()
        .from(userSessions)
        .where(eq(userSessions.sessionToken, decoded.sessionToken))
        .limit(1);

      if (!session || !session.isActive || session.expiresAt < new Date()) {
        return null;
      }

      // Get user
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);

      if (!user || !user.isActive) return null;

      // Update last activity
      await db
        .update(userSessions)
        .set({ lastActivityAt: new Date() })
        .where(eq(userSessions.sessionToken, decoded.sessionToken));

      return user;
    } catch (error) {
      console.error("Session validation error:", error);
      return null;
    }
  }

  static async logout(token: string): Promise<boolean> {
    try {
      const decoded = this.verifyJWT(token);
      if (!decoded) return false;

      // Deactivate session
      await db
        .update(userSessions)
        .set({ isActive: false })
        .where(eq(userSessions.sessionToken, decoded.sessionToken));

      return true;
    } catch (error) {
      console.error("Logout error:", error);
      return false;
    }
  }
}
