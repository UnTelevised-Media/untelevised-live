# UnTelevised Live

A production-grade live streaming aggregation platform for the UnTelevised Media community. Pulls live streams from YouTube, Twitch, TikTok, Facebook, Rumble, and more into a single unified viewing experience with real-time chat, content moderation, and a full admin dashboard.

---

## What It Does

UnTelevised Live solves the problem of a community's live content being fragmented across multiple platforms. Instead of sending viewers to five different sites, everything is aggregated here:

- **Watch multiple streams simultaneously** in a configurable grid layout (Stream Wall)
- **Watch a single curated stream** highlighted by admins (Primary Mode)
- **Chat live** with other viewers in a moderated chat room
- **Submit streams** for admin review and inclusion on the platform
- **Manage everything** through an admin dashboard — streams, users, roles, layouts, moderation

---


## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, static export) |
| Language | TypeScript 5.9 (strict mode) |
| Styling | Tailwind CSS 3.4 + Radix UI |
| State | Zustand 4.5 (user, chat, stream stores) |
| Video | HLS.js + DASH.js (adaptive bitrate) |
| Real-time | WebSocket (native, no Socket.io) |
| Animation | Framer Motion 12 |
| Hosting | Cloudflare Pages |
| API | Cloudflare Pages Functions (serverless) |
| Storage | Cloudflare R2 (object storage) |
| Cache | Cloudflare KV (session & stream state) |
| Analytics | Cloudflare Analytics Engine |
| Testing | Jest 30 + Playwright (E2E) |

---

## Architecture

```
Browser
  │
  ├── Next.js Static Site (Cloudflare Pages CDN)
  │     ├── App Router pages (src/app/)
  │     ├── React components (src/components/)
  │     ├── Zustand stores (src/stores/)
  │     └── Platform integrations (src/lib/services/)
  │
  ├── WebSocket  ──────────────────► Real-time Chat
  │
  └── HTTPS API calls
        │
        └── Cloudflare Pages Functions (functions/api/)
              ├── Auth (login, register, tokens)
              ├── Streams (CRUD, status, moderation)
              ├── Chat (messages, moderation, filters)
              ├── Admin (users, roles, layouts)
              ├── Storage (R2 uploads, presigned URLs)
              └── Analytics (metrics, health checks)
                    │
                    ├── Cloudflare KV  (sessions, cache)
                    ├── Cloudflare R2  (files, assets)
                    └── Cloudflare Analytics Engine
```

### Key Architectural Decisions

- **Static Export**: Next.js is configured with `output: "export"` — the build produces a fully static `dist/` folder that Cloudflare Pages serves from its global CDN. No Node.js server runs in production.
- **Serverless API**: All backend logic lives in Cloudflare Pages Functions (`functions/api/`). Each file is a standalone serverless function.
- **Client-Side Auth**: JWT tokens stored in localStorage. Authentication state managed in the Zustand user store.
- **Adaptive Video**: Both HLS.js and DASH.js are bundled so the player can handle streams from any CDN or transcoding setup.

---

## Project Structure

