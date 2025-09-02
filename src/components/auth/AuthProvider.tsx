"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  Suspense,
} from "react";
import dynamic from "next/dynamic";
import { User } from "@/lib/db";

interface AuthContextType {
  user: User | null;
  stackUser: any;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

function AuthProviderInner({ children }: AuthProviderProps) {
  const stackUser = useStackUser();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    if (!stackUser) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      // Get access token from Stack Auth
      const accessToken = await stackUser.getAccessToken();
      if (!accessToken) {
        setUser(null);
        return;
      }

      // Sync user with our database
      const dbUser = await fetch("/api/auth/sync-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      }).then((res) => res.json());

      if (dbUser.success) {
        setUser(dbUser.user);
      } else {
        console.error("Failed to sync user:", dbUser.error);
        setUser(null);
      }
    } catch (error) {
      console.error("Error refreshing user:", error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, [stackUser]);

  const login = () => {
    stackUser?.signIn();
  };

  const logout = async () => {
    try {
      await stackUser?.signOut();
      setUser(null);
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const value: AuthContextType = {
    user,
    stackUser,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: AuthProviderProps) {
  return (
    <StackProvider app={stackClientApp}>
      <AuthProviderInner>{children}</AuthProviderInner>
    </StackProvider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Compatibility hook for existing code
export function useUser() {
  const { user, isLoading, isAuthenticated } = useAuth();

  return {
    state: {
      currentUser: user,
      isAuthenticated,
      isLoading,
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
