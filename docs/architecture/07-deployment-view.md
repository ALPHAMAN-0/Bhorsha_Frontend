# 7. Deployment view

## Build and run

The README gives these commands. The `package.json` scripts match them.

| Step | Command | Result |
|------|---------|--------|
| Install | `pnpm install` | Installs the locked dependencies from `pnpm-lock.yaml` |
| Configure | copy the example env file to the local env file that the README names | Creates the local settings file. The local file is ignored by git. |
| Develop | `pnpm dev` | Development server at port 3001 |
| Build | `pnpm build` | Production build (`next build`) |
| Serve | `pnpm start` | Serves the production build at port 3001 |
| Lint | `pnpm lint` | ESLint |
| Type check | `pnpm typecheck` | Generates route types, then runs `tsc --noEmit` |

The API must run first. The README says to start it on port 3000 with the database image. The code default for `BACKEND_URL` is port 3002. See [section 11](11-risks-and-technical-debt.md).

## Environment variables

Only names are listed here. Values are set by each environment.

| Variable | Read by | Where | Purpose |
|----------|---------|-------|---------|
| `BACKEND_URL` | Server only (`src/lib/env.ts`) | Runtime | Base URL of the API, without the /api/v1 part. Default in code: localhost, port 3002. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Browser (`src/features/geo/config.ts`) | Build time | Google Maps browser key. Empty by default. Without it, the map shows a warning. |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Browser | Build time | Map ID for the pins. Default in code: `DEMO_MAP_ID`. |
| `NODE_ENV` | Set by Next.js | Runtime | In production the session cookies get the `secure` flag, and the map check page answers 404. |

## Hosting and containers

The repository has no Dockerfile, no CI workflow and no hosting configuration file. (inferred from the file list.) The hosting target is not defined in the repository. Any host that runs a Node.js 20.9 or newer server can run `pnpm start`, as long as the API is reachable from the server at `BACKEND_URL`.

The database runs in the Docker image that the README names, built from the Backend_DB_Bhorsha repository. The app does not depend on the image directly.

## Notes for production

- Session cookies have the `secure` flag only in production. Serve the app over HTTPS.
- A change to any `NEXT_PUBLIC_` variable needs a new build.
- The Google key is public in the browser. Restrict it by website and by API, as `.env.example` and `doc/MapAPI.md` describe.
- The build fetches Geist fonts from Google through next/font/google (inferred). The build machine needs network access.
