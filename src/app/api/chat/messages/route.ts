import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const roomId = url.searchParams.get('roomId') || 'main'
  const limit = url.searchParams.get('limit') || '50'
  const offset = url.searchParams.get('offset') || '0'

  try {
    // Get the Durable Object namespace
    const durableObjectNamespace = (globalThis as any).CHAT_ROOM
    if (!durableObjectNamespace) {
      return NextResponse.json(
        { error: 'Chat service unavailable' },
        { status: 503 }
      )
    }

    // Get the Durable Object ID for this room
    const id = durableObjectNamespace.idFromName(roomId)
    const chatRoom = durableObjectNamespace.get(id)

    // Forward the request to the Durable Object
    const apiUrl = new URL('/api/messages', 'https://chat.untelevised.live')
    apiUrl.searchParams.set('limit', limit)
    apiUrl.searchParams.set('offset', offset)

    const response = await chatRoom.fetch(apiUrl.toString())
    const data = await response.json()

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching chat messages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { roomId = 'main', content, userId, token } = body

    if (!content || !userId || !token) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get the Durable Object namespace
    const durableObjectNamespace = (globalThis as any).CHAT_ROOM
    if (!durableObjectNamespace) {
      return NextResponse.json(
        { error: 'Chat service unavailable' },
        { status: 503 }
      )
    }

    // Get the Durable Object ID for this room
    const id = durableObjectNamespace.idFromName(roomId)
    const chatRoom = durableObjectNamespace.get(id)

    // Send message via WebSocket (this is typically handled by the WebSocket connection)
    // For REST API, we could implement a direct message posting endpoint
    const apiUrl = new URL('/api/messages', 'https://chat.untelevised.live')
    
    const response = await chatRoom.fetch(apiUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content, userId, token }),
    })

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error posting chat message:', error)
    return NextResponse.json(
      { error: 'Failed to post message' },
      { status: 500 }
    )
  }
}
