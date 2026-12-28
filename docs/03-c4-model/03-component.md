# C4 Level 3: Component view, Bhorsha Frontend

This level has one section for each container that has real internal structure: the Next.js Server and the Browser App. The Service Worker is one short file and is not drawn. Developers use this page to find the module that does a job. The names are the ones used on the other pages.

## Next.js Server

The server has the page guard, the route handlers and the helpers they share. It is the only part that sees the tokens of a login.

```mermaid
flowchart TB
    browser["<b>Browser App</b><br/>[Container: React]"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS]"]

    subgraph serverBoundary ["Next.js Server [Container]"]
        pages["<b>Server Rendering</b><br/>[Component: Next.js App Router]<br/>Renders the landing page and the frame of the area pages"]
        guard["<b>Page Guard</b><br/>[Component: src/proxy.ts]<br/>Sends visitors to login and each role to its own area"]
        session["<b>Login Routes</b><br/>[Component: route handlers]<br/>Log in, renew the login, say who is logged in, log out"]
        ticket["<b>Ticket Route</b><br/>[Component: route handler]<br/>Gets a one-time ticket for the live connection"]
        gateway["<b>API Gateway</b><br/>[Component: route handler]<br/>Forwards /api/v1 calls and adds the Bearer token"]
        origin["<b>Same-Origin Check</b><br/>[Component: src/lib/security]<br/>Refuses writes from other sites"]
        authlib["<b>Auth Library</b><br/>[Component: src/lib/auth]<br/>Cookies, token claims and roles"]
        backend["<b>Backend Client</b><br/>[Component: src/lib/api/backend.ts]<br/>Calls the API at BACKEND_URL"]
    end

    browser -->|"Requests a page using<br/>[HTTPS]"| guard
    guard -->|"Passes allowed requests to"| pages
    guard -->|"Reads the role using"| authlib
    browser -->|"Logs in, renews and logs out using<br/>[JSON/HTTPS]"| session
    browser -->|"Asks for a ticket using<br/>[JSON/HTTPS]"| ticket
    browser -->|"Calls /api/v1/* using<br/>[JSON/HTTPS]"| gateway
    session -->|"Checks the caller using"| origin
    ticket -->|"Checks the caller using"| origin
    gateway -->|"Checks writes using"| origin
    session -->|"Sets and deletes the cookies using"| authlib
    ticket -->|"Reads the token using"| authlib
    gateway -->|"Reads the token using"| authlib
    session -->|"Calls auth routes through"| backend
    ticket -->|"Asks for a ticket through"| backend
    gateway -->|"Forwards each call through"| backend
    backend -->|"Calls the API using<br/>[REST/JSON over HTTP]"| api

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class browser c4container
    class pages,guard,session,ticket,gateway,origin,authlib,backend c4component
    class api c4external
    style serverBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

| Element | Source path | Responsibility |
|---------|-------------|----------------|
| Server Rendering | `src/app/layout.tsx`, `src/app/page.tsx`, the layouts and pages in `src/app/` | Root layout with fonts and providers, the landing page, and the frame of each area. The data of the area pages is loaded in the browser. |
| Page Guard | `src/proxy.ts` | Runs before `/`, `/login`, `/register`, `/rider`, `/driver`, `/ops` and `/account`. Redirects by role. It does not check the signature of the token. |
| Login Routes | `src/app/api/session/route.ts`, `src/app/api/session/refresh/route.ts` | `GET` returns the user, `POST` logs in, `DELETE` logs out. `POST /api/session/refresh` renews the login. |
| Ticket Route | `src/app/api/realtime/ticket/route.ts` | Gives the page a ticket for 60 seconds, and nothing else |
| API Gateway | `src/app/api/v1/[...path]/route.ts` | Handles GET, POST, PUT, PATCH and DELETE. Blocks the login paths. Refreshes the user cookie after users edit their own profile. |
| Same-Origin Check | `src/lib/security/same-origin.ts` | 403 for a write from another site |
| Auth Library | `src/lib/auth/cookies.ts`, `src/lib/auth/session.ts`, `src/lib/auth/token.ts`, `src/lib/auth/roles.ts` | Names and options of the cookies, claims of the token, home page and area of each role |
| Backend Client | `src/lib/api/backend.ts`, `src/lib/env.ts` | Fixed host from `BACKEND_URL`, no cache, no redirects. Sends the visitor's address when `WEB_GATEWAY_SECRET` is set. |

## Browser App

The browser code is one React tree. The feature folders are grouped here, because one box for each of the 17 folders would be too many. [Section 5 of arc42](../02-arc42/05-building-block-view.md#feature-folders) lists all of them.

```mermaid
flowchart TB
    server["<b>Next.js Server</b><br/>[Container: Next.js]"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS]"]
    google["<b>Google Maps Platform</b><br/>[External System]"]
    public["<b>Public map services</b><br/>[External System]"]

    subgraph browserBoundary ["Browser App [Container]"]
        shell["<b>Layout Shell and UI Kit</b><br/>[Component: React, Tailwind CSS 4]<br/>Menus, page frame, buttons, tables and dialogs"]
        rider["<b>Rider Pages</b><br/>[Component: trips, safety, flood]<br/>Booking, the ride, sharing, chat, SOS and deep water"]
        account["<b>Login and Account Pages</b><br/>[Component: identity, account]<br/>Login, sign-up, profile, reports, strikes"]
        money["<b>Payment Pages</b><br/>[Component: ledger]<br/>Payments, refunds, earnings and dues"]
        ops["<b>Ops Pages</b><br/>[Component: ops, sos, cases and others]<br/>Dashboard, SOS alerts, cases, lists and admin pages"]
        live["<b>Live Connection</b><br/>[Component: realtime]<br/>Socket, live state and the live map"]
        googlemap["<b>Google Map Components</b><br/>[Component: geo]<br/>Place search, map and route line"]
        leaflet["<b>Leaflet Map Components</b><br/>[Component: trips, zones]<br/>Map, place search and road without a key"]
        client["<b>API Client</b><br/>[Component: src/lib/api/client.ts]<br/>Calls /api/v1, opens envelopes, sends idempotency keys"]
        keepalive["<b>Login Renewal</b><br/>[Component: src/lib/api/keep-alive.ts]<br/>Renews the login, one tab at a time"]
    end

    rider -->|"Chooses places with a key using"| googlemap
    rider -->|"Chooses places without a key using"| leaflet
    ops -->|"Draws zones using"| leaflet
    live -->|"Draws the live map using"| googlemap
    rider -->|"Hears of changes from"| live
    ops -->|"Hears of changes from"| live
    account -->|"Calls the API through"| client
    rider -->|"Calls the API through"| client
    money -->|"Calls the API through"| client
    ops -->|"Calls the API through"| client
    client -->|"Sends each call through"| keepalive
    live -->|"Gets tickets through"| keepalive
    keepalive -->|"Calls the app's own routes using<br/>[JSON/HTTPS]"| server
    live -->|"Listens using<br/>[Socket.IO]"| api
    googlemap -->|"Loads map, places and routes using<br/>[JavaScript API over HTTPS]"| google
    leaflet -->|"Loads tiles, places and roads using<br/>[HTTPS]"| public

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class server c4container
    class api,google,public c4external
    class shell,rider,account,money,ops,live,googlemap,leaflet,client,keepalive c4component
    style browserBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

