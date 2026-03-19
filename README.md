# Productivity Goals and Habits Tracker

`Productivity Goals and Habits Tracker` is a mobile-first productivity app for tracking habits, goals, and daily tasks in one interface. The project is built on Next.js and already includes a polished Russian-language UI, PWA assets, Prisma schema, and API groundwork for a fuller server-backed version.

## What the app does

- Tracks habits with icons, streak calculation, and per-day completion history
- Manages long-term goals with deadlines, progress, and status labels
- Keeps a separate task list with priorities, due dates, and completion state
- Shows a compact dashboard with daily stats, reminders, and motivational highlights
- Includes onboarding screens for login and registration inside the app flow
- Ships with PWA metadata, icons, and standalone build configuration

## Current architecture

The current UI is already usable as an MVP, but it is important to describe it accurately:

- The main frontend stores the active user, habits, goals, and tasks in `localStorage`
- Prisma models and API routes are present for users, sessions, habits, goals, tasks, and notifications
- The authentication and database layer are scaffolded, but the main page is not yet wired to those API routes

In other words: this repository already contains both a working frontend and the backend foundation for the next iteration.

## Tech stack

- Next.js 16 + React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui + Radix UI
- Prisma + SQLite
- Bun lockfile included, but local development can also be done with npm

## Local start

1. Install dependencies:

```bash
npm install
```

2. Create the local environment file:

```bash
cp .env.example .env.local
```

3. Initialize the SQLite schema:

```bash
npx prisma db push
```

4. Run the app:

```bash
npm run dev
```

The app will start on `http://localhost:3000`.

## Available scripts

```bash
npm run dev
npm run build
npm run lint
npm run db:push
npm run db:generate
npm run db:migrate
npm run db:reset
```

## Project structure

- `src/app/page.tsx` - main mobile-first application UI
- `src/app/api/*` - API routes for auth, habits, goals, tasks, notifications, and user profile
- `prisma/schema.prisma` - database models
- `public/` - PWA icons, manifest, and public assets
- `.zscripts/` - local helper scripts for install, build, and service startup
- `Caddyfile` - reverse proxy config for server deployment

## Notes for deployment

- `next.config.ts` is configured for `output: "standalone"`
- Production build copies public assets and static files into the standalone output
- `npm run start` currently expects the standalone server after build

## Why this repo is useful

This repository is a good base for a serious productivity product because it already combines:

- a finished visual shell,
- habit/goal/task domain modeling,
- PWA packaging,
- and backend scaffolding ready for integration.

The next practical step would be connecting the frontend state to the existing Prisma-backed API routes.
