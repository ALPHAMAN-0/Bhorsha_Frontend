# Bhorsha Support App

The SOS, case, strike, appeal, audit and assigned-case pages live here as a separate Next.js app. Its routes, UI components, session and API gateway code, and support domain modules are all under this folder; the app does not resolve source imports from the parent web app.

## Run it

Start the backend, then copy `.env.example` to `.env.local`. The backend repository defaults to `http://localhost:3000`; update `BACKEND_URL` and `NEXT_PUBLIC_API_ORIGIN` if it runs elsewhere. Add `http://localhost:3004` to the backend's `CORS_ORIGINS` so the live socket can connect. If you configure `WEB_GATEWAY_SECRET`, use the same value in both apps.

```powershell
cd support-app
npx --yes pnpm@12.16.1 install --frozen-lockfile
npm run dev
```

Open `http://localhost:3004`. The supported routes are `/ops/sos`, `/ops/cases`, `/ops/cases/[id]`, `/ops/appeals`, `/ops/strikes`, `/ops/audit-logs`, and `/ops/support`.

## Check it

```powershell
pnpm lint
pnpm typecheck
pnpm build
```
