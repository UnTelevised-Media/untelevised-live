"use client";

import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
  useEffect,
  useCallback,
  useState,
} from "react";
import { User, UserPreferences, Permission, UserRole } from "@/types";
import { isSuccessResponse, isErrorResponse } from "@/lib/validation/utils";

interface UserState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  preferences: UserPreferences;
}

type UserAction =
  | { type: "SET_USER"; payload: User | null }
  | { type: "UPDATE_USER"; payload: Partial<User> }
  | { type: "SET_AUTHENTICATED"; payload: boolean }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "UPDATE_PREFERENCES"; payload: Partial<UserPreferences> }
  | { type: "LOGOUT" };

// Response interfaces
interface LoginResponse {
  user: {
    id: string;
    username: string;
    displayName: string;
    email?: string;
    role: string;
    permissions: string[];
    isGuest: boolean;
    createdAt: string;
    lastActiveAt: string;
  };
  sessionToken: string;
}

interface UserResponse {
  user: {
    id: string;
    username: string;
    displayName: string;
    email?: string;
    role: string;
    permissions: string[];
    isGuest: boolean;
    createdAt: string;
    lastActiveAt: string;
  };
}

interface UpdateUserResponse {
  user: {
    role: string;
    permissions: string[];
    lastActiveAt: string;
  };
}

const defaultPreferences: UserPreferences = {
  theme: "dark",
  chatNotifications: true,
  streamNotifications: true,
  autoplay: true,
  defaultVolume: 0.7,
  preferredQuality: "auto",
};

const initialState: UserState = {
  currentUser: null,
  isAuthenticated: false,
  isLoading: true, // Start with loading true since we check for token on mount
  error: null,
  preferences: defaultPreferences,
};

function userReducer(state: UserState, action: UserAction): UserState {
  switch (action.type) {
    case "SET_USER":
      return {
        ...state,
        currentUser: action.payload,
        isAuthenticated: !!action.payload,
        preferences: action.payload?.preferences ?? state.preferences,
        error: null,
      };

    case "UPDATE_USER":
      if (!state.currentUser) {
        return state;
      }

      // Ensure date fields are properly converted to Date objects
      const payload = { ...action.payload };
      if (payload.createdAt && typeof payload.createdAt === "string") {
        payload.createdAt = new Date(payload.createdAt);
      }
      if (payload.lastActiveAt && typeof payload.lastActiveAt === "string") {
        payload.lastActiveAt = new Date(payload.lastActiveAt);
      }

      const updatedUser = { ...state.currentUser, ...payload };
      return {
        ...state,
        currentUser: updatedUser,
      };

    case "SET_AUTHENTICATED":
      return {
        ...state,
        isAuthenticated: action.payload,
      };

    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      };

    case "SET_ERROR":
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };

    case "UPDATE_PREFERENCES":
      const newPreferences = { ...state.preferences, ...action.payload };
      return {
        ...state,
        preferences: newPreferences,
        currentUser: state.currentUser
          ? {
              ...state.currentUser,
              preferences: newPreferences,
            }
          : null,
      };

    case "LOGOUT":
      console.log("🚪 LOGOUT action dispatched");
      return {
        ...initialState,
        preferences: state.preferences, // Keep preferences
      };

    default:
      return state;
  }
}

