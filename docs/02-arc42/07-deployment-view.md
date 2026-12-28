# 7. Deployment view

This section describes how the app runs. The repository does not define a production host, so the view covers local development and what a production host must provide. The diagram is in the [C4 deployment view](../03-c4-model/05-deployment.md).

## Infrastructure

The app is not hosted yet. The repository has no Dockerfile and no hosting configuration. Any host that runs a Node.js 20.9 or newer server can run `pnpm start`. The API must be reachable from that server at `BACKEND_URL`, and from the browser at `NEXT_PUBLIC_API_ORIGIN`.

CI runs on GitHub Actions for every push and pull request: install, types, lint, tests and build, with Node.js 22 (`.github/workflows/ci.yml`). It has two jobs with the same steps, one for the web app and one for the driver app. It does not deploy anything.

The database runs in the Docker image that the README names, built from the Backend_DB_Bhorsha repository. The app does not depend on the image directly.

## Environments

| Environment | Where it runs | How it is reached |
|-------------|---------------|-------------------|
| Local development | The developer's machine, with the API started from Bhorsha_Backend | `http://localhost:3001` |
| CI | GitHub Actions | Not reachable. It only checks the code. |
| Production | Not hosted yet. The README section "Hosting" lists the steps. | Not defined |

## Build and run

The README gives these commands. The `package.json` scripts match them. `pnpm test` was run for these docs on 2026-12-24. CI runs the install, the type check, the lint, the tests and the build. Nobody ran `pnpm dev` or `pnpm start` for these docs.

| Step | Command | Result |
|------|---------|--------|
| Install | `pnpm install` | Installs the locked dependencies from `pnpm-lock.yaml` |
| Configure | Copy `.env.example` to `.env` | Creates the local settings file. `.env` is ignored by git (`.gitignore`). |
| Develop | `pnpm dev` | Development server at port 3001 |
| Build | `pnpm build` | Production build (`next build`) |
| Serve | `pnpm start` | Serves the production build at port 3001 |
| Test | `pnpm test` | Vitest: 232 tests in 35 files on 2026-12-24. No API and no database are needed. |
| Lint | `pnpm lint` | ESLint |
| Type check | `pnpm typecheck` | Generates the route types (`next typegen`), then runs `tsc --noEmit` |

The API must run first. It listens on port 3000 by default, and the code default for `BACKEND_URL` is port 3002. See [R-06 in section 11](11-risks-and-technical-debt.md).

## Configuration

Only the names are listed here. Values are set by each environment and are never written in these docs.

| Environment variable | Purpose | Required |
|----------------------|---------|----------|
| `BACKEND_URL` | Base URL of the API, without the `/api/v1` part. Read on the server only (`src/lib/env.ts`). The code default is `http://localhost:3002`. | Yes for API calls. It has a default. |
| `NEXT_PUBLIC_API_ORIGIN` | Public address of the API for the live connection, without `/api/v1` (`src/features/realtime/config.ts`). In development the default is `http://localhost:3002`. | Yes in a production build. Without it there is no live connection: the pages ask every few seconds instead. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps browser key (`src/features/geo/config.ts`). Empty by default. Without it, the rider gets the Leaflet map and the ops live map shows tables. | No |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Map ID for the pins. The code default is `DEMO_MAP_ID`. | No |
| `NEXT_PUBLIC_DEMO_ACCOUNTS` | `true` shows the demo accounts as one-tap logins in a production build. Only for a demo site ([R-16](11-risks-and-technical-debt.md)). | No |
| `NEXT_PUBLIC_DRIVER_APP_URL` | Address of the driver app, for the button on `/driver`. Without it the page only explains. | No |
| `WEB_GATEWAY_SECRET` | The same value as on the API. With it, the API trusts the visitor's address that this server sends, so its limits count visitors and not this server (`src/lib/api/backend.ts`). | No |
| `NODE_ENV` | Set by Next.js. In production the cookies get the `secure` flag, the service worker is registered, and the map check page answers 404. | Set by the runtime |

## Hosting

The system has three parts to host. On 2026-12-28 only the API was online.

| Part | What the host must do | Settings | State |
|------|-----------------------|----------|-------|
| Bhorsha API | See the [backend's guide](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/bhorsha/doc/DEPLOY.md) | `CORS_ORIGINS` with the addresses of both apps, `PAYMENT_RETURN_URL` for the web app, `DRIVER_PAYMENT_RETURN_URL` for the driver app | Online. It sleeps when nobody uses it, so the first request can take about a minute. |
| Web app | Run a Next.js server, because the login cookies and the gateway live there | `BACKEND_URL` and `NEXT_PUBLIC_API_ORIGIN`, set before the build | Not hosted |
| Driver app (`driver-app/`) | Serve static files. `pnpm build` writes them to the folder `out`. | `NEXT_PUBLIC_API_URL`, set before the build: the address of the API with `/api/v1` | Not hosted |

When the driver app is online, set `NEXT_PUBLIC_DRIVER_APP_URL` in the web app and build it again. Then the button on `/driver` works.

The backend's guide also loads the demo accounts into the online database. Their password is public, and one of them is an admin. Change this before real people use the apps ([R-16](11-risks-and-technical-debt.md)).

## Notes for production

- Session cookies have the `secure` flag only when `NODE_ENV` is `production`. Serve the app over HTTPS.
- A change to any `NEXT_PUBLIC_` variable needs a new build.
- The API needs two settings for this app: its address in `CORS_ORIGINS` for the live connection, and `PAYMENT_RETURN_URL` with the path `/payments/return` for bKash. The backend's own settings are in its [deployment view](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/02-arc42/07-deployment-view.md).
- Set `WEB_GATEWAY_SECRET` only on a host that writes the header `X-Forwarded-For` itself. Otherwise a visitor can choose the address that the API sees.
- Real riders need a Google key or own map servers ([R-18](11-risks-and-technical-debt.md)).
- The Google key is public in the browser. Restrict it by website and by API, as `.env.example` and the README describe. See [R-08](11-risks-and-technical-debt.md).
- The build fetches the Geist fonts from Google through `next/font/google` (inferred). The build machine needs network access.

**Evidence:** `package.json`, `.env.example`, `.gitignore`, `README.md`, `src/lib/env.ts`, `src/features/geo/config.ts`, `src/features/realtime/config.ts`, `src/lib/api/backend.ts`, `.github/workflows/ci.yml`, `src/lib/auth/session.ts`, `src/app/map-check/page.tsx`, `src/app/layout.tsx`, `driver-app/README.md`, `driver-app/next.config.ts`
