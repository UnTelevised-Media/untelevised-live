"use client";

import { createContext, useContext, useReducer, ReactNode } from "react";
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
  isLoading: false,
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
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  isModerator: () => boolean;
  isStreamer: () => boolean;
  isAdmin: () => boolean;
  updateUserRole: (role: string) => Promise<boolean>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(userReducer, initialState);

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
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      console.warn("Logout API call failed");
    } finally {
      dispatch({ type: "LOGOUT" });
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data: unknown = await response.json();

      if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
        // Map the response to our User type
        const userData = (
          data as unknown as {
            user: {
              id: string;
              username: string;
              displayName?: string;
              email: string;
              avatar?: string;
              role: string;
              permissions?: string[];
              preferences?: unknown;
            };
          }
        ).user;
        const user: User = {
          id: userData.id,
          username: userData.username,
          displayName: userData.displayName ?? userData.username,
          email: userData.email,
          avatar: userData.avatar,
          role: userData.role as UserRole,
          permissions: (userData.permissions as Permission[]) ?? [],
          preferences: (userData.preferences as UserPreferences) ?? {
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
    } catch {
      setError("Network error occurred");
      return false;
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

  // Function to update user role (for admin self-assignment)
  const updateUserRole = async (role: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/auth/user", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ role }),
      });

      if (response.ok) {
        const data: unknown = await response.json();
        if (isSuccessResponse(data) && (data as { user?: unknown }).user) {
          setUser((data as unknown as { user: User }).user);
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
    logout,
    hasPermission,
    isModerator,
    isStreamer,
    isAdmin,
    updateUserRole,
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
