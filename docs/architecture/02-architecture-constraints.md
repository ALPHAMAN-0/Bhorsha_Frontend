# 2. Architecture constraints

## Technical constraints

| Constraint | Source |
|------------|--------|
| Node.js 20.9 or newer | README (Prerequisites) |
| pnpm as package manager, version 12.16.1 | `packageManager` in `package.json` |
| Next.js 16.4.6 with the App Router. Page guard in `src/proxy.ts`, not middleware. | `package.json`, `src/proxy.ts` |
| Cache Components are on (`cacheComponents: true`). Route params are runtime data and need `<Suspense>`. | `next.config.ts`, placeholder pages |
| Tailwind CSS 4 runs through the Turbopack loader for CSS | `next.config.ts`, `package.json` |
| TypeScript 5 in strict mode, with a path alias for the src folder | `tsconfig.json` |
| Dev server and production server both use port 3001 | `package.json` scripts |
| The API is a NestJS REST API under the path /api/v1, reached through `BACKEND_URL` | README, `src/lib/env.ts` |
| The API issues a JWT that lasts 15 minutes. There is no refresh token. | README, `src/app/api/session/route.ts`, `src/lib/auth/session.ts` (the gateway has no refresh code) |
| `NEXT_PUBLIC_` variables are built into the browser code. A change needs a new build. | README, `.env.example` |
| Google Maps JavaScript API, Places API (New) and Routes API, with region `BD` | README, `src/features/geo/config.ts` |
| Phone numbers follow the Bangladesh mobile pattern (`+8801` then 3 to 9, then 8 digits) | `PHONE_PATTERN` in `src/features/identity/types.ts` |
| Money is in Tk, times are shown in the Asia/Dhaka time zone | `src/lib/format.ts` |
| Google Fonts (Geist) are loaded with next/font/google | `src/app/layout.tsx` (inferred: the build needs network access to fetch them) |

## Organisational constraints

- The platform has three repositories. The API is in Bhorsha_Backend. The database image is in Backend_DB_Bhorsha. This repository is the app. The README links the other two.
- The API paths follow the backend's Swagger document. The code comments say so, for example in `src/lib/api/client.ts`.
- The backend owns the business rules. See [ADR-0004](../adr/0004-frontend-holds-no-business-rules.md).
- The local demo data comes from the database image. The README explains how to start it.

## Convention constraints

- Feature folders mirror backend modules: `src/features/identity`, `safety`, `fleet`, `ledger` and `geo`. Each folder has an api.ts file, a hooks.ts file (where used) and a types.ts file. The file headers say which backend module they mirror.
- The modules `server-only` and `client-only` mark code that must run on one side only. `src/lib/env.ts`, `src/lib/auth/session.ts` and `src/lib/api/client.ts` use them. (inferred) Neither package is listed in `package.json`, so Next.js must provide them.
- `AGENTS.md` states that this Next.js version has breaking changes, and it asks contributors to read the Next.js docs that ship inside node_modules. The convention is recorded here. The docs set was written from the repository's own files only.
- Lint uses ESLint 9 with the Next.js core web vitals and TypeScript rules (`eslint.config.mjs`).
- The code is MIT licensed (`LICENSE`).
