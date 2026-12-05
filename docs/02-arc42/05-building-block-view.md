# 5. Building block view

This section shows the parts of the app and what each one is responsible for. The diagrams are in the C4 pages, so this section links to them instead of repeating them.

## Level 1: the whole app

The app has two running parts, the browser code and the Next.js server, and a set of shared folders. See [C4 Level 2: Container](../03-c4-model/02-container.md) for the diagram.

| Building block | Responsibility | Source path |
|----------------|----------------|-------------|
| Routes (pages and route handlers) | Pages for each area, the login and session route, and the API gateway | `src/app/` |
| Page guard | Sends visitors to login and each role to its own area | `src/proxy.ts` |
| Feature modules | API calls, hooks and components for one backend module | `src/features/` |
| Layout components | App shell, area menus, user menu, page header and logo | `src/components/layout/` |
| UI kit | Buttons, cards, badges, alerts, dialog, form fields, table and feedback | `src/components/ui/` |
| Shared library | API client, auth helpers, environment, formatting, places and distance | `src/lib/` |

## Level 2: the Next.js Server

The server has the page guard, the session route and the gateway. The component diagram and the full table are in [C4 Level 3, Next.js Server](../03-c4-model/03-component.md#nextjs-server).

| Route file | URL | Responsibility | State |
|------------|-----|----------------|-------|
| `src/proxy.ts` | Runs before `/`, `/login`, `/register`, `/rider/*`, `/driver/*`, `/ops/*` and `/account/*` | Page guard: who is logged in and which area their role may open | Done |
| `src/app/api/session/route.ts` | `/api/session` (GET, POST, DELETE) | Who is logged in, login through the API, logout | Done |
| `src/app/api/v1/[...path]/route.ts` | `/api/v1/*` (GET, POST, PUT, PATCH, DELETE) | Gateway to the API, with the token added on the server | Done |

## Level 2: the Browser App

The browser code has the pages, the layout, the UI kit, the API client and the feature modules. The component diagram and the full table are in [C4 Level 3, Browser App](../03-c4-model/03-component.md#browser-app).

### Routes (pages)

The Route column gives the URL that each file serves. The URLs are not repository paths.

| Route file | URL | Responsibility | State |
|------------|-----|----------------|-------|
| `src/app/layout.tsx` | (root layout) | Fonts, HTML language `en`, the query provider | Done |
| `src/app/providers.tsx` | (provider) | TanStack Query client with a 15-second stale time | Done |
| `src/app/page.tsx` | `/` | Public landing page. Signed-in users are sent to their area by the page guard. | Done |
| `src/app/map-check/page.tsx` | `/map-check` | Development check of the Google Maps trip planner. Answers 404 in production. | Development only |
| `src/app/rider/payments/page.tsx` | `/rider/payments` | Rider payments and refunds | Placeholder |
| `src/app/driver/earnings/page.tsx` | `/driver/earnings` | Driver earnings and dues | Placeholder |
| `src/app/ops/payments/page.tsx` | `/ops/payments` | All payments, filtered by status | Placeholder |
| `src/app/ops/payments/[id]/page.tsx` | `/ops/payments/{id}` | One payment | Placeholder |
| `src/app/payments/return/page.tsx` | `/payments/return` | bKash return page | Placeholder |

The menus in `src/components/layout/nav-config.ts` link to more pages (for example `/rider/rides`, `/driver/vehicles` and `/ops/users`). None of these exists yet, so the links lead to 404 pages. See [R-01](11-risks-and-technical-debt.md).

### Feature modules

| Feature | Files | Responsibility | State |
|---------|-------|----------------|-------|
| identity | `src/features/identity/api.ts`, `hooks.ts`, `types.ts` | Login, logout, session, register, users, staff accounts and driver checks | API and hooks written. The app uses only the session and logout hooks today (`UserMenu`, `AreaNav`). |
| safety | `src/features/safety/api.ts`, `src/features/safety/components/sos-button.tsx` | SOS alert with the device location, about a ride or without one | Written. Not placed on a page yet. |
| fleet | `src/features/fleet/types.ts` | Vehicle types, seats and the driver profile types | Types only |
| ledger | `src/features/ledger/api.ts`, `src/features/ledger/hooks.ts`, `src/features/ledger/types.ts`, `src/features/ledger/components/` | Payments, earnings, dues and refunds | Empty stubs (`export {}`) with to-do notes, and placeholder components. |
| geo | `src/features/geo/config.ts`, `src/features/geo/types.ts`, `src/features/geo/components/` | Google Maps provider, place search, map, route line and trip planner | In progress. Used only on the map check page. |

Geo components, in the order they nest:

| Component | Path | Responsibility |
|-----------|------|----------------|
| MapsProvider | `src/features/geo/components/maps-provider.tsx` | Loads the Google Maps script once. Shows a warning when the key is missing. |
| PlaceSearch | `src/features/geo/components/place-search.tsx` | Google place search, limited to Bangladesh (`bd`) |
| TripPlanner | `src/features/geo/components/trip-planner.tsx` | Pickup and drop-off pickers, and the trip card |
| RideMap | `src/features/geo/components/ride-map.tsx` | The map, two pins, and the camera |
| RouteLine | `src/features/geo/components/route-line.tsx` | Driving route from Google, drawn on the map |

### Shared library

| Module | Path | Responsibility |
|--------|------|----------------|
| API client | `src/lib/api/client.ts` | Fetch wrapper for the gateway, envelope unwrapping, 401 handling |
| API errors | `src/lib/api/errors.ts` | `ApiError` class and readable messages |
| Cookies | `src/lib/auth/cookies.ts` | Cookie names and the session user type |
| Roles | `src/lib/auth/roles.ts` | Role list, home page per role, area rules |
| Session | `src/lib/auth/session.ts` | Start, refresh and end the session cookies |
| Token | `src/lib/auth/token.ts` | Reads the token claims without checking the signature |
| Environment | `src/lib/env.ts` | `BACKEND_URL` on the server |
| Format | `src/lib/format.ts` | Tk, km, date and time, and humanized labels |
| Geo | `src/lib/geo.ts` | Known Dhaka places, straight-line distance, device location |
| Class names | `src/lib/cn.ts` | Joins class names |

### Layout

| Component | Path | Responsibility |
|-----------|------|----------------|
| AppShell | `src/components/layout/app-shell.tsx` | Frame of signed-in pages. The ops console gets a sidebar. |
| AreaNav | `src/components/layout/area-nav.tsx` | Menu links for one area. Hides admin-only items for other roles. |
| Nav config | `src/components/layout/nav-config.ts` | Links for the rider, driver, ops and account areas |
| UserMenu | `src/components/layout/user-menu.tsx` | Name, role and log out |
| PageHeader | `src/components/layout/page-header.tsx` | Page title, description, actions and back link |
| Logo | `src/components/layout/logo.tsx` | The app logo |

## Important interfaces

- **Session and gateway:** the browser posts the login to `/api/session`, and calls `/api/v1/*` for the data. The gateway forwards the method, the path, the query, the body and the `content-type` header. No other request header is passed on, so a header such as `Idempotency-Key` is dropped (see [R-04](11-risks-and-technical-debt.md)).
- **Map SDK:** the browser loads Google's script through `MapsProvider`. Place search and routes use the same provider.

**Evidence:** `src/app/`, `src/proxy.ts`, `src/features/`, `src/lib/`, `src/components/layout/`, `src/components/ui/`, `src/components/layout/nav-config.ts`
