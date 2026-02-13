# Travel Buddy 

Travel Buddy is a cross-platform travel companion app (Web + Android via Capacitor) that uses **Supabase** for authentication, database storage, and real-time features.

At a glance:
- **Frontend**: Vite + React + TypeScript + Tailwind + shadcn-ui
- **Mobile**: Capacitor (Android project included)
- **Backend (primary data layer)**: Supabase Auth + Postgres + RLS + RPC + Realtime
- **Optional API**: Express/Node backend exists in `backend/` (not required for the Supabase-direct flow)

## System overview

The app is structured around these core subsystems:

1. **Auth & Profiles (Supabase)**
	- Email/password auth + OAuth (Google/Facebook)
	- Profiles stored in `users` table and related tables (interests/languages)

2. **Community / Feedback (Supabase)**
	- Posts, ratings, likes, replies, bookmarks, reports
	- Aggregations and toggle operations implemented as SQL RPC functions
	- Real-time feed updates via Supabase Realtime subscriptions

3. **Travel Mates + Notifications (Supabase)**
	- Mate requests and status updates
	- Notifications created automatically via database triggers
	- Notifications delivered instantly in the UI via subscriptions

4. **Trips / Destinations / Matching (varies)**
	- The repo contains an Express API (`backend/`) with routes for trips/destinations/matches/payments.
	- Current frontend flow focuses heavily on Supabase-direct features.

## Quick start (web)

### Prerequisites
- Node.js 18+ recommended
- npm (or bun/pnpm if you prefer)

### 1) Install dependencies
```bash
npm install
```

### 2) Configure environment
Copy `.env.example` to `.env` and set the keys:

```dotenv
# Optional (only if you run the Express API in backend/)
VITE_API_URL=http://localhost:3001/api

# Required (Supabase)
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
```

Security note: never put a Supabase `service_role` key in the frontend.

### 3) Create database tables (Supabase)

You have two options:

- **One-shot (recommended)**: run `backend/supabase-complete-schema.sql` in Supabase SQL Editor.
- **Feature-by-feature**: follow the setup docs below and run the smaller SQL files (community, travel mates, notifications, etc.).

If you’re just getting started with profiles, see `START_HERE.md`.

### 4) Run the app
```bash
npm run dev
```

Vite is configured to run on **http://localhost:8080**.

Useful checks:
- `http://localhost:8080/debug` — database connection tester

## Android (Capacitor)

```bash
npx cap sync android
npx cap open android
```

If you changed icons/splash, run sync again.

## Optional: run the Express API (backend/)

Only needed if you actively use the Express endpoints (trips/destinations/matches/payments).

```bash
cd backend
npm install
npm run dev
```

Defaults:
- API: `http://localhost:3001`
- Health: `GET /health`

If you use the API with the Vite dev server, set `FRONTEND_URL=http://localhost:8080` in `backend/.env`.

## Setup guides (recommended reading order)

- Getting profiles saving to DB: `START_HERE.md`
- Supabase keys / direct client mode: `SUPABASE_SETUP.md`
- Full DB checklist: `DATABASE_SETUP_CHECKLIST.md`
- Community / feedback system: `COMMUNITY_SYSTEM_SETUP.md`
- Notifications system: `NOTIFICATIONS_SETUP.md`
- OAuth (Google/Facebook): `OAUTH_SETUP.md`
- Google Maps (Create Trip / destination search): `GOOGLE_MAPS_SETUP.md`
- Travel mates feature notes: `TRAVEL_MATES_FEATURE.md`
- App icon and splash: `ICON_SETUP.md`

## Repo layout

- `src/` — React app (screens, services, UI components)
- `src/lib/supabase.ts` — Supabase client initialization
- `backend/` — optional Express API + SQL schemas
- `android/` — Capacitor Android project

## Troubleshooting

- **Supabase errors / empty data**: confirm RLS policies + run the schema SQL.
- **OAuth redirect issues**: update provider redirect URLs to match your dev URL (default `http://localhost:8080`).
- **Community/notifications not updating**: confirm the schema files for those features were executed and the RPC functions exist.
