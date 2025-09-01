import { Stream, GridLayout, ApiResponse, PaginatedResponse } from '@/types'

export class ApiClient {
  private baseUrl: string
  private token: string | null = null

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl
  }

  setToken(token: string) {
    this.token = token
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}/api${endpoint}`
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`)
      }

      return data
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  // Stream management methods
  async getStreams(params?: {
    status?: string
    type?: string
    limit?: number
    offset?: number
  }): Promise<PaginatedResponse<Stream>> {
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set('status', params.status)
    if (params?.type) searchParams.set('type', params.type)
    if (params?.limit) searchParams.set('limit', params.limit.toString())
    if (params?.offset) searchParams.set('offset', params.offset.toString())

    const query = searchParams.toString()
    return this.request(`/streams${query ? `?${query}` : ''}`)
  }

  async getStream(streamId: string): Promise<ApiResponse<Stream>> {
    return this.request(`/streams/${streamId}`)
  }

  async createStream(streamData: {
    url: string
    title?: string
    type?: string
    autoplay?: boolean
    muted?: boolean
    lowLatency?: boolean
  }): Promise<ApiResponse<Stream>> {
    return this.request('/streams', {
      method: 'POST',
      body: JSON.stringify(streamData),
    })
  }

  async updateStream(streamId: string, updates: Partial<Stream>): Promise<ApiResponse<Stream>> {
    return this.request(`/streams/${streamId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  }

  async patchStream(streamId: string, updates: Partial<Stream>): Promise<ApiResponse<Stream>> {
    return this.request(`/streams/${streamId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
  }

  async deleteStream(streamId: string): Promise<ApiResponse<{ deletedStreamId: string }>> {
    return this.request(`/streams/${streamId}`, {
      method: 'DELETE',
    })
  }

  async deleteAllStreams(): Promise<ApiResponse<{ deletedCount: number }>> {
    return this.request('/streams', {
      method: 'DELETE',
    })
  }

  // Stream health methods
  async checkStreamHealth(streamId?: string): Promise<ApiResponse<any>> {
    const query = streamId ? `?streamId=${streamId}&details=true` : '?details=true'
    return this.request(`/streams/health${query}`)
  }

  async forceHealthCheck(streamId?: string, updateStatus = true): Promise<ApiResponse<any>> {
    return this.request('/streams/health', {
      method: 'POST',
      body: JSON.stringify({ streamId, updateStatus }),
    })
  }

  // Layout management methods
  async getLayouts(includeDefault = true): Promise<ApiResponse<GridLayout[]>> {
    const query = includeDefault ? '' : '?includeDefault=false'
    return this.request(`/layouts${query}`)
  }

  async getLayout(layoutId: string): Promise<ApiResponse<GridLayout>> {
    return this.request(`/layouts/${layoutId}`)
  }

  async createLayout(layoutData: {
    name: string
    rows: number
    cols: number
    cells?: any[]
  }): Promise<ApiResponse<GridLayout>> {
    return this.request('/layouts', {
      method: 'POST',
      body: JSON.stringify(layoutData),
    })
  }

  async updateLayout(layoutId: string, updates: Partial<GridLayout>): Promise<ApiResponse<GridLayout>> {
    return this.request(`/layouts/${layoutId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  }

  async deleteLayout(layoutId: string): Promise<ApiResponse<{ deletedLayoutId: string }>> {
    return this.request(`/layouts/${layoutId}`, {
      method: 'DELETE',
    })
  }

  async applyLayout(layoutId: string, streamAssignments: Record<string, any>): Promise<ApiResponse<GridLayout>> {
    return this.request(`/layouts/${layoutId}`, {
      method: 'PATCH',
      body: JSON.stringify({ streamAssignments }),
    })
  }

  // Moderation methods
  async getModerationData(): Promise<ApiResponse<any>> {
    return this.request('/moderation')
  }

  async performModerationAction(action: {
    action: string
    target: string
    reason?: string
    duration?: number
  }): Promise<ApiResponse<any>> {
    return this.request('/moderation', {
      method: 'POST',
      body: JSON.stringify(action),
    })
  }

  // Chat methods
  async getChatMessages(roomId = 'main', limit = 50, offset = 0): Promise<ApiResponse<any>> {
    const query = `?roomId=${roomId}&limit=${limit}&offset=${offset}`
    return this.request(`/chat/messages${query}`)
  }

  async getChatUsers(roomId = 'main'): Promise<ApiResponse<any>> {
    const query = `?roomId=${roomId}`
    return this.request(`/chat/users${query}`)
  }

  async getChatSettings(roomId = 'main'): Promise<ApiResponse<any>> {
    const query = `?roomId=${roomId}`
    return this.request(`/chat/settings${query}`)
  }

  async updateChatSettings(roomId = 'main', settings: any): Promise<ApiResponse<any>> {
    const query = `?roomId=${roomId}`
    return this.request(`/chat/settings${query}`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    })
  }
}

// Create a singleton instance
export const apiClient = new ApiClient()

// React hooks for API integration
export function useApiClient() {
  return apiClient
}

// Utility functions for common API operations
export async function fetchStreams(params?: Parameters<ApiClient['getStreams']>[0]) {
  try {
    const response = await apiClient.getStreams(params)
    return response.data || []
  } catch (error) {
    console.error('Failed to fetch streams:', error)
    return []
  }
}

export async function fetchLayouts(includeDefault = true) {
  try {
    const response = await apiClient.getLayouts(includeDefault)
    return response.data || []
  } catch (error) {
    console.error('Failed to fetch layouts:', error)
    return []
  }
}

export async function createStreamFromUrl(url: string, title?: string) {
  try {
    const response = await apiClient.createStream({ url, title })
    return response.data
  } catch (error) {
    console.error('Failed to create stream:', error)
    throw error
  }
}
