"use client";

import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
  useEffect,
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

      const updatedUser = { ...state.currentUser, ...action.payload };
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
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(userReducer, initialState);

  // Load user from token on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await loadUserFromToken();
      } catch (error) {
        console.error("Failed to initialize authentication:", error);
      }
    };

    initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setUser = (user: User | null) => {
    dispatch({ type: "SET_USER", payload: user });
  };

  const updateUser = (updates: Partial<User>) => {
    dispatch({ type: "UPDATE_USER", payload: updates });
  };

  const setAuthenticated = (authenticated: boolean) => {
    dispatch({ type: "SET_AUTHENTICATED", payload: authenticated });
  };

  const setLoading = (loading: boolean) => {
    dispatch({ type: "SET_LOADING", payload: loading });
  };

  const setError = (error: string | null) => {
    dispatch({ type: "SET_ERROR", payload: error });
  };

  const updatePreferences = (preferences: Partial<UserPreferences>) => {
    dispatch({ type: "UPDATE_PREFERENCES", payload: preferences });

    // Persist preferences to localStorage
    try {
      const currentPrefs = JSON.parse(
        localStorage.getItem("userPreferences") ?? "{}"
      );
      const newPrefs = { ...currentPrefs, ...preferences };
      localStorage.setItem("userPreferences", JSON.stringify(newPrefs));
    } catch (error) {
      console.warn("Failed to save preferences to localStorage:", error);
    }
  };

  const logout = async () => {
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
        const responseData = data as any as {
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
        };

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

        // Store the session token
        localStorage.setItem("authToken", responseData.sessionToken);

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
        const responseData = data as any as {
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
        };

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

  const handleAuthError = (error: any, context: string) => {
    console.error(`Authentication error in ${context}:`, error);

    // If it's a 401 error, clear the token and user state
    if (error?.status === 401 || error?.message?.includes("401")) {
      localStorage.removeItem("authToken");
      dispatch({ type: "LOGOUT" });
      setError("Your session has expired. Please log in again.");
    } else if (error?.status === 403) {
      setError("You don't have permission to perform this action.");
    } else {
      setError(`${context} failed. Please try again.`);
    }
  };

  const loadUserFromToken = async (): Promise<void> => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setLoading(false); // No token, so we're done loading
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/profile", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data: unknown = await response.json();
        if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
          const responseData = data as any as {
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
          };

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

          setUser(user);
        }
      } else if (response.status === 401) {
        // Token is invalid, remove it silently on initial load
        localStorage.removeItem("authToken");
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      // Only show error if it's not a token validation failure on initial load
      if (error instanceof Error && !error.message.includes("401")) {
        handleAuthError(error, "Loading user profile");
      }
      localStorage.removeItem("authToken");
    } finally {
      setLoading(false);
    }
  };

  const hasPermission = (permission: string): boolean => {
    if (!state.currentUser) {
      return false;
    }
    return state.currentUser.permissions.includes(permission as Permission);
  };

  const isModerator = (): boolean => {
    return state.currentUser?.role === "moderator" || isAdmin();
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
            const userData = (data as any as { user: any }).user;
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
