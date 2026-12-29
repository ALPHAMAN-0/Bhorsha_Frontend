# 2. Architecture constraints

This section lists the limits that the code and the team must work within.

## Technical constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| Node.js 20.9 or newer | README (Prerequisites). Next.js 16 needs it. |
| pnpm as the package manager, version 12.16.1 | `packageManager` in `package.json` |
| Next.js 16.4.6 with the App Router. The page guard is `src/proxy.ts`, not middleware. | `package.json`, `src/proxy.ts`, [ADR-0002](../04-adr/0002-use-nextjs-app-router.md) |
| Cache Components are on (`cacheComponents: true`). Route params, cookies and API answers are runtime data and need `<Suspense>`. The rest of a page is static. | `next.config.ts`, for example `src/app/ops/users/[id]/page.tsx`, [ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md) |
| React 19.3.0 and TypeScript 5 in strict mode, with the `@/*` path alias for `src/` | `package.json`, `tsconfig.json` |
| Tailwind CSS 4 runs through the Turbopack loader for CSS | `next.config.ts`, `package.json` |
| The dev server and the production server both use port 3001 | `package.json` scripts |
| The API is a NestJS REST API under the path `/api/v1`, reached through `BACKEND_URL` | README, `src/lib/env.ts` |
| The API's access token lasts 15 minutes. Its refresh token works once, and a second use ends the login. | README, `src/lib/api/keep-alive.ts`, [ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md) |
| The API refuses to book, join, accept or pay without an `Idempotency-Key` header | `src/lib/api/client.ts`, [ADR-0012](../04-adr/0012-idempotency-key-with-every-write.md) |
| Live changes come from Socket.IO on the API's own address. The API must list this app in `CORS_ORIGINS`. | README, `src/features/realtime/config.ts`, [ADR-0010](../04-adr/0010-live-socket-with-one-time-tickets.md) |
| The app needs a host that runs a Next.js server, or one that runs containers. A static export is not enough, because the cookies and the gateway live on the server. | README sections "Hosting" and "Docker", `src/app/api/`, `Dockerfile` |
| Next.js keeps up to three pages that were left, with everything in them. What was sent there has to be put away. | `next.config.ts` (`cacheComponents`), [ADR-0019](../04-adr/0019-put-away-what-was-sent-when-a-page-is-left.md) |
| `NEXT_PUBLIC_` variables are built into the browser code. A change needs a new build. | README, `.env.example` |
| Google Maps JavaScript API, Places API (New) and Routes API, with region `BD`, when a key is set. Free public map servers when not. | README, `src/features/geo/config.ts`, `src/features/trips/components/dhaka-map.tsx`, [ADR-0008](../04-adr/0008-openstreetmap-maps-without-a-google-key.md) |
| Phone numbers follow the Bangladesh mobile pattern (`+8801`, then a digit from 3 to 9, then eight digits) | `src/lib/phone.ts` |
| Money is in Tk, and times are shown in the Asia/Dhaka time zone | `src/lib/format.ts` |
| Google Fonts (Plus Jakarta Sans, Hind Siliguri and Geist Mono) are loaded with `next/font/google` | `src/app/layout.tsx`. The build needs network access to fetch them (inferred). |

## Organisational constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| The platform has three repositories. The API is in Bhorsha_Backend. The database image is built in Backend_DB_Bhorsha. This repository is the app. | README (the table of repositories) |
| The API paths follow the backend's Swagger document | Comments in `src/lib/api/client.ts` and `src/features/identity/api.ts` |
| The backend owns the business rules | [ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md) |
| The local demo data comes from the database image | README, section "Logging in". The demo accounts are not copied into these docs. |
| The code is MIT licensed | `LICENSE` |

## Convention constraints

| Constraint | Background / evidence |
|------------|-----------------------|
| One folder per subject under `src/features/`. Files are `api.ts`, `hooks.ts`, `types.ts` and `components/` where the subject needs them. | [ADR-0013](../04-adr/0013-feature-folders-by-subject.md), README section "Project Structure" |
| Changes go through a branch and a pull request. `main` is protected. | README |
| CI runs types, lint, tests and the build on every push and pull request, and builds and starts the container image. On `main` it then deploys the web app and publishes the image. | `.github/workflows/ci.yml` |
| The `server-only` and `client-only` modules mark code that must run on one side only | `src/lib/env.ts`, `src/lib/auth/session.ts` and `src/lib/api/client.ts` import them. Neither package is listed in `package.json`: Next.js provides them, and the tests use `test/empty.ts` for them (`vitest.config.mts`). |
| `AGENTS.md` says this Next.js version has breaking changes. It asks contributors to read the Next.js docs in `node_modules`. | `AGENTS.md`, [ADR-0002](../04-adr/0002-use-nextjs-app-router.md) |
| Lint uses ESLint 9 with the Next.js core web vitals and TypeScript rules | `eslint.config.mjs`, `package.json` (`lint` script) |
| Most files in `src/` use single quotes, semicolons and `export function` for components. No formatter config is in the repository. | Observed in `src/app/page.tsx` and `src/components/ui/button.tsx`. The config files at the root use double quotes. |

**Evidence:** `package.json`, `next.config.ts`, `tsconfig.json`, `.env.example`, `eslint.config.mjs`, `AGENTS.md`, `LICENSE`, `src/lib/env.ts`, `src/lib/phone.ts`, `src/lib/format.ts`, `src/app/layout.tsx`, `.github/workflows/ci.yml`
