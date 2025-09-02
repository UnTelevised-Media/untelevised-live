import { NextRequest } from 'next/server'
import { WebSocketServer, WebSocket } from 'ws'
import { ChatManager } from '@/lib/chat/chat-manager'
import { UserService } from '@/lib/services/user-service'
import { verifyStackAuthToken } from '@/lib/auth/jwt-validation'
import { nanoid } from 'nanoid'

// Global WebSocket server instance
let wss: WebSocketServer | null = null

// Initialize WebSocket server
function initWebSocketServer() {
  if (!wss) {
    wss = new WebSocketServer({ 
      port: parseInt(process.env.WS_PORT || '8080'),
      path: '/api/chat/ws'
    })

    const chatManager = ChatManager.getInstance()

    // Cleanup interval
    setInterval(() => {
      chatManager.cleanup()
    }, 30000) // Every 30 seconds

    wss.on('connection', async (ws: WebSocket, request) => {
      const connectionId = nanoid()
      let userId: string | null = null
      let roomId = 'general' // Default room

      console.log(`New WebSocket connection: ${connectionId}`)

      ws.on('message', async (data) => {
        try {
          const message = JSON.parse(data.toString())

          switch (message.type) {
            case 'auth':
              try {
                // Verify JWT token
                const stackUser = await verifyStackAuthToken(message.token)
                if (!stackUser) {
                  ws.send(JSON.stringify({
                    type: 'error',
                    message: 'Invalid authentication token'
                  }))
                  ws.close()
                  return
                }

                // Get user from database
                const user = await UserService.getUserByStackAuthId(stackUser.sub)
                if (!user) {
                  ws.send(JSON.stringify({
                    type: 'error',
                    message: 'User not found'
                  }))
                  ws.close()
                  return
                }

                userId = user.id
                roomId = message.roomId || 'general'

                // Add user to chat room
                chatManager.addUserToRoom(roomId, connectionId, {
                  userId: user.id,
                  username: user.username || user.email.split('@')[0],
                  displayName: user.displayName,
                  avatar: user.avatar,
                  role: user.role,
                }, ws)

                ws.send(JSON.stringify({
                  type: 'auth_success',
                  connectionId,
                  roomId,
                }))

              } catch (error) {
                console.error('Authentication error:', error)
                ws.send(JSON.stringify({
                  type: 'error',
                  message: 'Authentication failed'
                }))
                ws.close()
              }
              break

            case 'send_message':
              if (!userId) {
                ws.send(JSON.stringify({
                  type: 'error',
                  message: 'Not authenticated'
                }))
                return
              }

              const success = chatManager.sendMessage(
                roomId,
                connectionId,
                message.content
              )

              if (!success) {
                ws.send(JSON.stringify({
                  type: 'error',
                  message: 'Message rate limited or failed to send'
                }))
              }
              break

            case 'join_room':
              if (!userId) {
                ws.send(JSON.stringify({
                  type: 'error',
                  message: 'Not authenticated'
                }))
                return
              }

              // Leave current room
              if (roomId) {
                chatManager.removeUserFromRoom(roomId, connectionId)
              }

              // Join new room
              roomId = message.roomId
              const user = await UserService.getUserById(userId)
              if (user) {
                chatManager.addUserToRoom(roomId, connectionId, {
                  userId: user.id,
                  username: user.username || user.email.split('@')[0],
                  displayName: user.displayName,
                  avatar: user.avatar,
                  role: user.role,
                }, ws)
              }
              break

            case 'ping':
              ws.send(JSON.stringify({ type: 'pong' }))
              break

            default:
              ws.send(JSON.stringify({
                type: 'error',
                message: 'Unknown message type'
              }))
          }
        } catch (error) {
          console.error('Error processing WebSocket message:', error)
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Invalid message format'
          }))
        }
      })

      ws.on('close', () => {
        console.log(`WebSocket connection closed: ${connectionId}`)
        if (roomId) {
          chatManager.removeUserFromRoom(roomId, connectionId)
        }
      })

      ws.on('error', (error) => {
        console.error(`WebSocket error for connection ${connectionId}:`, error)
        if (roomId) {
          chatManager.removeUserFromRoom(roomId, connectionId)
        }
      })

      // Send initial ping
      ws.send(JSON.stringify({ type: 'connected', connectionId }))
    })

    console.log(`WebSocket server started on port ${process.env.WS_PORT || '8080'}`)
  }

  return wss
}

// HTTP endpoint for WebSocket upgrade (Next.js App Router)
export async function GET(request: NextRequest) {
  // Initialize WebSocket server if not already done
  initWebSocketServer()

  // For development, we'll return connection info
  return new Response(JSON.stringify({
    message: 'WebSocket server is running',
    port: process.env.WS_PORT || '8080',
    path: '/api/chat/ws'
  }), {
    headers: { 'Content-Type': 'application/json' },
  })
}

// Chat room statistics endpoint
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { roomId } = body

    const chatManager = ChatManager.getInstance()
    const stats = chatManager.getRoomStats(roomId || 'general')

    return new Response(JSON.stringify({
      success: true,
      stats,
    }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error getting chat stats:', error)
    return new Response(JSON.stringify({
      success: false,
      error: 'Failed to get chat statistics',
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