The Layout Shell and UI Kit has no arrows, because every page uses it.

| Element | Source path | Responsibility |
|---------|-------------|-----------------|
| Layout Shell and UI Kit | `src/components/layout/`, `src/components/ui/` | `AppShell`, `OpsShell`, `AuthFrame`, `AreaNav`, `UserMenu`, `PageHeader`, `Logo`, and the shared buttons, cards, alerts, dialog, fields, table and previews |
| Rider Pages | `src/features/trips/`, `src/features/safety/`, `src/features/flood/` | Quote and booking, the ride as it happens, shared rides, chat, receipt, history, SOS button, deep water reports |
| Login and Account Pages | `src/features/identity/`, `src/features/account/` | Login, sign-up, password reset, profile, emergency contact, own reports, strikes and appeals |
| Payment Pages | `src/features/ledger/` | bKash payments, the return page, ride credit, earnings, dues, refunds and nightly checks |
| Ops Pages | `src/features/ops/`, `src/features/sos/`, `src/features/cases/`, `src/features/dispatch/`, `src/features/zones/`, `src/features/audit/`, `src/features/users/`, `src/features/fleet/`, `src/features/fares/` | The ops console: overview, SOS alerts, cases, strikes, appeals, dispatch, zones, audit log, users, drivers and fare rules |
| Live Connection | `src/features/realtime/`, `src/features/trips/use-ride-live.ts` | One Socket.IO connection for each namespace, the state of the live map, and the reading after a new connection |
| Google Map Components | `src/features/geo/` | `MapsProvider`, `PlaceSearch`, `RideMap`, `RouteLine`. `TripPlanner` is only for the map check page. |
| Leaflet Map Components | `src/features/trips/components/dhaka-map.tsx`, `src/features/trips/geocoding.ts`, `src/features/zones/components/zone-map.tsx`, `src/lib/geo.ts` | Map and road without a Google key, place search with Photon, the name of a pin from Nominatim, the list of 24 known places, and the device position |
| API Client | `src/lib/api/client.ts`, `src/lib/api/errors.ts`, `src/lib/api/idempotency.ts` | Fetch wrapper with `cache: 'no-store'`, `ApiError`, idempotency keys, and the way to the login page when a login has ended |
| Login Renewal | `src/lib/api/keep-alive.ts` | Renews 30 seconds before the end and once after a 401, behind a Web Lock |

**Evidence:** `src/proxy.ts`, `src/app/api/`, `src/lib/`, `src/features/`, `src/components/`
