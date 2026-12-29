/**
 * Authentication API utilities
 * Handles authenticated API requests with automatic error handling
 */

export interface AuthApiError extends Error {
  status?: number;
  code?: string;
}

export interface AuthApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
}

// Create an authenticated API error
export function createAuthError(
  message: string,
  status?: number,
  code?: string
): AuthApiError {
  const error = new Error(message) as AuthApiError;
  error.status = status;
  error.code = code;
  return error;
}

// Get authentication headers
export function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem("authToken");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

// Authorization header only, for uploads and requests without a JSON body
export function getTokenHeader(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return !!localStorage.getItem("authToken");
}

// Clear authentication state
export function clearAuth(): void {
  localStorage.removeItem("authToken");
  localStorage.removeItem("userPreferences");
}

// Make an authenticated API request
export async function authApiRequest<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw createAuthError("No authentication token available", 401, "NO_TOKEN");
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...options.headers,
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Handle authentication errors
    if (response.status === 401) {
      clearAuth();
      throw createAuthError(
        "Authentication failed. Please log in again.",
        401,
        "AUTH_FAILED"
      );
    }

    if (response.status === 403) {
      throw createAuthError(
        "You don't have permission to perform this action.",
        403,
        "FORBIDDEN"
      );
    }

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

      try {
        const errorData = JSON.parse(errorText);
        if (errorData.error) {
          errorMessage = errorData.error;
        }
      } catch {
        // Use default error message if JSON parsing fails
      }

      throw createAuthError(errorMessage, response.status, "HTTP_ERROR");
    }

    const data: unknown = await response.json();
    const responseData = data as AuthApiResponse<T>;

    if (!responseData.success) {
      throw createAuthError(
        responseData.error ?? "API request failed",
        response.status,
        "API_ERROR"
      );
    }

    return responseData.data as T;
  } catch (error) {
    // Re-throw auth errors as-is
    if (error instanceof Error && (error as AuthApiError).status) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw createAuthError(
        "Network error. Please check your connection.",
        0,
        "NETWORK_ERROR"
      );
    }

    // Handle other errors
    throw createAuthError(
      error instanceof Error ? error.message : "Unknown error occurred",
      0,
      "UNKNOWN_ERROR"
    );
  }
}

// Convenience methods for different HTTP methods
export const authApi = {
  get: <T = unknown>(url: string, options?: RequestInit): Promise<T> =>
    authApiRequest<T>(url, { ...options, method: "GET" }),

  post: <T = unknown>(
    url: string,
    data?: unknown,
    options?: RequestInit
  ): Promise<T> =>
    authApiRequest<T>(url, {
      ...options,
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    }),

  put: <T = unknown>(
    url: string,
    data?: unknown,
    options?: RequestInit
  ): Promise<T> =>
    authApiRequest<T>(url, {
      ...options,
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    }),

  patch: <T = unknown>(
    url: string,
    data?: unknown,
    options?: RequestInit
  ): Promise<T> =>
    authApiRequest<T>(url, {
      ...options,
      method: "PATCH",
      body: data ? JSON.stringify(data) : undefined,
    }),

  delete: <T = unknown>(url: string, options?: RequestInit): Promise<T> =>
    authApiRequest<T>(url, { ...options, method: "DELETE" }),
};

// Handle authentication errors in components
export function handleAuthError(error: unknown): string {
  if (error && typeof error === "object") {
    const authError = error as AuthApiError;

    switch (authError.code) {
      case "NO_TOKEN":
      case "AUTH_FAILED":
        return "Your session has expired. Please log in again.";
      case "FORBIDDEN":
        return "You don't have permission to perform this action.";
      case "NETWORK_ERROR":
        return "Network error. Please check your connection and try again.";
      case "HTTP_ERROR":
      case "API_ERROR":
        return authError.message;
      default:
        return authError.message ?? "An unexpected error occurred.";
    }
  }

  return "An unexpected error occurred.";
}

// Check if an error is an authentication error that requires re-login
export function isAuthenticationError(error: unknown): boolean {
  if (error && typeof error === "object") {
    const authError = error as AuthApiError;
    return (
      authError.status === 401 ||
      authError.code === "NO_TOKEN" ||
      authError.code === "AUTH_FAILED"
    );
  }
  return false;
}

// Retry an API request with error handling
export async function retryAuthRequest<T>(
  requestFn: () => Promise<T>,
  maxRetries: number = 1
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await requestFn();
    } catch (error) {
      lastError = error;

      // Don't retry authentication errors
      if (isAuthenticationError(error)) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        throw error;
      }

      // Wait before retrying (exponential backoff)
      await new Promise((resolve) =>
        setTimeout(resolve, Math.pow(2, attempt) * 1000)
      );
    }
  }

  throw lastError;
}