```
untelevised-live/
├── src/
│   ├── app/                   # Next.js App Router pages
│   │   ├── page.tsx           # Homepage — stream player + chat
│   │   ├── admin/             # Admin dashboard
│   │   ├── admin/video/       # Video mode & layout config
│   │   ├── moderation/        # Moderation dashboard
│   │   ├── streams/           # Stream browser
│   │   ├── archive/           # VOD library
│   │   ├── schedule/          # Stream schedule
│   │   ├── creators/          # Creator directory
│   │   ├── submit/            # Stream submission form
│   │   ├── login/             # Authentication pages
│   │   ├── register/
│   │   ├── profile/
│   │   ├── settings/
│   │   └── [legal pages]      # Terms, privacy, DMCA, rules
│   │
│   ├── components/
│   │   ├── video/             # HLS/DASH/embed players
│   │   ├── stream/            # Stream grid, wall, controls
│   │   ├── chat/              # Live chat with moderation
│   │   ├── admin/             # Admin UI panels
│   │   ├── moderation/        # Filters, logs, appeals
│   │   ├── auth/              # Login/register forms
│   │   ├── layout/            # Header, footer, navigation
│   │   └── ui/                # Shared Radix UI components
│   │
│   ├── lib/
│   │   ├── services/          # YouTube, Twitch API clients
│   │   ├── chat-client.ts     # WebSocket management
│   │   ├── composition-engine.ts  # Grid layout logic
│   │   ├── video-mode-manager.ts  # Primary/wall mode switching
│   │   ├── r2-storage.ts      # R2 upload/download helpers
│   │   └── auth-api.ts        # Auth request helpers
│   │
│   ├── hooks/
│   │   ├── useVideoMode.ts    # Video display mode hook
│   │   ├── useUnTelevised.ts  # Core app state hook
│   │   └── useCloudflareChat.ts  # Chat integration hook
│   │
│   ├── stores/
│   │   ├── user-store.tsx     # Auth state, profile, roles
│   │   ├── chat-store.tsx     # Messages, active users
│   │   └── stream-store.tsx   # Active streams, quality
│   │
│   └── types/index.ts         # All shared TypeScript types
│
├── functions/
│   └── api/
│       ├── auth/              # login, register, refresh, profile
│       ├── admin/             # users, roles, stream approval
│       ├── chat/              # messages, moderation, filters
│       ├── moderation/        # appeals, warnings, logs
│       ├── storage/           # R2 file operations
│       ├── streams.ts         # Stream CRUD
│       ├── video-mode.ts      # Layout configuration API
│       ├── analytics.ts       # Event tracking
│       └── health.ts          # Health check
│
├── docs/
│   ├── DEPLOYMENT.md          # Cloudflare deployment guide
│   ├── DEVELOPMENT.md         # Local dev setup
│   └── SOCIAL_MEDIA_INTEGRATION.md
│
├── wrangler.toml              # Cloudflare Workers/Pages config
├── next.config.js             # Next.js static export config
├── tailwind.config.js         # Theme (colors, fonts)
├── tsconfig.json
└── package.json
```

---

## Local Development

### Prerequisites

- Node.js >= 18.0.0
- pnpm (preferred) or npm
- A Cloudflare account (for deploying functions/KV/R2)

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Copy environment file
cp .env.example .env.local

# 3. Fill in your values in .env.local (see Environment Variables below)

# 4. Start the dev server
pnpm dev
```

The frontend runs at `http://localhost:3000`. Note that Cloudflare Functions (the API) don't run in the Next.js dev server — for full local API testing use Wrangler:

```bash
pnpm run preview    # Runs both Next.js and Wrangler Pages dev together
```

### Common Dev Commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Next.js dev server (frontend only) |
| `pnpm build` | Production static export → `dist/` |
| `pnpm preview` | Full local preview with Cloudflare Functions |
| `pnpm lint` | ESLint |
| `pnpm type-check` | TypeScript check (no emit) |
| `pnpm test` | Jest unit tests |
| `pnpm deploy` | Build + deploy to Cloudflare Pages |

---

## Environment Variables

Set these in `.env.local` for local dev and in the Cloudflare Pages dashboard for production.

```env
# App
NEXT_PUBLIC_APP_URL=https://untelevised.live
NEXT_PUBLIC_WEBSOCKET_URL=wss://untelevised.live

# Storage
NEXT_PUBLIC_R2_PUBLIC_URL=https://pub-[your-id].r2.dev

# Default stream
DEFAULT_HLS_URL=https://live.untelevised.live/hls.m3u8

# Platform API keys
YOUTUBE_API_KEY=
TWITCH_CLIENT_ID=
TWITCH_CLIENT_SECRET=

# Auth
JWT_SECRET=

# Cloudflare (set in wrangler.toml or dashboard, not .env)
# KV_NAMESPACE_ID, R2_BUCKET, ANALYTICS_DATASET
```

Platform-specific keys (YouTube, Twitch, Facebook) are optional — the platform integration degrades gracefully if a key is missing.

---

## Deployment

The site deploys to **Cloudflare Pages**. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full guide.

### Quick Deploy

```bash
pnpm build    # Generates dist/
pnpm deploy   # Uploads dist/ + functions/ to Cloudflare Pages
```

Cloudflare Pages also auto-deploys on push to `main` if the GitHub integration is connected.

### Cloudflare Resources Required

| Resource | Purpose | Config |
|----------|---------|--------|
| Pages project | Hosts the site | Cloudflare dashboard |
| KV Namespace | Sessions, stream state, cache | `wrangler.toml` → `[[kv_namespaces]]` |
| R2 Bucket | File uploads (`untelevised-live`) | `wrangler.toml` → `[[r2_buckets]]` |
| Analytics Engine | Metrics & event tracking | `wrangler.toml` → `[[analytics_engine_datasets]]` |

All bindings are declared in `wrangler.toml` and available to Functions as environment bindings.

---

## User Roles & Permissions

