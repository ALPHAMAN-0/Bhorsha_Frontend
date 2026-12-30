# C4 Level 3: Component view, Bhorsha Frontend

This level has one section for each container that has real internal structure: the Next.js Server and the Browser App. The Service Worker is one short file and is not drawn. Developers use this page to find the module that does a job. The names are the ones used on the other pages.

## Next.js Server

The server has the page guard, the pages, the route handlers and the helpers they share. It is the only part that sees the tokens of a login.

```mermaid
flowchart TB
    browser["<b>Browser App</b><br/>[Container: React]"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS]"]

    subgraph serverBoundary ["Next.js Server [Container]"]
        pages["<b>Server Rendering</b><br/>[Component: Next.js App Router]<br/>Sends the static frame of a page, then streams its first data"]
        guard["<b>Page Guard</b><br/>[Component: src/proxy.ts]<br/>Sends visitors to login and each role to its own area"]
        session["<b>Login Routes</b><br/>[Component: route handlers]<br/>Log in, renew the login, say who is logged in, log out"]
        ticket["<b>Ticket Route</b><br/>[Component: route handler]<br/>Gets a one-time ticket for the live connection"]
        awake["<b>Awake Route</b><br/>[Component: route handler]<br/>Wakes the API up and says when it answers"]
        gateway["<b>API Gateway</b><br/>[Component: route handler]<br/>Forwards /api/v1 calls and adds the Bearer token"]
        origin["<b>Same-Origin Check</b><br/>[Component: src/lib/security]<br/>Refuses writes from other sites"]
        authlib["<b>Auth Library</b><br/>[Component: src/lib/auth]<br/>Cookies, token claims and roles"]
        backend["<b>Backend Client</b><br/>[Component: src/lib/api/backend.ts]<br/>Calls the API at BACKEND_URL"]
    end

    browser -->|"Requests a page using<br/>[HTTPS]"| guard
    guard -->|"Passes allowed requests to"| pages
    guard -->|"Reads the role using"| authlib
    pages -->|"Reads the token and the user using"| authlib
    pages -->|"Reads the first data through"| backend
    browser -->|"Logs in, renews and logs out using<br/>[JSON/HTTPS]"| session
    browser -->|"Asks for a ticket using<br/>[JSON/HTTPS]"| ticket
    browser -->|"Asks whether the API is awake using<br/>[HTTPS]"| awake
    browser -->|"Calls /api/v1/* using<br/>[JSON/HTTPS]"| gateway
    session -->|"Checks the caller using"| origin
    ticket -->|"Checks the caller using"| origin
    gateway -->|"Checks writes using"| origin
    session -->|"Sets and deletes the cookies using"| authlib
    ticket -->|"Reads the token using"| authlib
    gateway -->|"Reads the token using"| authlib
    session -->|"Calls auth routes through"| backend
    ticket -->|"Asks for a ticket through"| backend
    awake -->|"Asks the API through"| backend
    gateway -->|"Forwards each call through"| backend
    backend -->|"Calls the API using<br/>[REST/JSON over HTTP]"| api

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class browser c4container
    class pages,guard,session,ticket,awake,gateway,origin,authlib,backend c4component
    class api c4external
    style serverBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

| Element | Source path | Responsibility |
|---------|-------------|----------------|
| Server Rendering | `src/app/layout.tsx`, the layouts and pages in `src/app/`, `src/lib/api/prefetch.tsx`, the `reads.ts` files in `src/features/` | Root layout with fonts and providers, the landing page, and the frame of each area. For the profile and most ops pages it also reads the first data and streams it into the frame ([§6.12](../02-arc42/06-runtime-view.md#612-open-a-page-with-its-first-data)). The other pages load their data in the browser. |
| Page Guard | `src/proxy.ts` | Runs before `/`, `/login`, `/register`, `/report-problem`, `/rider`, `/driver`, `/ops` and `/account`. Redirects by role. It does not check the signature of the token. |
| Login Routes | `src/app/api/session/route.ts`, `src/app/api/session/refresh/route.ts` | `GET` returns the user, `POST` logs in, `DELETE` logs out. `POST /api/session/refresh` renews the login. |
| Ticket Route | `src/app/api/realtime/ticket/route.ts` | Gives the page a ticket for 60 seconds, and nothing else |
| Awake Route | `src/app/api/awake/route.ts` | 204 when the API answers, 503 when it is not awake after 30 seconds, 502 when it is down ([§6.13](../02-arc42/06-runtime-view.md#613-open-a-page-while-the-api-sleeps)) |
| API Gateway | `src/app/api/v1/[...path]/route.ts` | Handles GET, POST, PUT, PATCH and DELETE. Blocks the login paths. Refreshes the user cookie after users edit their own profile. |
| Same-Origin Check | `src/lib/security/same-origin.ts` | 403 for a write from another site |
| Auth Library | `src/lib/auth/cookies.ts`, `src/lib/auth/session.ts`, `src/lib/auth/token.ts`, `src/lib/auth/roles.ts` | Names and options of the cookies, claims of the token, home page and area of each role |
| Backend Client | `src/lib/api/backend.ts`, `src/lib/env.ts` | Fixed host from `BACKEND_URL`, no cache, no redirects. Sends the visitor's address when `WEB_GATEWAY_SECRET` is set. |

## Browser App

The browser code is one React tree. The feature folders are grouped here, because one box for each of the 20 folders would be too many. [Section 5 of arc42](../02-arc42/05-building-block-view.md#feature-folders) lists all of them.

```mermaid
flowchart TB
    server["<b>Next.js Server</b><br/>[Container: Next.js]"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS]"]
    google["<b>Google Maps Platform</b><br/>[External System]"]
    public["<b>Public map services</b><br/>[External System]"]

    subgraph browserBoundary ["Browser App [Container]"]
        shell["<b>Layout Shell and UI Kit</b><br/>[Component: React, Tailwind CSS 4]<br/>Menus, page frame, buttons, tables and dialogs"]
        rider["<b>Rider Pages</b><br/>[Component: rider, trips, safety, flood]<br/>Booking, the ride step by step, sharing, chat, SOS and deep water"]
        account["<b>Login and Account Pages</b><br/>[Component: identity, account]<br/>Login, sign-up, profile, reports, strikes"]
        money["<b>Payment Pages</b><br/>[Component: ledger]<br/>Payments, refunds, earnings and dues"]
        ops["<b>Ops Pages</b><br/>[Component: ops, sos, cases and others]<br/>Dashboard, SOS alerts, cases, lists and admin pages"]
        forms["<b>Form Checks</b><br/>[Component: src/lib/forms, Zod Mini]<br/>Checks fields with the rules of the API, shows refusals beside them"]
        live["<b>Live Connection</b><br/>[Component: realtime]<br/>Socket, live state and the page with the live map"]
        googlemap["<b>Google Map Components</b><br/>[Component: geo]<br/>Place search, map and route line"]
        leaflet["<b>Leaflet Map Components</b><br/>[Component: trips, zones, realtime]<br/>Rider map without a key, and all maps of the ops console"]
        client["<b>API Client</b><br/>[Component: src/lib/api/client.ts]<br/>Calls /api/v1, opens envelopes, sends idempotency keys"]
        keepalive["<b>Login Renewal</b><br/>[Component: src/lib/api/keep-alive.ts]<br/>Renews the login, one tab at a time"]
        wake["<b>Wake-up</b><br/>[Component: src/lib/api/wake.ts]<br/>Waits for a sleeping API, then lets the call go again"]
    end

    rider -->|"Chooses places with a key using"| googlemap
    rider -->|"Chooses places without a key using"| leaflet
    ops -->|"Draws zones using"| leaflet
    live -->|"Draws the live map using"| leaflet
    account -->|"Checks fields using"| forms
    rider -->|"Checks fields using"| forms
    money -->|"Checks fields using"| forms
    ops -->|"Checks fields using"| forms
    rider -->|"Hears of changes from"| live
    ops -->|"Hears of changes from"| live
    account -->|"Calls the API through"| client
    rider -->|"Calls the API through"| client
    money -->|"Calls the API through"| client
    ops -->|"Calls the API through"| client
    client -->|"Sends each call through"| keepalive
    client -->|"Waits for a sleeping API using"| wake
    account -->|"Waits with a login using"| wake
    wake -->|"Asks whether the API is awake using<br/>[HTTPS]"| server
    wake -->|"Calls once without data, to wake it up, using<br/>[HTTPS]"| api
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
    class shell,rider,account,money,ops,forms,live,googlemap,leaflet,client,keepalive,wake c4component
    style browserBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

