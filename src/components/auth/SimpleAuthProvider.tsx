"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { User } from "@/lib/db";

interface AuthContextType {
  user: User | null;
  isGuest: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function SimpleAuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check for existing session on mount (non-blocking)
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    try {
      const response = await fetch("/api/auth/sync-user", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
        }
      }
    } catch (error) {
      // Silently fail - user remains in guest mode
      console.debug("No existing session found");
    }
  };

  const refreshUser = async () => {
    try {
      const response = await fetch("/api/auth/sync-user", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error refreshing user:", error);
      setUser(null);
    }
  };

  const login = () => {
    // Redirect to login page or open modal
    window.location.href = "/api/auth/login";
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const value: AuthContextType = {
    user,
    isGuest: !user,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within a SimpleAuthProvider");
  }
  return context;
}

// Compatibility hook for existing code
export function useUser() {
  const { user, isGuest, isAuthenticated } = useAuth();

  return {
    state: {
      currentUser: user,
      isAuthenticated,
      isLoading: false, // No loading states - always ready
      error: null,
      preferences: user?.preferences || {},
    },
    hasPermission: (permission: string) => {
      if (!user) return false;
      if (user.role === "admin") return true;
      return user.permissions.includes(permission);
    },
    isModerator: () =>
      user?.role === "moderator" || user?.role === "admin" || false,
    isStreamer: () =>
      user?.role === "streamer" || user?.role === "admin" || false,
    isAdmin: () => user?.role === "admin" || false,
  };
}