| Role | Capabilities |
|------|-------------|
| Guest | Watch streams, view chat |
| User | Chat, submit streams, manage own profile |
| Moderator | Ban/warn users, delete messages, view logs |
| Admin | Full access — stream approval, layout control, user/role management |

Roles are stored in the KV session and enforced on every API Function. The frontend also gates UI based on role from the Zustand user store.

---

## Video Modes

Admins configure how video displays for all viewers via the admin video page (`/admin/video`):

- **Primary Mode** — one featured stream plays full-width
- **Stream Wall** — a grid of simultaneous streams; layouts include `1x1`, `2x1`, `2x2`, `3x3`, and custom

The selected mode and active stream IDs are stored in KV and served to all clients on load, so every visitor sees the same curated experience.

---

## Chat System

- WebSocket connection established on page load
- Messages broadcast to all connected clients in real time
- Moderators can delete messages, warn users, or temporarily mute
- Keyword filter lists are configurable per admin from the moderation dashboard
- Rate limiting and slow-mode controls prevent spam
- Guest users can read chat; posting requires a registered account

---

## Moderation Workflow

1. Users can be warned by moderators — warnings are logged in KV
2. Repeated violations can escalate to mute or ban
3. Banned users see an explanation and a link to submit an appeal
4. Appeals are reviewed in the moderation dashboard (`/moderation`)
5. All mod actions are written to an audit log

---

## Stream Submission

Community members submit streams at `/submit`. Submissions enter a pending queue visible in the admin dashboard. Admins approve, reject, or edit stream metadata before the stream appears in the wall or stream browser.

---

## Maintenance

### Adding a New Platform Integration

1. Add a service file in `src/lib/services/`
2. Export URL validation and embed-URL generation functions
3. Register the platform in `src/types/index.ts` platform enum
4. Add a scraping fallback if the platform blocks direct embeds

### Adding a New API Endpoint

1. Create a new file in `functions/api/` (e.g., `functions/api/feature.ts`)
2. Export `onRequest` (or `onRequestGet`, `onRequestPost`) following the Cloudflare Pages Functions pattern
3. Access KV/R2/Analytics via `context.env` bindings declared in `wrangler.toml`
4. The endpoint is automatically available at `/api/feature`

### Adding a New Page

1. Create a directory under `src/app/` with a `page.tsx`
2. Since the site uses static export, avoid `getServerSideProps` — use client-side data fetching or `useEffect`
3. Gate the page with role checks using the Zustand user store if it's protected

### Updating KV or R2 Bindings

Edit `wrangler.toml`, then run `pnpm deploy`. New bindings also need to be added to the Cloudflare Pages project settings in the dashboard.

### Rotating Secrets

Update the value in the Cloudflare Pages environment variables dashboard and redeploy. For `JWT_SECRET`, rotating invalidates all active sessions — all users will need to log in again.

---

## Key Files Quick Reference

| File | What it controls |
|------|----------------|
| [wrangler.toml](wrangler.toml) | All Cloudflare bindings (KV, R2, Analytics, Durable Objects) |
| [next.config.js](next.config.js) | Static export, image config, redirects |
| [tailwind.config.js](tailwind.config.js) | Design tokens — colors, fonts, spacing |
| [src/types/index.ts](src/types/index.ts) | Shared TypeScript types for the whole app |
| [src/stores/user-store.tsx](src/stores/user-store.tsx) | Auth state and role-checking logic |
| [src/lib/chat-client.ts](src/lib/chat-client.ts) | WebSocket connection and message handling |
| [src/lib/video-mode-manager.ts](src/lib/video-mode-manager.ts) | Primary vs. Stream Wall mode logic |
| [functions/api/auth/](functions/api/auth/) | All authentication API endpoints |
| [functions/api/admin/](functions/api/admin/) | Admin-only API endpoints |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Full deployment instructions |

---

## Design System

- **Theme**: Dark (backgrounds `dark-900`/`dark-950`) with blue, purple, and orange accents
- **Fonts**: Inter (UI), JetBrains Mono (code), Oswald (display/headings)
- **Components**: Radix UI primitives wrapped with Tailwind utility classes in `src/components/ui/`
- **Animations**: Framer Motion for page/component transitions; `tailwindcss-animate` for micro-animations
- **Responsive**: Mobile-first breakpoints via Tailwind (`sm`, `md`, `lg`, `xl`)

---

## Further Reading

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — step-by-step Cloudflare deploy
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — detailed local dev setup
- [docs/SOCIAL_MEDIA_INTEGRATION.md](docs/SOCIAL_MEDIA_INTEGRATION.md) — platform API integration details
