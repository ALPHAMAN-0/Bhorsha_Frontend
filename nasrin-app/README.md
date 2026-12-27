# Bhorsha Nasrin Ops App

Nasrin's SOS, case, strike, appeal, audit and assigned-case pages live here as a separate Next.js app. Shared UI, session, API gateway and domain types are imported from the parent web app; Nasrin's routes and feature components stay under this folder.

## Run it

Start the backend, then copy `.env.example` to `.env.local` and set `WEB_GATEWAY_SECRET` to the value configured in the backend. Add `http://localhost:3004` to the backend's `CORS_ORIGINS` so the live socket can connect.

```powershell
cd nasrin-app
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
