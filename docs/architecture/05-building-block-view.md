# 5. Building block view

## Level 1: the app

```mermaid
flowchart TB
    routes["src/app: pages and route handlers"]
    guard["src/proxy.ts: page guard"]
    features["src/features: one folder per backend module"]
    components["src/components: layout and UI kit"]
    lib["src/lib: API client, auth, env, format, geo"]

    routes --> features
    routes --> components
    routes --> lib
    guard --> lib
    features --> lib
    components --> lib
```

| Block | Responsibility | Source path |
|-------|----------------|-------------|
| Routes (pages and route handlers) | Pages for each area, the login and session route, and the API gateway | `src/app/` |
| Page guard | Sends visitors to login and each role to its own area | `src/proxy.ts` |
| Feature modules | API calls, hooks and components for one backend module | `src/features/` |
| Layout components | App shell, area menus, user menu, page header, logo | `src/components/layout/` |
| UI kit | Buttons, cards, badges, alerts, dialog, form fields, table, feedback | `src/components/ui/` |
| Shared library | API client, auth helpers, environment, formatting, places and distance | `src/lib/` |

## Level 2: routes

The Route column gives the URL that each file serves. The URLs are not repository paths.

| Route file | URL | Responsibility | State |
|------------|-----|----------------|-------|
| `src/app/layout.tsx` | (root layout) | Fonts, HTML language en, provider | Done |
| `src/app/providers.tsx` | (provider) | TanStack Query client with a 15-second stale time | Done |
| `src/app/page.tsx` | landing page at the root URL | Public landing page | Done |
| `src/app/api/session/route.ts` | session route under /api | Login, who am I, logout | Done |
| `src/app/api/v1/[...path]/route.ts` | gateway under /api/v1 | Gateway to the API | Done |
| `src/app/map-check/page.tsx` | map check page | Development check of the Google Maps trip planner. Answers 404 in production. | Development only |
| `src/app/rider/payments/page.tsx` | rider payments page | Rider payments | Placeholder |
| `src/app/driver/earnings/page.tsx` | driver earnings page | Driver earnings | Placeholder |
| `src/app/ops/payments/page.tsx` | ops payments page | All payments | Placeholder |
| `src/app/ops/payments/[id]/page.tsx` | ops payment page with an id | One payment | Placeholder |
| `src/app/payments/return/page.tsx` | payments return page | bKash return page | Placeholder |

## Level 2: feature modules

| Feature | Files | Responsibility | State |
|---------|-------|----------------|-------|
| identity | `src/features/identity/api.ts`, `src/features/identity/hooks.ts`, `src/features/identity/types.ts` | Login, logout, register, users, staff accounts, driver checks | API and hooks written. No page uses the user or driver hooks yet. |
| safety | `src/features/safety/api.ts`, `src/features/safety/components/sos-button.tsx` | SOS alert with device location | Written. Not placed on a page yet. |
| fleet | `src/features/fleet/types.ts` | Vehicle types, seats, driver profile types | Types only |
| ledger | `src/features/ledger/api.ts`, `src/features/ledger/hooks.ts`, `src/features/ledger/types.ts`, `src/features/ledger/components/` | Payments, earnings, dues, refunds | Stubs and placeholder components. Each file has a TODO. |
| geo | `src/features/geo/config.ts`, `src/features/geo/types.ts`, `src/features/geo/components/` | Google Maps provider, place search, map, route line and trip planner | In progress |

Geo components, in the order they nest:

| Component | Path | Responsibility |
|-----------|------|----------------|
| MapsProvider | `src/features/geo/components/maps-provider.tsx` | Loads the Google Maps script once. Shows a warning when the key is missing. |
| PlaceSearch | `src/features/geo/components/place-search.tsx` | Google place search, limited to Bangladesh |
| TripPlanner | `src/features/geo/components/trip-planner.tsx` | Pickup and drop-off pickers and the trip card |
| RideMap | `src/features/geo/components/ride-map.tsx` | The map, two pins, and the camera |
| RouteLine | `src/features/geo/components/route-line.tsx` | Driving route from Google, drawn on the map |

## Level 2: shared library

| Module | Path | Responsibility |
|--------|------|----------------|
| API client | `src/lib/api/client.ts` | Fetch wrapper for the API gateway, envelope unwrapping, 401 handling |
| API errors | `src/lib/api/errors.ts` | `ApiError` class and readable messages |
| Cookies | `src/lib/auth/cookies.ts` | Cookie names and the session user type |
| Roles | `src/lib/auth/roles.ts` | Role list, home page per role, area rules |
| Session | `src/lib/auth/session.ts` | Start, refresh and end the session cookies |
| Token | `src/lib/auth/token.ts` | Reads the token claims without checking the signature |
| Environment | `src/lib/env.ts` | `BACKEND_URL` on the server |
| Format | `src/lib/format.ts` | Tk, km, date and time, and humanized labels |
| Geo | `src/lib/geo.ts` | Known Dhaka places, straight-line distance, device location |
| Class names | `src/lib/cn.ts` | Joins class names |

## Level 2: layout

| Component | Path | Responsibility |
|-----------|------|----------------|
| AppShell | `src/components/layout/app-shell.tsx` | Frame of signed-in pages. Ops gets a sidebar. |
| AreaNav | `src/components/layout/area-nav.tsx` | Menu links for one area. Hides admin-only items for others. |
| Nav config | `src/components/layout/nav-config.ts` | Links for the rider, driver, ops and account areas |
| UserMenu | `src/components/layout/user-menu.tsx` | Name, role and log out |
| PageHeader | `src/components/layout/page-header.tsx` | Page title, description, actions and back link |
| Logo | `src/components/layout/logo.tsx` | The app logo |

The ops menu and the rider and driver menus link to pages that do not exist yet. See [section 11](11-risks-and-technical-debt.md).
