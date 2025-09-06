# Cloudflare Pages Deployment Guide

This guide explains how to deploy the UnTelevised Live platform to Cloudflare Pages.

## Fixed Issues

### 1. File Size Limit Exceeded ✅
- **Problem**: Webpack cache files exceeded Cloudflare Pages' 25 MiB limit
- **Solution**: 
  - Added cache cleanup scripts to remove cache directories before and after build
  - Configured webpack to disable filesystem cache during CF Pages builds
  - Created custom cache handler that stores cache outside the dist directory

### 2. Wrangler Configuration Warnings ✅
- **Problem**: Missing migrations and environment-specific configurations
- **Solution**:
  - Added Durable Objects migrations section
  - Duplicated all top-level configurations to `env.production`
  - Fixed inheritance issues for vars, durable_objects, kv_namespaces, r2_buckets, analytics_engine_datasets, and ai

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

## Verification

After deployment, verify:
1. No build errors or warnings
2. All API routes functional
3. Durable Objects working correctly
4. Static assets loading properly
5. File sizes under 25 MiB limit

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

Ensure these are configured in Cloudflare:
- KV Namespace: `CACHE`
- R2 Bucket: `STORAGE`
- Durable Objects: `ChatRoom`, `StreamState`
- Analytics Engine: `ANALYTICS`
- AI Workers: `AI`
