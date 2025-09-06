# Deploy Worker Script

To complete the setup, you need to deploy the Worker script for Durable Objects:

## Option 1: Deploy via Wrangler CLI

```bash
# Deploy the worker script
npx wrangler deploy

# Verify deployment
npx wrangler tail
```

## Option 2: Deploy via Cloudflare Dashboard

1. Go to Cloudflare Dashboard → Workers & Pages
2. Create a new Worker named `untelevised-live`
3. Copy the content from `src/worker.ts`
4. Add the required bindings:
   - KV Namespace: `CACHE`
   - Durable Object: `CHAT_ROOM` → `ChatRoom`
   - Durable Object: `STREAM_STATE` → `StreamState`
   - Analytics Engine: `ANALYTICS`

## Verification

After deployment, test the endpoints:

- Worker health: `https://untelevised-live.your-subdomain.workers.dev/health`
- Chat WebSocket: `wss://untelevised-live.your-subdomain.workers.dev/chat/websocket`
- Stream state: `https://untelevised-live.your-subdomain.workers.dev/stream/state`

## Environment Variables Needed

Add these to Cloudflare Pages environment variables:

```
NEXT_PUBLIC_R2_PUBLIC_URL=https://pub-your-r2-bucket-id.r2.dev/untelevised-live
NEXT_PUBLIC_APP_URL=https://untelevised.live
NEXT_PUBLIC_WEBSOCKET_URL=wss://untelevised.live
```