interface UserContextType {
  state: UserState;
  setUser: (user: User | null) => void;
  updateUser: (updates: Partial<User>) => void;
  setAuthenticated: (authenticated: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  login: (usernameOrEmail: string, password: string) => Promise<boolean>;
  register: (
    username: string,
    password: string,
    email?: string,
    displayName?: string
  ) => Promise<boolean>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  isModerator: () => boolean;
  isStreamer: () => boolean;
  isAdmin: () => boolean;
  updateUserRole: (userId: string, role: string) => Promise<boolean>;
  loadUserFromToken: () => Promise<void>;
  createGuestUser: (displayName?: string) => Promise<boolean>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(userReducer, initialState);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  const setUser = useCallback((user: User | null) => {
    dispatch({ type: "SET_USER", payload: user });
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    dispatch({ type: "UPDATE_USER", payload: updates });
  }, []);

  const setAuthenticated = useCallback((authenticated: boolean) => {
    dispatch({ type: "SET_AUTHENTICATED", payload: authenticated });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: "SET_LOADING", payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: "SET_ERROR", payload: error });
  }, []);

  const updatePreferences = (preferences: Partial<UserPreferences>) => {
    dispatch({ type: "UPDATE_PREFERENCES", payload: preferences });

    // Persist preferences to localStorage (browser only)
    if (typeof window !== "undefined") {
      try {
        const currentPrefs = JSON.parse(
          localStorage.getItem("userPreferences") ?? "{}"
        );
        const newPrefs = { ...currentPrefs, ...preferences };
        localStorage.setItem("userPreferences", JSON.stringify(newPrefs));
      } catch (error) {
        console.warn("Failed to save preferences to localStorage:", error);
      }
    }
  };

  const logout = async () => {
    console.log("🚪 Logout called");
    try {
      const token = localStorage.getItem("authToken");
      if (token) {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }
    } catch {
      console.warn("Logout API call failed");
    } finally {
      // Clear local storage
      localStorage.removeItem("authToken");
      localStorage.removeItem("userPreferences");
      dispatch({ type: "LOGOUT" });
    }
  };

  const login = async (
    usernameOrEmail: string,
    password: string
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: usernameOrEmail, password }),
      });

      const data: unknown = await response.json();

      if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
        const responseData = data as unknown as LoginResponse;

        const userData = responseData.user;
        const user: User = {
          id: userData.id,
          username: userData.username,
          displayName: userData.displayName,
          email: userData.email,
          avatar: undefined, // Not provided by backend yet
          role: userData.role as UserRole,
          permissions: userData.permissions as Permission[],
          preferences: {
            theme: "dark",
            chatNotifications: true,
            streamNotifications: true,
            autoplay: true,
            defaultVolume: 0.7,
            preferredQuality: "auto",
          },
          createdAt: new Date(userData.createdAt),
          lastActiveAt: new Date(userData.lastActiveAt),
        };

        // Store the session token (browser only)
        if (typeof window !== "undefined") {
          localStorage.setItem("authToken", responseData.sessionToken);
        }

        setUser(user);
        return true;
      } else {
        if (isErrorResponse(data)) {
          setError(data.error ?? "Login failed");
        } else {
          setError("Login failed");
        }
        return false;
      }
    } catch (error) {
      handleAuthError(error, "Login");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const register = async (
    username: string,
    password: string,
    email?: string,
    displayName?: string
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password, email, displayName }),
      });

      const data: unknown = await response.json();

      if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
        const responseData = data as unknown as LoginResponse;

        const userData = responseData.user;
        const user: User = {
          id: userData.id,
          username: userData.username,
          displayName: userData.displayName,
          email: userData.email,
          avatar: undefined,
          role: userData.role as UserRole,
          permissions: userData.permissions as Permission[],
          preferences: {
            theme: "dark",
            chatNotifications: true,
            streamNotifications: true,
            autoplay: true,
            defaultVolume: 0.7,
            preferredQuality: "auto",
          },
          createdAt: new Date(userData.createdAt),
          lastActiveAt: new Date(userData.lastActiveAt),
        };

        // Store the session token
        localStorage.setItem("authToken", responseData.sessionToken);

        setUser(user);
        return true;
      } else {
        if (isErrorResponse(data)) {
          setError(data.error ?? "Registration failed");
        } else {
          setError("Registration failed");
        }
        return false;
      }
    } catch (error) {
      handleAuthError(error, "Registration");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleAuthError = useCallback(
    (error: unknown, context: string) => {
      console.error(`Authentication error in ${context}:`, error);

      interface ErrorWithStatus {
        status?: number;
        message?: string;
      }

      const errorObj = error as ErrorWithStatus;

      // If it's a 401 error, clear the token and user state
      if (errorObj?.status === 401 || errorObj?.message?.includes("401")) {
        localStorage.removeItem("authToken");
        dispatch({ type: "LOGOUT" });
        setError("Your session has expired. Please log in again.");
      } else if (errorObj?.status === 403) {
        setError("You don't have permission to perform this action.");
      } else {
        setError(`${context} failed. Please try again.`);
      }
    },
    [setError]
  );

  const loadUserFromToken = useCallback(async (): Promise<void> => {
    if (typeof window === "undefined") { setLoading(false); return; }

    const token = localStorage.getItem("authToken");
    if (!token) { setUser(null); setAuthenticated(false); setLoading(false); return; }

    // ── Step 1: decode JWT locally for instant user data ─────────────────────
    // This sets the user immediately without waiting for a network call,
    // eliminating the race condition that caused premature redirects.
    try {
      const parts = token.split(".");
      if (parts.length === 3) {
        const pad = (s: string) => s + "=".repeat((4 - (s.length % 4)) % 4);
        const payload = JSON.parse(atob(pad(parts[1]!.replace(/-/g, "+").replace(/_/g, "/"))));
        if (typeof payload === "object" && payload !== null && payload.exp > Date.now() / 1000) {
          const immediateUser: User = {
            id: payload.sub as string,
            username: payload.username as string,
            displayName: payload.displayName as string,
            email: payload.email as string | undefined,
            avatar: payload.avatar as string | undefined,
            role: payload.role as UserRole,
            permissions: (payload.permissions ?? []) as Permission[],
            isGuest: payload.isGuest as boolean ?? false,
            preferences: defaultPreferences,
            createdAt: new Date((payload.iat as number) * 1000),
            lastActiveAt: new Date(),
          } as User;
          setUser(immediateUser);
          setLoading(false);
        } else {
          // Token is expired
          localStorage.removeItem("authToken");
          setUser(null);
          setAuthenticated(false);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Malformed token
      localStorage.removeItem("authToken");
      setUser(null);
      setAuthenticated(false);
      setLoading(false);
      return;
    }

    // ── Step 2: refresh from profile API in background ────────────────────────
    // Picks up any role/permission changes made server-side since the JWT was issued.
    // Only clears the token on 401 (genuinely invalid); ignores 404/500 so a
    // temporary server error never silently logs the user out.
    try {
      const response = await fetch("/api/auth/profile", {
        method: "GET",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });

      if (response.ok) {
        const data: unknown = await response.json();
        if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
          const responseData = data as unknown as UserResponse;
          const userData = responseData.user;
          const refreshedUser: User = {
            id: userData.id,
            username: userData.username,
            displayName: userData.displayName,
            email: userData.email,
            avatar: (userData as { avatar?: string }).avatar,
            role: userData.role as UserRole,
            permissions: userData.permissions as Permission[],
            preferences: defaultPreferences,
            createdAt: new Date(userData.createdAt),
            lastActiveAt: new Date(userData.lastActiveAt),
          } as User;
          setUser(refreshedUser);
        }
      } else if (response.status === 401) {
        // Genuinely invalid token — log out
        localStorage.removeItem("authToken");
        setUser(null);
        setAuthenticated(false);
      }
      // Any other status (404, 500, etc.) — keep the JWT-decoded user, don't log out
    } catch {
      // Network error — keep the JWT-decoded user, don't log out
    }
  }, [setUser, setLoading, setError, setAuthenticated]);

  // Create guest user when explicitly requested
  const createGuestUser = useCallback(
    async (displayName?: string): Promise<boolean> => {
      try {
        setLoading(true);
        setError(null);

        const guestDisplayName =
          displayName ?? `Guest${Math.floor(Math.random() * 10000)}`;

        const guestUser: User = {
          id: `guest_${Date.now()}`,
          username: `Guest${Math.floor(Math.random() * 10000)}`,
          displayName: guestDisplayName,
          email: undefined,
          avatar: undefined,
          role: "viewer",
          permissions: ["chat.send", "stream.view"],
          preferences: {
            theme: "dark",
            chatNotifications: true,
            streamNotifications: true,
            autoplay: true,
            defaultVolume: 0.7,
            preferredQuality: "auto",
          },
          createdAt: new Date(),
          lastActiveAt: new Date(),
        };

        setUser(guestUser);
        setAuthenticated(false); // Guest users are not authenticated
        return true;
      } catch (error) {
        console.error("Failed to create guest user:", error);
        setError("Failed to create guest session");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [setUser, setAuthenticated, setLoading, setError]
  );

  const hasPermission = (permission: string): boolean => {
    // Allow anonymous users to view streams
    if (!state.currentUser && permission === "stream.view") {
      return true;
    }

    if (!state.currentUser) {
      return false;
    }

    // Ensure permissions is an array and check if it includes the permission
    const userPermissions = Array.isArray(state.currentUser.permissions)
      ? state.currentUser.permissions
      : [];

    return userPermissions.includes(permission as Permission);
  };

  const isModerator = (): boolean => {
    const u = state.currentUser;
    if (!u) return false;
    return ["moderator", "admin", "owner"].includes(u.role) ||
      (u.permissions?.includes("chat.moderate") ?? false);
  };

  const isStreamer = (): boolean => {
    return state.currentUser?.role === "streamer" || isAdmin();
  };

  const isAdmin = (): boolean => {
    return state.currentUser?.role === "admin";
  };

  // Function to update user role (admin only)
  const updateUserRole = async (
    userId: string,
    role: string
  ): Promise<boolean> => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      return false;
    }

    try {
      const response = await fetch("/api/auth/profile?action=update-role", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, role }),
      });

      if (response.ok) {
        const data: unknown = await response.json();
        if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
          // If updating current user's role, update the state
          if (userId === state.currentUser?.id) {
            const responseData = data as unknown as UpdateUserResponse;
            const userData = responseData.user;
            const updatedUser: User = {
              ...state.currentUser,
              role: userData.role as UserRole,
              permissions: userData.permissions as Permission[],
              lastActiveAt: new Date(userData.lastActiveAt),
            };
            setUser(updatedUser);
          }
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error("Error updating user role:", error);
      return false;
    }
  };

  // Handle hydration
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Load user from token on mount (only after hydration)
  useEffect(() => {
    if (hasInitialized || !isHydrated) {
      return;
    }

    const initializeAuth = async () => {
      try {
        await loadUserFromToken();
        setHasInitialized(true);
      } catch (error) {
        console.error("Failed to initialize authentication:", error);
        // Still mark as initialized to prevent infinite loops
        setHasInitialized(true);
        setLoading(false);
      }
    };

    initializeAuth();
  }, [loadUserFromToken, hasInitialized, isHydrated, setLoading]);

  // Re-validate authentication when page becomes visible
  useEffect(() => {
    if (
      !isHydrated ||
      !hasInitialized ||
      typeof window === "undefined" ||
      typeof document === "undefined"
    ) {
      return;
    }

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        localStorage.getItem("authToken")
      ) {
        // Re-validate authentication when page becomes visible
        loadUserFromToken();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [loadUserFromToken, isHydrated, hasInitialized]);

  const value: UserContextType = {
    state,
    setUser,
    updateUser,
    setAuthenticated,
    setLoading,
    setError,
    updatePreferences,
    login,
    register,
    logout,
    hasPermission,
    isModerator,
    isStreamer,
    isAdmin,
    updateUserRole,
    loadUserFromToken,
    createGuestUser,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
