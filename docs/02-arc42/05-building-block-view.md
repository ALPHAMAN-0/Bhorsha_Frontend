# 5. Building block view

This section shows the parts of the app and what each one is responsible for. The diagrams are in the C4 pages, so this section links to them instead of repeating them.

## Level 1: the whole app

The app has two running parts, the browser code and the Next.js server, and a small service worker for the installed app. See [C4 Level 2: Container](../03-c4-model/02-container.md) for the diagram.

| Building block | Responsibility | Source path |
|----------------|----------------|-------------|
| Routes (pages and route handlers) | 40 pages, the pages for loading and for errors, the login routes, the ticket route and the API gateway | `src/app/` |
| Page guard | Sends visitors to login and each role to its own area | `src/proxy.ts` |
| Feature folders | API calls, hooks and components of one subject | `src/features/` |
| Layout components | App shell, ops shell, area menus, user menu, page header, login frame, logo | `src/components/layout/` |
| UI kit | Buttons, links, cards, badges, alerts, dialog, form fields, table, file preview and download | `src/components/ui/` |
| Shared library | API client, reading on the server, login renewal, forms, auth helpers, environment, formatting, places and distance | `src/lib/` |
| Service worker | The offline page of the installed app | `public/sw.js` |

## Level 2: the Next.js Server

