# LiraPro — منصة أسعار الليرة السورية

منصة ذكية لمتابعة أسعار صرف الليرة السورية والذهب والمعادن بلحظة بلحظة.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/syr-syp run dev` — run the web app (port 19371)
- `pnpm --filter @workspace/mobile run dev` — run the mobile Expo app (port 8083 proxy → 8084 Expo)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Required Secrets

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `SUPABASE_DATABASE_URL`
- `METAL_PRICE_API_KEY` — metals/gold pricing
- `OPENAI_API_KEY` — AI features
- `ADMIN_TOKEN` — admin routes
- `SESSION_SECRET` — express sessions
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` — push notifications (must be 65-byte EC point format via web-push library)
- `VITE_HCAPTCHA_SITE_KEY` — hCaptcha for forms

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, path `/api`)
- DB: PostgreSQL (Supabase) + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Web: React + Vite (port 19371, path `/`)
- Mobile: Expo SDK 54 + expo-router v6 (port 8083, path `/mobile`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/` — Express API server
- `artifacts/syr-syp/` — React/Vite web app
- `artifacts/mobile/` — Expo mobile app (iOS/Android/Web)
- `lib/db/` — Drizzle schema + DB client (reads `SUPABASE_DATABASE_URL`)
- `lib/api-spec/` — OpenAPI YAML spec
- `lib/api-client-react/` — React Query hooks (generated)
- `lib/api-zod/` — Zod schemas (generated)
- `scripts/` — utility scripts

## Mobile App Tabs

1. **الرئيسية (Home)** — live USD/EUR/Gold rates with pull-to-refresh
2. **العملات (Currencies)** — searchable list of all currencies vs SYP
3. **التحويل (Converter)** — currency converter with swap button
4. **الذهب (Gold)** — gold prices by karat (21K, 18K, etc.)

## Architecture decisions

- Mobile Expo app uses a proxy wrapper (`scripts/start-dev.mjs`) that immediately binds port 8083 and proxies to Expo's Metro server on port 8084. This is needed because Replit's workflow health check requires the port to be opened immediately, and Expo's Metro bundler takes ~20s to start.
- DB schema applied via direct SQL to Supabase (drizzle-kit push doesn't work in non-TTY). Tables: users, price_alerts, vendor_profiles, vendor_prices, vendor_applications, rate_overrides, override_history, push_subscriptions, user_sessions, notification_log, user_prefs.
- VAPID keys generated via `web-push` library's `generateVAPIDKeys()` — NOT via WebCrypto (produces wrong key format).
- API server reads `SUPABASE_DATABASE_URL` env var (lib/db/src/index.ts).

## Product

- Real-time Syrian Pound (SYP) exchange rates vs USD, EUR, GBP, TRY, SAR, AED, etc.
- Live gold prices by karat (21K, 18K, 24K, etc.) in SYP and USD
- Currency converter
- Mobile app (iOS/Android/Web via Expo)
- Price alerts, vendor profiles, push notifications

## User preferences

_Populate as you build._

## Gotchas

- Do NOT run `drizzle-kit push` in non-TTY — use direct SQL via Supabase client
- VAPID keys must be exactly 65 bytes (EC public key) — generate with `web-push.generateVAPIDKeys()`
- Mobile dev script uses wrapper: `node scripts/start-dev.mjs` (not `expo start` directly)
- `pnpm --filter @workspace/mobile install` to install mobile deps
- bootstrap.js in artifacts skill is CJS (uses require) but workspace has `"type":"module"` — use bootstrap-legacy.js manually instead of createArtifact() for expo
- Mobile package name must be `@workspace/mobile` (not just `mobile`) for pnpm filter to work

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