The Layout Shell and UI Kit has no arrows, because every page uses it.

| Element | Source path | Responsibility |
|---------|-------------|-----------------|
| Layout Shell and UI Kit | `src/components/layout/`, `src/components/ui/` | `AppShell`, `OpsShell`, `AuthFrame`, `AreaNav`, `UserMenu`, `PageHeader`, `PageError`, `Logo`, and the shared buttons, cards, alerts, dialog, fields, table and previews |
| Rider Pages | `src/features/rider/`, `src/features/trips/`, `src/features/safety/`, `src/features/flood/` | The page of each step of a ride and the planned trip ([ADR-0018](../04-adr/0018-a-page-for-each-step-of-a-ride.md)), the quote and the booking, shared rides, chat, receipt, history, the numbers of a rider, SOS, deep water reports |
| Login and Account Pages | `src/features/identity/`, `src/features/account/` | Login, sign-up, password reset, profile, emergency contact, a report of a problem, own reports, strikes and appeals |
| Payment Pages | `src/features/ledger/` | bKash payments, the return page, ride credit, earnings, dues, refunds and nightly checks |
| Ops Pages | `src/features/ops/`, `src/features/dashboard/`, `src/features/support/`, `src/features/sos/`, `src/features/cases/`, `src/features/dispatch/`, `src/features/zones/`, `src/features/audit/`, `src/features/users/`, `src/features/fleet/`, `src/features/fares/` | The ops console: dashboard, SOS alerts, cases, strikes, appeals, dispatch, zones, audit log, users, drivers and fare rules |
| Form Checks | `src/lib/forms/`, the `forms.ts` files in `src/features/` | The rules of each field, the messages beside the fields, and the refusals of the API ([ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md)). Zod Mini is loaded when somebody goes into the first field of a form. |
| Live Connection | `src/features/realtime/`, `src/features/trips/use-ride-live.ts` | One Socket.IO connection for each namespace, the state of the live map, and the reading after a new connection |
| Google Map Components | `src/features/geo/` | `MapsProvider`, `PlaceSearch`, `RideMap`, `RouteLine`. `TripPlanner` is only for the map check page. |
| Leaflet Map Components | `src/features/trips/components/dhaka-map.tsx`, `src/features/trips/geocoding.ts`, `src/features/zones/components/zone-map.tsx`, `src/features/realtime/components/live-map.tsx`, `src/features/geo/open-street-map.ts`, `src/features/geo/remove-map.ts`, `src/lib/geo.ts` | For riders without a Google key: map, road, place search with Photon and the name of a pin from Nominatim. For officers: the zone maps and the live map. Also the way to take a map off the page, the list of 24 known places and the device position. |
| API Client | `src/lib/api/client.ts`, `src/lib/api/errors.ts`, `src/lib/api/idempotency.ts`, `src/lib/api/use-read.ts`, `src/lib/api/server-data.tsx` | Fetch wrapper with `cache: 'no-store'`, `ApiError`, idempotency keys, and the way to the login page when a login has ended. It takes over the data that came with the page. |
| Login Renewal | `src/lib/api/keep-alive.ts` | Renews 30 seconds before the end and once after a 401, behind a Web Lock |
| Wake-up | `src/lib/api/wake.ts`, `src/components/layout/server-starting.tsx` | One question to the Awake Route for all calls that wait, one call to the API from the visitor's own address, and the line that says that the server is starting ([ADR-0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md)) |

**Evidence:** `src/proxy.ts`, `src/app/api/`, `src/lib/`, `src/features/`, `src/components/`
