# Cloudflare Services API Documentation

## Overview

UnTelevised Live platform integrates with multiple Cloudflare services to provide scalable, real-time functionality:

- **Cloudflare KV**: Session management, caching, announcements
- **Cloudflare R2**: File storage, media assets, video content
- **Cloudflare Analytics Engine**: Real-time metrics and analytics
- **Cloudflare Durable Objects**: Chat rooms, real-time state management
- **Cloudflare Workers AI**: Stream selection and content moderation (planned)

## Authentication

Most endpoints require authentication via:
- Guest token (for guest users)
- JWT token (for registered users)
- Admin privileges (for administrative operations)

## Base URL

- **Development**: `http://localhost:3000`
- **Production**: `https://api.untelevised.live`

---

## Health Monitoring

### GET /api/health

Basic health check for the platform.

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "uptime": 3600,
    "timestamp": 1703123456789,
    "responseTime": 45,
    "version": "1.0.0",
    "environment": "production",
    "services": {
      "kv": "available",
      "r2": "available",
      "analytics": "available",
      "durableObjects": "available"
    }
  },
  "timestamp": "2023-12-21T10:30:56.789Z"
}
```

### GET /api/health?full=true

Comprehensive health check for all Cloudflare services.

**Response:**
```json
{
  "success": true,
  "data": {
    "overall": "healthy",
    "services": [
      {
        "service": "cloudflare-kv",
        "status": "healthy",
        "responseTime": 123,
        "timestamp": 1703123456789,
        "details": {
          "operations": ["put", "get", "delete"],
          "testKey": "health-check-1703123456789"
        }
      }
    ],
    "uptime": {
      "kv": 99.9,
      "r2": 99.8,
      "analytics": 100.0,
      "durableObjects": 99.7
    },
    "history": []
  }
}
```

### GET /api/health?service=kv

Check specific service health.

**Parameters:**
- `service`: One of `kv`, `r2`, `analytics`, `durable-objects`

---

## Cloudflare KV (Session Management)

### POST /api/auth/guest

Create a new guest session.

**Request:**
```json
{
  "displayName": "Guest User 123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "guest_abc123",
    "displayName": "Guest User 123",
    "isGuest": true,
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "createdAt": "2023-12-21T10:30:56.789Z",
    "expiresAt": "2023-12-22T10:30:56.789Z"
  }
}
```

### POST /api/auth/upgrade

Upgrade guest account to registered user.

**Request:**
```json
{
  "username": "newuser123",
  "password": "securepassword",
  "email": "user@example.com"
}
```

**Headers:**
```
Authorization: Bearer <guest-token>
```

---

## Cloudflare R2 (File Storage)

### POST /api/storage/upload

Upload file directly to R2 storage.

**Request (multipart/form-data):**
```
file: <binary-file-data>
folder: "videos" | "images" | "audio" | "documents"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "key": "videos/2023-12-21/abc123.mp4",
    "url": "https://pub-abc123.r2.dev/videos/2023-12-21/abc123.mp4",
    "size": 1048576,
    "contentType": "video/mp4",
    "uploadedAt": "2023-12-21T10:30:56.789Z"
  }
}
```

### POST /api/storage/upload (Signed URL)

Generate signed upload URL for client-side uploads.

**Request:**
```json
{
  "filename": "video.mp4",
  "contentType": "video/mp4",
  "folder": "videos",
  "signed": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://pub-abc123.r2.dev/videos/...",
    "key": "videos/2023-12-21/abc123.mp4",
    "publicUrl": "https://pub-abc123.r2.dev/videos/2023-12-21/abc123.mp4",
    "expiresIn": 3600
  }
}
```

### GET /api/storage/files

List files in R2 storage.

**Parameters:**
- `folder`: Filter by folder (optional)
- `prefix`: Filter by key prefix (optional)
- `limit`: Maximum number of files (default: 100)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "key": "videos/2023-12-21/abc123.mp4",
      "url": "https://pub-abc123.r2.dev/videos/2023-12-21/abc123.mp4",
      "size": 1048576,
      "lastModified": "2023-12-21T10:30:56.789Z",
      "contentType": "video/mp4",
      "folder": "videos/2023-12-21",
      "filename": "abc123.mp4",
      "type": "video"
    }
  ]
}
```

### DELETE /api/storage/files/[key]

Delete file from R2 storage.

**Parameters:**
- `key`: URL-encoded file key

**Response:**
```json
{
  "success": true,
  "data": {
    "deleted": true,
    "key": "videos/2023-12-21/abc123.mp4"
  }
}
```

---

## Cloudflare Analytics Engine

### GET /api/analytics/summary

Get analytics summary for dashboard.

**Parameters:**
- `timeRange`: One of `1h`, `24h`, `7d`, `30d` (default: `24h`)

**Response:**
```json
{
  "success": true,
  "data": {
    "streams": {
      "total": 150,
      "active": 12,
      "errors": 3
    },
    "chat": {
      "messages": 5420,
      "activeUsers": 89,
      "rooms": 5
    },
    "users": {
      "total": 234,
      "guests": 156,
      "registered": 78
    },
    "performance": {
      "avgResponseTime": 245,
      "errorRate": 0.02
    }
  }
}
```

### POST /api/analytics/events

Track custom analytics events.

**Request:**
```json
{
  "events": [
    {
      "event": "stream.quality_change",
      "userId": "user123",
      "streamId": "stream456",
      "metadata": {
        "fromQuality": "720p",
        "toQuality": "1080p"
      }
    }
  ]
}
```

---

## Cloudflare Durable Objects (Chat)

### GET /api/chat/messages

Get chat messages for a room.

**Parameters:**
- `roomId`: Chat room ID (default: "general")
- `limit`: Maximum messages (default: 50)
- `before`: Get messages before timestamp (optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "msg_abc123",
        "content": "Hello everyone!",
        "userId": "user123",
        "username": "TestUser",
        "timestamp": "2023-12-21T10:30:56.789Z",
        "type": "message"
      }
    ],
    "roomId": "general",
    "hasMore": false
  }
}
```

### POST /api/chat/messages

Send a chat message.

**Request:**
```json
{
  "content": "Hello everyone!",
  "roomId": "general"
}
```

**Headers:**
```
Authorization: Bearer <user-token>
```

### WebSocket: /api/chat/websocket

Real-time chat connection.

**Connection URL:**
```
ws://localhost:3000/api/chat/websocket?roomId=general&userId=user123&token=<token>
```

**Message Types:**
```json
// Send message
{
  "type": "chat.send",
  "payload": {
    "content": "Hello!",
    "roomId": "general"
  }
}

// Receive message
{
  "type": "chat.message",
  "payload": {
    "id": "msg_abc123",
    "content": "Hello!",
    "userId": "user123",
    "username": "TestUser",
    "timestamp": "2023-12-21T10:30:56.789Z"
  }
}
```

---

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message",
  "details": "Detailed error information",
  "timestamp": "2023-12-21T10:30:56.789Z"
}
```

**Common HTTP Status Codes:**
- `200`: Success
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `429`: Rate Limited
- `500`: Internal Server Error
- `503`: Service Unavailable

---

## Rate Limiting

API endpoints are rate limited:
- **Guest users**: 100 requests/minute
- **Registered users**: 500 requests/minute
- **Admin users**: 1000 requests/minute

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1703123456
```
