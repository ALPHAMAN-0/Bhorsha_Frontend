# Bhorsha Support App

The SOS, case, strike, appeal, audit and assigned-case pages live here as a separate Next.js app. Shared UI, session, API gateway and domain types are imported from the parent web app; support routes and feature components stay under this folder.

## Run it

Start the backend, then copy `.env.example` to `.env.local`. The backend repository defaults to `http://localhost:3000`; update `BACKEND_URL` and `NEXT_PUBLIC_API_ORIGIN` if it runs elsewhere. Add `http://localhost:3004` to the backend's `CORS_ORIGINS` so the live socket can connect. If you configure `WEB_GATEWAY_SECRET`, use the same value in both apps.

```powershell
cd support-app
pnpm install
pnpm dev
```

Open `http://localhost:3004`. The supported routes are `/ops/sos`, `/ops/cases`, `/ops/cases/[id]`, `/ops/appeals`, `/ops/strikes`, `/ops/audit-logs`, and `/ops/support`.

## Check it

```powershell
pnpm lint
pnpm typecheck
pnpm build
```
