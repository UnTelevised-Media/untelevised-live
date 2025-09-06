/**
 * Cloudflare Worker for Durable Objects
 * Handles ChatRoom and StreamState Durable Objects
 */

export interface Env {
  CHAT_ROOM: DurableObjectNamespace;
  STREAM_STATE: DurableObjectNamespace;
  CACHE: KVNamespace;
  ANALYTICS: AnalyticsEngineDataset;
}

// ChatRoom Durable Object
export class ChatRoom {
  private state: DurableObjectState;
  private sessions: Set<WebSocket>;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.sessions = new Set();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/websocket') {
      // Handle WebSocket upgrade
      const upgradeHeader = request.headers.get('Upgrade');
      if (upgradeHeader !== 'websocket') {
        return new Response('Expected Upgrade: websocket', { status: 426 });
      }

      const webSocketPair = new WebSocketPair();
      const [client, server] = Object.values(webSocketPair);

      this.handleSession(server);

      return new Response(null, {
        status: 101,
        webSocket: client,
      });
    }

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({
        status: 'healthy',
        sessions: this.sessions.size,
        timestamp: Date.now(),
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('Not found', { status: 404 });
  }

  private handleSession(webSocket: WebSocket) {
    webSocket.accept();
    this.sessions.add(webSocket);

    webSocket.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(event.data as string);
        this.broadcast(message);
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    });

    webSocket.addEventListener('close', () => {
      this.sessions.delete(webSocket);
    });

    webSocket.addEventListener('error', () => {
      this.sessions.delete(webSocket);
    });
  }

  private broadcast(message: any) {
    const messageStr = JSON.stringify(message);
    
    for (const session of this.sessions) {
      try {
        session.send(messageStr);
      } catch (error) {
        // Remove broken sessions
        this.sessions.delete(session);
      }
    }
  }
}

// StreamState Durable Object
export class StreamState {
  private state: DurableObjectState;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/state') {
      const state = await this.state.storage.get('streamState') || {
        isLive: false,
        viewers: 0,
        quality: 'auto',
        startTime: null,
      };

      return new Response(JSON.stringify(state), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/state') {
      const newState = await request.json();
      await this.state.storage.put('streamState', newState);

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({
        status: 'healthy',
        timestamp: Date.now(),
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('Not found', { status: 404 });
  }
}

// Main Worker
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({
        status: 'healthy',
        timestamp: Date.now(),
        services: {
          chatRoom: 'available',
          streamState: 'available',
        },
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Route to appropriate Durable Object
    if (url.pathname.startsWith('/chat/')) {
      const id = env.CHAT_ROOM.idFromName('main');
      const obj = env.CHAT_ROOM.get(id);
      return obj.fetch(request);
    }

    if (url.pathname.startsWith('/stream/')) {
      const id = env.STREAM_STATE.idFromName('main');
      const obj = env.STREAM_STATE.get(id);
      return obj.fetch(request);
    }

    return new Response('Not found', { status: 404 });
  },
};
