# 4. Solution strategy

This section gives the main choices that answer the quality goals in section 1. Each choice links to the decision record when there is one.

| Goal or problem | Approach | Where it lives | Decision |
|-----------------|----------|----------------|----------|
| One app for four kinds of user, with server-side pages and cookies | Next.js 16 App Router with React 19 and TypeScript 5 | `src/app/`, `next.config.ts` | [ADR-0002](../04-adr/0002-use-nextjs-app-router.md) |
| The tokens never reach page scripts (security goal) | REST calls go to the app's own origin. The server keeps both tokens in httpOnly cookies and adds the access token to each API call. | `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/` | [ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md) |
| A login outlives the 15-minute token (reliability goal) | The browser renews the login, one tab at a time | `src/lib/api/keep-alive.ts`, `src/app/api/session/refresh/route.ts` | [ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md) |
| A ride changes while the rider looks at it | A Socket.IO connection to the API, opened with a one-time ticket. An event mostly means "read again". Without the connection the ride and the SOS list ask every few seconds. | `src/features/realtime/`, `src/features/trips/use-ride-live.ts` | [ADR-0010](../04-adr/0010-live-socket-with-one-time-tickets.md) |
| A retry never books or pays twice (reliability goal) | The API client sends an idempotency key with every write | `src/lib/api/client.ts`, `src/lib/api/idempotency.ts` | [ADR-0012](../04-adr/0012-idempotency-key-with-every-write.md) |
| Rules are enforced once, by the backend (maintainability goal) | The frontend shows data and checks roles only to choose pages and menus | `src/proxy.ts`, `src/lib/auth/roles.ts` | [ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md) |
| Server data is cached and refreshed predictably (performance goal) | TanStack Query hooks per feature, 15-second stale time | `src/app/providers.tsx`, the hooks files in `src/features/` | [ADR-0005](../04-adr/0005-tanstack-query-for-server-state.md) |
| The first data of an ops page is on the screen quickly, also on a slow line (performance goal) | The frame of the page is static. The server reads the first data and streams it into the frame, and the browser goes on from there. | `src/lib/api/prefetch.tsx`, `src/lib/api/use-read.ts`, the `reads.ts` files in `src/features/` | [ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md) |
| A form says what is wrong before it is sent, with the same rules as the API (reliability goal) | A schema with Zod Mini for each form. It is loaded when somebody uses the form, so the page stays small. | `src/lib/forms/`, the `forms.ts` files in `src/features/` | [ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md) |
| Each ride can be opened by its address, also after a reload | A page for each step of a ride. The planned trip stays in the tab until a driver has the ride or the rider logs out. | `src/app/rider/`, `src/features/rider/trip-plan.ts` | [ADR-0018](../04-adr/0018-a-page-for-each-step-of-a-ride.md) |
| Nobody takes an old answer for a new one, for example after an SOS (reliability goal) | Next.js keeps the pages that were left. What was sent is put away at that moment. | `src/lib/use-on-leave.ts` | [ADR-0019](../04-adr/0019-put-away-what-was-sent-when-a-page-is-left.md) |
| Real places and road routes, also without a bill | Riders: Google Maps when a key is set, and without one Leaflet with OpenStreetMap, Photon, Nominatim and OSRM. The ops console: always Leaflet with OpenStreetMap. | `src/features/geo/`, `src/features/trips/components/location-picker.tsx`, `src/features/trips/geocoding.ts`, `src/features/realtime/components/live-map.tsx` | [ADR-0008](../04-adr/0008-openstreetmap-maps-without-a-google-key.md) |
| An app on the phone's home screen that never shows an old fare | A web app manifest, and a service worker that stores only an offline page | `src/app/manifest.ts`, `public/sw.js` | [ADR-0011](../04-adr/0011-offline-page-only-in-the-service-worker.md) |
| Several people work on the app at the same time (maintainability goal) | One feature folder per subject | `src/features/` | [ADR-0013](../04-adr/0013-feature-folders-by-subject.md) |
| Changes do not break what works (maintainability goal) | Vitest with two projects: logic in plain Node, components in jsdom. CI runs them with types, lint and the build. | `vitest.config.mts`, `.github/workflows/ci.yml` | Not an ADR: described in [section 8](08-crosscutting-concepts.md#testing) |
| A new version goes online without handwork, and only when all checks have passed (maintainability goal) | Render deploys the API after the checks, and GitHub Actions deploys the web app to Vercel. GitHub proves to Vercel who it is, so no key is stored. | `.github/workflows/ci.yml` | Not an ADR: described in [section 7](07-deployment-view.md#from-main-to-the-live-site) |
| The whole platform starts on one computer with one command | The web app is also a container image. The workflow builds and starts it with every change, and publishes it from `main`. | `Dockerfile`, `.github/workflows/ci.yml` | [ADR-0017](../04-adr/0017-ship-the-web-app-as-a-container-image-too.md) |
| Consistent screens | The colours, sizes and components of the v2 design, on Tailwind CSS 4 with `lucide-react` icons | `src/app/globals.css`, `src/components/ui/`, `src/features/ops/` | Not an ADR: described in [the `siam` part](../parts/siam-branch.md#the-shared-design) |
| An API that sleeps costs a minute, but no login and no second try (reliability goal) | The browser asks until the API is awake, says so, and then sends reads and logins again. Other writes do not wait. | `src/lib/api/wake.ts`, `src/app/api/awake/route.ts` | [ADR-0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md) |
| Errors the user can act on (reliability goal) | The API's message and request ID are shown. A 401 that a renewal cannot fix sends the user to the login page. 4xx errors are not retried. | `src/lib/api/`, `src/components/ui/alert.tsx`, `src/app/providers.tsx` | Not an ADR: a handling pattern, described in [section 8](08-crosscutting-concepts.md) |

## Structure choices

- `src/app/` holds routes only. Feature code lives in `src/features/`, and shared helpers live in `src/lib/`.
- Components that are not tied to a feature live in `src/components/`.
- The path alias `@/` removes long relative paths.

## Open strategy questions

- Which map serves real riders: Google with a bill, or own map servers? The public servers are not made for that. See [R-18 and R-20](11-risks-and-technical-debt.md).
- Do the online services stay on free plans? Then the API sleeps when nobody uses it. See [R-39](11-risks-and-technical-debt.md).

**Evidence:** `next.config.ts`, `src/proxy.ts`, `src/app/api/`, `src/lib/api/`, `src/lib/auth/`, `src/lib/forms/`, `src/app/providers.tsx`, `src/features/`, `src/components/ui/`, `public/sw.js`, `vitest.config.mts`, `.github/workflows/ci.yml`
