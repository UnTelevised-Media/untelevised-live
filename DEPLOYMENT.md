# Cloudflare Pages Deployment Guide

This guide explains how to deploy the UnTelevised Live platform to Cloudflare Pages.

## Fixed Issues

### 1. File Size Limit Exceeded ✅

- **Problem**: Webpack cache files exceeded Cloudflare Pages' 25 MiB limit
- **Solution**:
  - Added cache cleanup scripts to remove cache directories before and after build
  - Configured webpack to disable filesystem cache during CF Pages builds
  - Created custom cache handler that stores cache outside the dist directory
  - Excluded large video files from static export

### 2. Wrangler Configuration Warnings ✅

- **Problem**: Missing migrations and environment-specific configurations
- **Solution**:
  - Added Durable Objects migrations section
  - Duplicated all top-level configurations to `env.production`
  - Fixed inheritance issues for vars, durable_objects, kv_namespaces, r2_buckets, analytics_engine_datasets, and ai

### 3. 404 Error on Deployment ✅

- **Problem**: Site showing 404 error after successful deployment
- **Solution**:
  - Configured Next.js for static export (`output: "export"`)
  - Temporarily moved API routes to backup (will be handled by Cloudflare Functions)
  - Temporarily disabled moderation features that require authentication context during build
  - Updated TypeScript configuration to exclude backup files
  - Ensured proper `index.html` generation for static hosting

## Build Configuration

### Scripts

- `npm run build` - Cloudflare-optimized build (default)
- `npm run build:cf` - Explicit Cloudflare Pages build
- `npm run build:local` - Local development build
- `npm run clean:cache` - Remove all cache directories
- `npm run clean:dist-cache` - Remove cache from dist directory

### Environment Variables

The build automatically sets `CF_PAGES=1` which:

- Disables webpack filesystem cache
- Uses memory-only caching
- Optimizes for Cloudflare Pages deployment

## Deployment Steps

### Automatic Deployment (Recommended)

1. Push changes to your repository
2. Cloudflare Pages will automatically trigger a build using `npm run build`
3. The build process will:
   - Clean existing cache
   - Build with CF Pages optimizations
   - Remove any cache files from output
   - Deploy to Cloudflare Pages

### Manual Deployment

```bash
# Clean and build for Cloudflare Pages
npm run build:cf

# Deploy using Wrangler
npm run deploy
```

## Configuration Files

### wrangler.toml

- Added Durable Objects migrations
- Configured production environment with all required bindings
- Set up proper inheritance for all services

### next.config.js

- Conditional cache configuration for CF Pages
- Webpack optimizations for deployment
- Custom cache handler for development

### Cache Management

- `.next-cache/` - Development cache (excluded from deployment)
- `dist/` - Build output (cache-free for deployment)
- Cache cleanup scripts ensure no large files in deployment

## Temporary Changes Made

### Moved to Backup Directories

- `src/app/api/` → `api-routes-backup/` (API routes)
- `src/app/moderation/` → `moderation-page-backup/` (Moderation page)
- `src/components/moderation/` → `moderation-components-backup/` (Moderation components)
- `public/Static-Loop.mp4` → `Static-Loop-backup.mp4` (Large video file)

### Modified Files

- `src/hooks/useCloudflareChat.ts` - Disabled moderation hook
- `tsconfig.json` - Excluded backup directories
- `next.config.js` - Enabled static export

## Next Steps

### 1. Restore API Functionality

- Move API routes from `api-routes-backup/` to `functions/` directory
- Update API calls to use Cloudflare Functions format
- Test all API endpoints

### 2. Restore Moderation Features

- Create static-export compatible moderation components
- Implement client-side authentication checks
- Move moderation page back to app directory

### 3. Handle Large Assets

- Upload `Static-Loop-backup.mp4` to R2 storage
- Update references to use R2 URLs
- Implement proper asset management

## Progress Update

### ✅ Completed Tasks

1. **Deployment Issue Fixed**
   - Removed Durable Objects bindings from Pages configuration
   - Separated Worker script deployment from Pages deployment
   - Fixed wrangler.toml configuration conflicts
   - Build now completes successfully without errors

2. **API Functions Created**
   - `/api/health` - Health check and service monitoring
   - `/api/streams` - Stream management (GET, POST)
   - `/api/video-mode` - Video mode configuration
   - `/api/analytics` - Analytics data collection and retrieval
   - `/api/auth/guest` - Guest authentication
   - `/api/chat/messages` - Chat message handling

3. **Moderation Features Restored**
   - Basic moderation dashboard with client-side authentication
   - Statistics display and monitoring interface
   - Placeholder for future moderation tools

4. **Asset Management**
   - Updated video references to use R2 storage
   - Added environment variable for R2 public URL
   - Created `.env.example` with all required variables

## Verification

After deployment, verify:

1. ✅ No build errors or warnings
2. ✅ Static pages loading correctly
3. ✅ API Functions created and ready for deployment
4. ✅ Moderation page restored with basic functionality
5. ✅ Static assets loading properly
6. ✅ File sizes under 25 MiB limit
7. ✅ R2 video reference configured

## Troubleshooting

### Build Fails with Cache Errors

```bash
npm run clean:cache
npm run build:cf
```

### Wrangler Configuration Warnings

Check that all top-level configurations are duplicated in `env.production`

### File Size Limit Exceeded

Ensure cache cleanup scripts are running:

```bash
npm run clean:dist-cache
```

## Environment Setup

### Cloudflare Services Configuration

Ensure these are configured in Cloudflare:

- **KV Namespace**: `CACHE` (for storing user sessions, streams, chat messages)
- **R2 Bucket**: `STORAGE` (for file uploads and large assets)
- **Durable Objects**: `ChatRoom`, `StreamState` (for real-time features)
- **Analytics Engine**: `ANALYTICS` (for usage tracking)
- **AI Workers**: `AI` (for content moderation and stream selection)

### Environment Variables

Set these in Cloudflare Pages environment variables:

```
NEXT_PUBLIC_R2_PUBLIC_URL=https://pub-your-r2-bucket-id.r2.dev/untelevised-live
NEXT_PUBLIC_APP_URL=https://untelevised.live
NEXT_PUBLIC_WEBSOCKET_URL=wss://untelevised.live
```

### R2 Public URL Configuration

1. Go to Cloudflare Dashboard → R2 Object Storage
2. Select your `untelevised-live` bucket
3. Go to Settings → Public access
4. Enable public access and note the public URL
5. Update `NEXT_PUBLIC_R2_PUBLIC_URL` environment variable

### API Functions Deployment

The API functions in `/functions/api/` will automatically be deployed as Cloudflare Functions when you push to your repository.

### Worker Deployment (Separate)

For real-time features (chat, stream state), deploy the Worker separately:

```bash
# Deploy the Worker script
npx wrangler deploy --config wrangler-worker.toml
```

**Note**: The Worker must be deployed separately because Cloudflare Pages and Workers have different configuration requirements.
