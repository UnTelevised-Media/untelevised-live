# UnTelevised Live - Development Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- pnpm (recommended) or npm
- Cloudflare account (for preview/production)

### Initial Setup
```bash
# 1. Install dependencies
pnpm install

# 2. Copy environment file
cp .env.example .env.local

# 3. Start development server
pnpm dev
```

## 🔧 Development Workflows

### 1. Frontend Development (Fast Iteration)
**Best for:** UI changes, component development, styling
```bash
pnpm dev
```
- Runs Next.js dev server on http://localhost:3000
- Hot reload for instant feedback
- No Cloudflare services (uses mocks/fallbacks)

### 2. API Testing (Preview Environment)
**Best for:** Testing API functions, Cloudflare integrations
```bash
pnpm preview
```
- Builds for Cloudflare Pages
- Runs with real KV, R2, Analytics Engine
- Uses preview environment bindings

### 3. Full Local Testing
**Best for:** End-to-end testing, debugging
```bash
pnpm dev:local
```
- Runs both Next.js and Wrangler simultaneously
- Local Cloudflare environment simulation

### 4. Fresh Preview Build
**Best for:** Testing after major changes
```bash
pnpm preview:fresh
```
- Clears all caches and rebuilds

## 🌐 Cloudflare Setup

### Required Services
1. **KV Namespace** (for caching)
2. **R2 Bucket** (for storage)
3. **Analytics Engine** (for metrics)
4. **Pages Project** (for hosting)

### Automated Setup
```bash
# Create all required Cloudflare services
pnpm cf:setup
```

### Manual Setup
```bash
# Create KV namespaces
pnpm cf:kv:create

# Create R2 buckets
pnpm cf:r2:create

# Create Analytics Engine dataset
pnpm cf:analytics:create
```

### Update Configuration
After creating services, update `wrangler.toml` with the generated IDs:
```toml
[[kv_namespaces]]
binding = "CACHE"
id = "your-production-kv-id"
preview_id = "your-preview-kv-id"
```

## 📋 Available Scripts

| Script | Purpose | Environment |
|--------|---------|-------------|
| `pnpm dev` | Frontend development | Local Next.js |
| `pnpm dev:preview` | API testing | Cloudflare Preview |
| `pnpm dev:local` | Full local testing | Local + Wrangler |
| `pnpm build` | Production build | Cloudflare Pages |
| `pnpm preview` | Test build locally | Cloudflare Preview |
| `pnpm deploy:preview` | Deploy to preview | Cloudflare Pages |
| `pnpm lint` | Code linting | - |
| `pnpm type-check` | TypeScript check | - |
| `pnpm test` | Run tests | - |

## 🔄 Deployment

### Preview Deployments
- Automatic on push to `main`/`develop`
- Manual: `pnpm deploy:preview`

### Production Deployment
- Via Cloudflare Pages dashboard
- Or: `pnpm deploy`

## 🚨 Troubleshooting

### Common Issues

**KV Namespace Not Found**
```bash
# Check existing namespaces
wrangler kv:namespace list

# Update wrangler.toml with correct IDs
```

**R2 Bucket Access Denied**
```bash
# Verify bucket exists
wrangler r2 bucket list

# Check bucket names in wrangler.toml
```

**Build Failures**
```bash
# Clear caches
pnpm clean:cache

# Reinstall dependencies
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### Getting Help
1. Check the logs: `wrangler tail`
2. Validate config: `wrangler whoami`
3. Test locally: `pnpm dev:local`

## 📁 Project Structure

```
src/
├── app/              # Next.js app router
├── components/       # React components
├── lib/             # Utilities and helpers
├── hooks/           # Custom React hooks
├── stores/          # Zustand state management
├── types/           # TypeScript definitions
└── worker/          # Cloudflare Worker functions

functions/           # Cloudflare Pages Functions
dist/               # Build output
docs/               # Documentation
```

## 🔐 Environment Variables

See `.env.example` for all available configuration options.

### Development
- Copy `.env.example` to `.env.local`
- Update URLs to use `localhost:3000`

### Preview/Production
- Set in Cloudflare Pages dashboard
- Or configure in `wrangler.toml`
