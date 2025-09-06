# Deploy Worker Script

The Pages deployment failed because we mixed Pages and Worker configurations. Here's how to fix it:

## Fix: Separate Worker Deployment

The Worker script needs to be deployed separately from the Pages project.

### Option 1: Deploy Worker via Wrangler CLI

```bash
# Deploy the worker script using the separate config
npx wrangler deploy --config wrangler-worker.toml

# Verify deployment
npx wrangler tail --config wrangler-worker.toml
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