The component diagram and the full table are in [C4 Level 3, Next.js Server](../03-c4-model/03-component.md#nextjs-server).

| Route file | URL | Responsibility |
|------------|-----|----------------|
| `src/proxy.ts` | Runs before `/`, `/login`, `/register`, `/rider/*`, `/driver/*`, `/ops/*` and `/account/*` | Page guard: who is logged in and which area their role may open |
| `src/app/api/session/route.ts` | `/api/session` (GET, POST, DELETE) | Who is logged in, login, logout |
| `src/app/api/session/refresh/route.ts` | `/api/session/refresh` (POST) | Changes the refresh token for a new pair |
| `src/app/api/realtime/ticket/route.ts` | `/api/realtime/ticket` (POST) | A one-time ticket for the live connection |
| `src/app/api/awake/route.ts` | `/api/awake` (GET) | Wakes the API up, and says when it answers |
| `src/app/api/v1/[...path]/route.ts` | `/api/v1/*` (GET, POST, PUT, PATCH, DELETE) | Gateway to the API, with the token added on the server |

## Level 2: the Browser App

The component diagram and the full table are in [C4 Level 3, Browser App](../03-c4-model/03-component.md#browser-app).

### Pages

A page file in `src/app/` has only a few lines. It names a component from a feature folder, and what the server reads for it. How each page is made, and why, is in [Rendering and speed](../parts/rendering-and-speed.md#every-page-and-the-reason). The URL column gives the address in the app, not a repository path.

| Area | Page file | URL | What it shows |
|------|-----------|-----|---------------|
| Visitor | `src/app/page.tsx` | `/` | Landing page. A signed-in user is sent to their area. |
| | `src/app/login/page.tsx`, `src/app/login/staff/page.tsx` | `/login`, `/login/staff` | Login of riders and drivers, and the one of the ops console. Both give the reason when the API ended the last login. |
| | `src/app/register/page.tsx`, `src/app/register/driver/page.tsx` | `/register`, `/register/driver` | Sign-up as a rider or as a driver, with a texted code |
| | `src/app/reset-password/page.tsx` | `/reset-password` | A new password with a texted code |
| Rider | `src/app/rider/page.tsx` | `/rider` | Booking, then the ride as it happens |
| | `src/app/rider/share/page.tsx` | `/rider/share` | Seats with drivers who go the same way |
| | `src/app/rider/rides/page.tsx` | `/rider/rides` | Past rides, with receipt and rating |
| | `src/app/rider/payments/page.tsx` | `/rider/payments` | Payments, ride credit and unpaid fees |
| Driver | `src/app/driver/page.tsx` | `/driver` | A link to the driver app |
| | `src/app/driver/earnings/page.tsx` | `/driver/earnings` | Earnings and dues |
| Payment | `src/app/payments/return/page.tsx` | `/payments/return` | The result of a bKash payment. Outside the page guard on purpose. |
| Account | `src/app/account/page.tsx` | `/account` | Own details and emergency contact, and a note while the account is suspended |
| | `src/app/account/cases/page.tsx`, `src/app/account/cases/[id]/page.tsx` | `/account/cases`, `/account/cases/{id}` | Own problem reports |
| | `src/app/account/strikes/page.tsx` | `/account/strikes` | Own strikes and appeals |
| Ops | `src/app/ops/page.tsx` | `/ops` | Dashboard: rides, drivers, open cases and appeals now, and the cases that wait for this officer |
| | `src/app/ops/sos/page.tsx` | `/ops/sos` | All SOS alerts |
| | `src/app/ops/live/page.tsx` | `/ops/live` | Drivers, waiting riders, deep water and SOS alerts on a map, live |
| | `src/app/ops/cases/page.tsx`, `src/app/ops/cases/[id]/page.tsx` | `/ops/cases`, `/ops/cases/{id}` | Case queue, and one case with its evidence |
| | `src/app/ops/support/page.tsx` | `/ops/support` | The cases of one Support Officer. No menu links to it. |
| | `src/app/ops/dispatch/page.tsx` | `/ops/dispatch` | Which drivers were asked for a ride, and what they answered |
| | `src/app/ops/strikes/page.tsx`, `src/app/ops/appeals/page.tsx` | `/ops/strikes`, `/ops/appeals` | Strikes and appeals of all users |
| | `src/app/ops/rides/page.tsx` | `/ops/rides` | All rides |
| | `src/app/ops/payments/page.tsx`, `src/app/ops/payments/[id]/page.tsx` | `/ops/payments`, `/ops/payments/{id}` | Payments, nightly checks and refunds |
| | `src/app/ops/zones/page.tsx`, `src/app/ops/zones/new/page.tsx` | `/ops/zones`, `/ops/zones/new` | No-entry zones |
| | `src/app/ops/floods/page.tsx` | `/ops/floods` | Flood reports. An Admin can remove one. |
| | `src/app/ops/audit-logs/page.tsx` | `/ops/audit-logs` | Who changed what |
| Ops, Admin only | `src/app/ops/users/page.tsx`, `src/app/ops/users/[id]/page.tsx`, `src/app/ops/users/new/page.tsx` | `/ops/users`, `/ops/users/{id}`, `/ops/users/new` | Accounts and their suspensions, and a new staff account |
| | `src/app/ops/drivers/page.tsx`, `src/app/ops/drivers/[id]/page.tsx` | `/ops/drivers`, `/ops/drivers/{id}` | Papers to review, and the verification of a driver |
| | `src/app/ops/fare-rules/page.tsx` | `/ops/fare-rules` | Prices and their history |
| Development | `src/app/map-check/page.tsx` | `/map-check` | Check of the Google key. Answers 404 in production ([R-09](11-risks-and-technical-debt.md)). |

Every link in `src/components/layout/nav-config.ts` has a page. The root layout `src/app/layout.tsx` sets the fonts and the language, and `src/app/providers.tsx` sets up TanStack Query. The rider layout adds the SOS button, and the ops layout adds the SOS alerts. Each area has a page for loading (`loading.tsx`) and one for a fault (`error.tsx`). An unknown address gets `src/app/not-found.tsx`.

### Feature folders

The last column names the module of the backend that answers the calls. The names differ in several places, see [ADR-0013](../04-adr/0013-feature-folders-by-subject.md).

| Folder in `src/features/` | Responsibility | Backend module |
|---------------------------|----------------|----------------|
| `account` | Profile, emergency contact, own reports, own strikes and appeals | identity, trust, trips |
| `audit` | The list of changes | audit |
| `cases` | Case queue, one case with its evidence, strikes and appeals for officers | trust |
| `dashboard` | The numbers and the waiting cases on the first page of the ops console | realtime, trust, fleet |
| `dispatch` | Offers of rides to drivers, and the timeline of one ride | dispatch |
| `fares` | Prices of each vehicle type and their versions | pricing |
| `fleet` | Driver list, papers and verification; the vehicle types | fleet, identity |
| `flood` | Deep water near the rider: report, confirm, deny | flood |
| `geo` | Google Maps for riders: provider, place search, map, route line. The map tiles of OpenStreetMap for the ops maps. | None |
| `identity` | Login, sign-up, password reset, the session, users as API calls | identity, trust |
| `ledger` | Payments, refunds, earnings, dues and the nightly checks | ledger |
| `ops` | Shared parts of the ops pages: lists, filters, dialogs and the clock | None |
| `realtime` | The live connection, the live state and the live map | realtime |
| `safety` | The SOS button of a rider | safety |
| `sos` | SOS alerts and the SOS list for officers | safety |
| `support` | The page with the cases of one Support Officer | trust |
| `trips` | Quote, booking, the ride, sharing, chat, rating, and the map without Google | trips, sharing, dispatch |
| `users` | User list, one user, staff accounts and suspensions | identity, trust |
| `zones` | No-entry zones and flood reports for officers | flood |

The biggest folder is `trips`. Its main parts are:

| Part | Path | Responsibility |
|------|------|----------------|
| BookRideWorkspace | `src/features/trips/components/book-ride-workspace.tsx` | Shows the booking form, or the ride when one is running |
| BookConfirmFlow | `src/features/trips/components/book-confirm-flow.tsx` | Route, vehicle, quote, sharing and the booking |
| LocationPicker | `src/features/trips/components/location-picker.tsx` | Pickup and drop-off, with Google or with Leaflet |
| DhakaMap | `src/features/trips/components/dhaka-map.tsx` | Leaflet map: pins, road, zones, deep water and the driver |
| ActiveRidePanel | `src/features/trips/components/active-ride-panel.tsx` | The ride as it happens: PIN, driver, chat, cancel, SOS |
| ShareRideHub | `src/features/trips/components/share-ride-hub.tsx` | Nearby offers and requests to join |
| `useRideLive` | `src/features/trips/use-ride-live.ts` | Live events of one ride |

### Shared library

| Module | Path | Responsibility |
|--------|------|----------------|
| API client | `src/lib/api/client.ts` | Calls the gateway, opens the envelope, sends the idempotency key |
| Reading for a page | `src/lib/api/read.ts`, `src/lib/api/prefetch.tsx`, `src/lib/api/server-data.tsx`, `src/lib/api/use-read.ts` | What a page reads, on the server for the first view and in the browser after that ([ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md)) |
| Forms | `src/lib/forms/use-form.ts`, `src/lib/forms/fields.ts`, `src/lib/forms/refused-fields.ts` | The state of a form, the common rules, and the refusals of the API beside their fields ([ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md)) |
| Login renewal | `src/lib/api/keep-alive.ts` | Renews the login before a call and after a 401, one tab at a time |
| Wake-up | `src/lib/api/wake.ts`, `src/components/layout/server-starting.tsx` | Waits for an API that sleeps, says so, and makes the call again ([ADR-0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md)) |
| Idempotency keys | `src/lib/api/idempotency.ts` | The key of an action until it has a clear answer |
| API errors | `src/lib/api/errors.ts` | `ApiError` class and readable messages |
| Backend calls | `src/lib/api/backend.ts` | Calls from the server to the API |
| Cookies, session | `src/lib/auth/cookies.ts`, `src/lib/auth/session.ts` | Names, lifetimes and options of the three cookies |
| Roles, token | `src/lib/auth/roles.ts`, `src/lib/auth/token.ts` | Home page and area of each role; the claims of the token, without a check of the signature |
| Same-origin check | `src/lib/security/same-origin.ts` | Refuses writes from other sites |
| Environment | `src/lib/env.ts` | `BACKEND_URL` on the server |
| Format, phone, query params | `src/lib/format.ts`, `src/lib/phone.ts`, `src/lib/query-params.ts` | Tk, km and Dhaka time; phone numbers; filters in the address of a page |
| Geo | `src/lib/geo.ts` | 24 known Dhaka places, straight-line distance, device location |

## Important interfaces

- **Gateway:** the browser calls `/api/v1/*` for the data. The gateway passes on the method, the path, the query, the body, and the headers `content-type` and `idempotency-key`. No other header of the page reaches the API.
- **Live connection:** `useLiveSocket()` in `src/features/realtime/use-live-socket.ts` opens one namespace of the API with a fresh ticket.
- **Maps:** `LocationPicker` gives the same result with both map paths: two places, a distance, a driving time, and the source of the distance.

**Evidence:** `src/app/`, `src/proxy.ts`, `src/features/`, `src/lib/`, `src/components/layout/`, `src/components/ui/`, `public/sw.js`
