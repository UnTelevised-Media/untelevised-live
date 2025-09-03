"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

/**
 * Simple Authentication Provider
 *
 * This provides a basic authentication system for development and testing.
 * It uses localStorage for session persistence and hardcoded users for login.
 *
 * Features:
 * - Mock user authentication with predefined users
 * - Local session storage
 * - Role-based permissions
 * - User preferences management
 */

// Simple auth types
export interface User {
  id: string;
  username: string;
  displayName: string;
  role: "viewer" | "streamer" | "moderator" | "admin";
  permissions: string[];
  preferences: {
    theme?: string;
    chatNotifications?: boolean;
    streamNotifications?: boolean;
    autoplay?: boolean;
    defaultVolume?: number;
    preferredQuality?: string;
  };
  createdAt: Date;
  lastActiveAt: Date;
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface SimpleAuthProviderProps {
  children: ReactNode;
}

export const SimpleAuthProvider = ({ children }: SimpleAuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on mount
    const checkSession = async () => {
      try {
        const token = localStorage.getItem("auth-token");
        if (token) {
          // In a real app, validate the token with your backend
          // For now, create a mock user
          const mockUser: User = {
            id: "user_1",
            username: "viewer",
            displayName: "Viewer",
            role: "viewer",
            permissions: ["chat.send"],
            preferences: {
              theme: "dark",
              chatNotifications: true,
              streamNotifications: true,
              autoplay: true,
              defaultVolume: 0.7,
              preferredQuality: "auto",
            },
            createdAt: new Date("2024-01-01"),
            lastActiveAt: new Date(),
          };
          setUser(mockUser);
        }
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    checkSession();
  }, []);

  const login = async (
    username: string,
    password: string
  ): Promise<boolean> => {
    try {
      setIsLoading(true);

      // Simple login with predefined users for development
      if (username === "admin" && password === "admin") {
        const adminUser: User = {
          id: "admin_1",
          username: "admin",
          displayName: "Administrator",
          role: "admin",
          permissions: [
            "chat.send",
            "chat.moderate",
            "stream.manage",
            "stream.create",
            "user.ban",
            "user.timeout",
            "admin.access",
          ],
          preferences: {
            theme: "dark",
            chatNotifications: true,
            streamNotifications: true,
            autoplay: true,
            defaultVolume: 0.7,
            preferredQuality: "auto",
          },
          createdAt: new Date("2024-01-01"),
          lastActiveAt: new Date(),
        };

        setUser(adminUser);
        localStorage.setItem("auth-token", "admin_token_123");
        return true;
      } else if (username === "viewer" && password === "viewer") {
        const viewerUser: User = {
          id: "user_1",
          username: "viewer",
          displayName: "Viewer",
          role: "viewer",
          permissions: ["chat.send"],
          preferences: {
            theme: "dark",
            chatNotifications: true,
            streamNotifications: true,
            autoplay: true,
            defaultVolume: 0.7,
            preferredQuality: "auto",
          },
          createdAt: new Date("2024-01-01"),
          lastActiveAt: new Date(),
        };

        setUser(viewerUser);
        localStorage.setItem("auth-token", "user_token_123");
        return true;
      }

      return false;
    } catch (error) {
      console.error("Login failed:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("auth-token");
  };

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within a SimpleAuthProvider");
  }
  return context;
}
