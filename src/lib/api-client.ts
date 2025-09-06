import {
  Stream,
  GridLayout,
  ApiResponse,
  PaginatedResponse,
  StreamHealthStatus,
  ChatMessage,
  User,
  ChatRoomSettings,
  LayoutCell,
} from "@/types";
import { isApiResponse, isErrorResponse } from "@/lib/validation/utils";

// Additional types for API client
interface ModerationData {
  stats: {
    totalStreams: number;
    liveStreams: number;
    offlineStreams: number;
    errorStreams: number;
    totalViewers: number;
    streamsByType: Record<string, number>;
  };
  recentActivity: Array<{
    id: string;
    type: string;
    message: string;
    timestamp: Date;
    user: string;
  }>;
  streams: Array<
    Stream & {
      moderationFlags: string[];
      lastModerated: Date | null;
    }
  >;
}

export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = "") {
    this.baseUrl = baseUrl;
  }

  setToken(token: string) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}/api${endpoint}`;

    const headers = new Headers({
      "Content-Type": "application/json",
    });

    // Add any additional headers from options
    if (options.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((value, key) => headers.set(key, value));
      } else if (Array.isArray(options.headers)) {
        options.headers.forEach(([key, value]) => headers.set(key, value));
      } else {
        Object.entries(options.headers).forEach(([key, value]) => {
          if (value) {
            headers.set(key, value);
          }
        });
      }
    }

    if (this.token) {
      headers.set("Authorization", `Bearer ${this.token}`);
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        if (isErrorResponse(data)) {
          throw new Error(data.error ?? `HTTP ${response.status}`);
        }
        throw new Error(`HTTP ${response.status}`);
      }

      // Type guard to ensure we return a properly typed ApiResponse
      if (isApiResponse(data)) {
        return data as ApiResponse<T>;
      }

      throw new Error("Invalid API response format");
    } catch (error) {
      console.error("API request failed:", error);
      throw error;
    }
  }

  // Stream management methods
  async getStreams(params?: {
    status?: string;
    type?: string;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResponse<Stream>> {
    const searchParams = new URLSearchParams();
    if (params?.status) {
      searchParams.set("status", params.status);
    }
    if (params?.type) {
      searchParams.set("type", params.type);
    }
    if (params?.limit) {
      searchParams.set("limit", params.limit.toString());
    }
    if (params?.offset) {
      searchParams.set("offset", params.offset.toString());
    }

    const query = searchParams.toString();
    const response = await this.request<Stream[]>(
      `/streams${query ? `?${query}` : ""}`
    );

    // Transform ApiResponse to PaginatedResponse
    return {
      ...response,
      pagination: {
        page: Math.floor((params?.offset ?? 0) / (params?.limit ?? 10)) + 1,
        limit: params?.limit ?? 10,
        total: response.data?.length ?? 0,
        hasNext: false, // This would be determined by the API
        hasPrev: (params?.offset ?? 0) > 0,
      },
    };
  }

  async getStream(streamId: string): Promise<ApiResponse<Stream>> {
    return this.request(`/streams/${streamId}`);
  }

  async createStream(streamData: {
    url: string;
    title?: string;
    type?: string;
    autoplay?: boolean;
    muted?: boolean;
    lowLatency?: boolean;
  }): Promise<ApiResponse<Stream>> {
    return this.request("/streams", {
      method: "POST",
      body: JSON.stringify(streamData),
    });
  }

  async updateStream(
    streamId: string,
    updates: Partial<Stream>
  ): Promise<ApiResponse<Stream>> {
    return this.request(`/streams/${streamId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  }

  async patchStream(
    streamId: string,
    updates: Partial<Stream>
  ): Promise<ApiResponse<Stream>> {
    return this.request(`/streams/${streamId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  }

  async deleteStream(
    streamId: string
  ): Promise<ApiResponse<{ deletedStreamId: string }>> {
    return this.request(`/streams/${streamId}`, {
      method: "DELETE",
    });
  }

  async deleteAllStreams(): Promise<ApiResponse<{ deletedCount: number }>> {
    return this.request("/streams", {
      method: "DELETE",
    });
  }

  // Stream health methods
  async checkStreamHealth(streamId?: string): Promise<
    ApiResponse<{
      streamId?: string;
      health?: StreamHealthStatus;
      stream?: Stream;
      streams?: Array<{
        streamId: string;
        health: StreamHealthStatus;
        stream?: Stream;
      }>;
      summary?: {
        totalStreams: number;
        healthyStreams: number;
        unhealthyStreams: number;
        averageLatency: number;
      };
    }>
  > {
    const query = streamId
      ? `?streamId=${streamId}&details=true`
      : "?details=true";
    return this.request(`/streams/health${query}`);
  }

  async forceHealthCheck(
    streamId?: string,
    updateStatus = true
  ): Promise<
    ApiResponse<{
      streamId: string;
      health: StreamHealthStatus;
      statusUpdated: boolean;
    }>
  > {
    return this.request("/streams/health", {
      method: "POST",
      body: JSON.stringify({ streamId, updateStatus }),
    });
  }

  // Layout management methods
  async getLayouts(includeDefault = true): Promise<ApiResponse<GridLayout[]>> {
    const query = includeDefault ? "" : "?includeDefault=false";
    return this.request(`/layouts${query}`);
  }

  async getLayout(layoutId: string): Promise<ApiResponse<GridLayout>> {
    return this.request(`/layouts/${layoutId}`);
  }

  async createLayout(layoutData: {
    name: string;
    rows: number;
    cols: number;
    cells?: LayoutCell[];
  }): Promise<ApiResponse<GridLayout>> {
    return this.request("/layouts", {
      method: "POST",
      body: JSON.stringify(layoutData),
    });
  }

  async updateLayout(
    layoutId: string,
    updates: Partial<GridLayout>
  ): Promise<ApiResponse<GridLayout>> {
    return this.request(`/layouts/${layoutId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  }

  async deleteLayout(
    layoutId: string
  ): Promise<ApiResponse<{ deletedLayoutId: string }>> {
    return this.request(`/layouts/${layoutId}`, {
      method: "DELETE",
    });
  }

  async applyLayout(
    layoutId: string,
    streamAssignments: Record<string, string>
  ): Promise<ApiResponse<GridLayout>> {
    return this.request(`/layouts/${layoutId}`, {
      method: "PATCH",
      body: JSON.stringify({ streamAssignments }),
    });
  }

  // Moderation methods
  async getModerationData(): Promise<ApiResponse<ModerationData>> {
    return this.request("/moderation");
  }

  async performModerationAction(action: {
    action: string;
    target: string;
    reason?: string;
    duration?: number;
  }): Promise<ApiResponse<{ success: boolean; message: string }>> {
    return this.request("/moderation", {
      method: "POST",
      body: JSON.stringify(action),
    });
  }

  // Chat methods
  async getChatMessages(
    roomId = "main",
    limit = 50,
    offset = 0
  ): Promise<ApiResponse<ChatMessage[]>> {
    const query = `?roomId=${roomId}&limit=${limit}&offset=${offset}`;
    return this.request(`/chat/messages${query}`);
  }

  async getChatUsers(roomId = "main"): Promise<ApiResponse<User[]>> {
    const query = `?roomId=${roomId}`;
    return this.request(`/chat/users${query}`);
  }

  async getChatSettings(
    roomId = "main"
  ): Promise<ApiResponse<ChatRoomSettings>> {
    const query = `?roomId=${roomId}`;
    return this.request(`/chat/settings${query}`);
  }

  async updateChatSettings(
    roomId = "main",
    settings: Partial<ChatRoomSettings>
  ): Promise<ApiResponse<ChatRoomSettings>> {
    const query = `?roomId=${roomId}`;
    return this.request(`/chat/settings${query}`, {
      method: "PUT",
      body: JSON.stringify(settings),
    });
  }
}

// Create a singleton instance
export const apiClient = new ApiClient();

// React hooks for API integration
export function useApiClient() {
  return apiClient;
}

// Utility functions for common API operations
export async function fetchStreams(
  params?: Parameters<ApiClient["getStreams"]>[0]
) {
  try {
    const response = await apiClient.getStreams(params);
    return response.data ?? [];
  } catch (error) {
    console.error("Failed to fetch streams:", error);
    return [];
  }
}

export async function fetchLayouts(includeDefault = true) {
  try {
    const response = await apiClient.getLayouts(includeDefault);
    return response.data ?? [];
  } catch (error) {
    console.error("Failed to fetch layouts:", error);
    return [];
  }
}

export async function createStreamFromUrl(url: string, title?: string) {
  try {
    const response = await apiClient.createStream({ url, title });
    return response.data;
  } catch (error) {
    console.error("Failed to create stream:", error);
    throw error;
  }
}
