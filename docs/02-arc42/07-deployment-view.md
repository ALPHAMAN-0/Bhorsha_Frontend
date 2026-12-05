# 7. Deployment view

This section describes how the app runs. The repository does not define a production host, so the view covers local development and what a production host must provide. The diagram is in the [C4 deployment view](../03-c4-model/05-deployment.md).

## Infrastructure

The repository has no Dockerfile, no compose file, no hosting configuration (for example `vercel.json` or `netlify.toml`), no `Procfile` and no CI workflow. The hosting target is not defined here. Any host that runs a Node.js 20.9 or newer server can run `pnpm start`, as long as the Bhorsha API is reachable from that server at `BACKEND_URL`.

The database runs in the Docker image that the README names, built from the Backend_DB_Bhorsha repository. The app does not depend on the image directly.

## Environments

| Environment | Where it runs | How it is reached |
|-------------|---------------|-------------------|
| Local development | The developer's machine, with the API started from Bhorsha_Backend | `http://localhost:3001` |
| Production | Not defined in the repository | Not defined. The README and the code do not name a host. |

## Build and run

The README gives these commands. The `package.json` scripts match them. They were not run for these docs.

| Step | Command | Result |
|------|---------|--------|
| Install | `pnpm install` | Installs the locked dependencies from `pnpm-lock.yaml` |
| Configure | Copy `.env.example` to `.env` | Creates the local settings file. `.env` is ignored by git (`.gitignore`). |
| Develop | `pnpm dev` | Development server at port 3001 |
| Build | `pnpm build` | Production build (`next build`) |
| Serve | `pnpm start` | Serves the production build at port 3001 |
| Lint | `pnpm lint` | ESLint |
| Type check | `pnpm typecheck` | Generates the route types (`next typegen`), then runs `tsc --noEmit` |

The API must run first. The README says to start it on port 3000 with the database image. The code default for `BACKEND_URL` is port 3002. See [R-06 in section 11](11-risks-and-technical-debt.md).

## Configuration

Only the names are listed here. Values are set by each environment and are never written in these docs.

| Environment variable | Purpose | Required |
|----------------------|---------|----------|
| `BACKEND_URL` | Base URL of the API, without the `/api/v1` part. Read on the server only (`src/lib/env.ts`). The code default is `http://localhost:3002`. | Yes for API calls. It has a default. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps browser key (`src/features/geo/config.ts`). Built into the browser code at build time. Empty by default. Without it, the map shows a warning. | Only for the map features |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Map ID for the pins. The code default is `DEMO_MAP_ID`. | No |
| `NODE_ENV` | Set by Next.js. In production the session cookies get the `secure` flag, and the map check page answers 404. | Set by the runtime |

## Notes for production

- Session cookies have the `secure` flag only when `NODE_ENV` is `production`. Serve the app over HTTPS.
- A change to any `NEXT_PUBLIC_` variable needs a new build.
- The Google key is public in the browser. Restrict it by website and by API, as `.env.example` and `doc/MapAPI.md` describe. See [R-08](11-risks-and-technical-debt.md).
- The build fetches the Geist fonts from Google through `next/font/google` (inferred). The build machine needs network access.

**Evidence:** `package.json`, `.env.example`, `.gitignore`, `README.md`, `src/lib/env.ts`, `src/features/geo/config.ts`, `src/lib/auth/session.ts`, `src/app/map-check/page.tsx`, `src/app/layout.tsx`, `doc/MapAPI.md`
