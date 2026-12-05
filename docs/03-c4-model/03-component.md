# C4 Level 3: Component view, Bhorsha Frontend

This level has one section for each container that has real internal structure: the Next.js Server and the Browser App. Developers use it to find the module that does a job. The names are the ones used on the other pages.

## Next.js Server

The server has the page guard, the two route handlers and the helpers they share. It is the only part that knows the backend address and the token.

```mermaid
flowchart TB
    browser["<b>Browser App</b><br/>[Container: React]"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS REST API]"]

    subgraph serverBoundary ["Next.js Server [Container]"]
        pages["<b>Server Rendering</b><br/>[Component: Next.js App Router]<br/>Renders the landing page, the area pages and the placeholders"]
        guard["<b>Page Guard</b><br/>[Component: src/proxy.ts]<br/>Sends visitors to login and each role to its own area"]
        session["<b>Session Route</b><br/>[Component: route handler]<br/>Logs in, answers who is logged in, and logs out"]
        gateway["<b>API Gateway</b><br/>[Component: route handler]<br/>Forwards /api/v1 calls and adds the Bearer token"]
        authlib["<b>Auth Library</b><br/>[Component: src/lib/auth]<br/>Cookie names, token claims, roles and session cookies"]
        config["<b>Environment Config</b><br/>[Component: src/lib/env.ts]<br/>Reads BACKEND_URL on the server only"]
    end

    browser -->|"Requests a page using<br/>[HTTPS]"| guard
    guard -->|"Passes allowed requests to"| pages
    guard -->|"Reads the token claims for the role check using"| authlib
    browser -->|"Posts phone and password to /api/session using<br/>[JSON/HTTPS]"| session
    browser -->|"Calls /api/v1/* using<br/>[JSON/HTTPS]"| gateway
    session -->|"Starts and ends the session using"| authlib
    gateway -->|"Reads the token and clears the cookies on 401 using"| authlib
    session -->|"Reads the backend address from"| config
    gateway -->|"Reads the backend address from"| config
    session -->|"Posts auth/login using<br/>[REST/JSON over HTTP]"| api
    gateway -->|"Forwards each call with an Authorization Bearer header using<br/>[REST/JSON over HTTP]"| api

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class browser c4container
    class pages,guard,session,gateway,authlib,config c4component
    class api c4external
    style serverBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

| Element | Source path | Responsibility |
|---------|-------------|----------------|
| Server Rendering | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/*/page.tsx` | Root layout with fonts and providers, the landing page, and the area and placeholder pages |
| Page Guard | `src/proxy.ts` | Runs before pages in the matcher (`/`, `/login`, `/register`, `/rider`, `/driver`, `/ops`, `/account`). Redirects by role. It does not check the token signature. |
| Session Route | `src/app/api/session/route.ts` | `GET` returns the user, `POST` logs in, `DELETE` logs out |
| API Gateway | `src/app/api/v1/[...path]/route.ts` | Handles GET, POST, PUT, PATCH and DELETE. Blocks `auth/login`. Refreshes the user cookie after the user edits their own profile. |
| Auth Library | `src/lib/auth/cookies.ts`, `session.ts`, `token.ts`, `roles.ts` | Cookie names, cookie options, claim reading, role home pages and area rules |
| Environment Config | `src/lib/env.ts` | `BACKEND_URL`, default `http://localhost:3002` |

## Browser App

The browser code is one React tree. Feature folders hold the hooks and the components of each backend module.

```mermaid
flowchart TB
    server["<b>Next.js Server</b><br/>[Container: Next.js]"]
    maps["<b>Google Maps Platform</b><br/>[External System]"]

    subgraph browserBoundary ["Browser App [Container]"]
        pages["<b>Pages</b><br/>[Component: React]<br/>Landing page, map check page and payment placeholders"]
        layoutc["<b>Layout Shell</b><br/>[Component: React]<br/>Header or sidebar menus and the user menu"]
        uikit["<b>UI Kit</b><br/>[Component: React, Tailwind CSS 4]<br/>Buttons, cards, alerts, dialog, form fields and table"]
        client["<b>API Client</b><br/>[Component: fetch wrapper]<br/>Calls /api/v1, unwraps envelopes and raises ApiError"]
        identity["<b>Identity Hooks</b><br/>[Component: TanStack Query]<br/>Session, login, logout, users and driver checks"]
        sos["<b>SOS Button</b><br/>[Component: React]<br/>Sends an alert with the device location"]
        geo["<b>Maps Components</b><br/>[Component: vis.gl React Google Maps]<br/>Map provider, place search, pins and route line"]
        places["<b>Known Places</b><br/>[Component: TypeScript]<br/>Dhaka place list, straight-line distance and device location"]
    end

    pages -->|"Renders inside"| layoutc
    pages -->|"Builds screens from"| uikit
    pages -->|"Reads and changes data through"| identity
    pages -->|"Shows the map using"| geo
    identity -->|"Calls the API through"| client
    sos -->|"Sends the alert through"| client
    sos -->|"Gets the device location from"| places
    geo -->|"Loads the map, places and routes using<br/>[JavaScript API over HTTPS]"| maps
    client -->|"Calls /api/session and /api/v1/* using<br/>[JSON/HTTPS]"| server

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4component fill:#85bbf0,stroke:#5d82a8,color:#000000
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class server c4container
    class maps c4external
    class pages,layoutc,uikit,client,identity,sos,geo,places c4component
    style browserBoundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

| Element | Source path | Responsibility |
|---------|-------------|-----------------|
| Pages | `src/app/` (client and server pages) | Routes for each area. Most are placeholders that say "Not built yet." The map check page is for development. |
| Layout Shell | `src/components/layout/` | `AppShell`, `AreaNav`, `nav-config.ts`, `UserMenu`, `PageHeader` and `Logo` |
| UI Kit | `src/components/ui/` | Buttons, cards, badges, alerts, dialog, form fields, table, spinners and empty states |
| API Client | `src/lib/api/client.ts`, `src/lib/api/errors.ts` | Fetch wrapper with `cache: 'no-store'`, envelope unwrapping, the 401 redirect to login, and `ApiError` |
| Identity Hooks | `src/features/identity/api.ts`, `hooks.ts`, `types.ts` | Login, logout, session, users, staff accounts and driver checks. Only the session and logout hooks are used by the app today. |
| SOS Button | `src/features/safety/components/sos-button.tsx`, `src/features/safety/api.ts` | Asks for the device location, then calls `POST /sos` or `POST /rides/{id}/sos`. No page places it yet. |
| Maps Components | `src/features/geo/components/`, `src/features/geo/config.ts`, `src/features/geo/types.ts` | `MapsProvider`, `PlaceSearch`, `RideMap`, `RouteLine` and `TripPlanner` |
| Known Places | `src/lib/geo.ts`, `src/lib/format.ts` | Dhaka place list (not used by a screen yet), straight-line distance, device location, and Tk and Asia/Dhaka formatting |

The payments skeleton in `src/features/ledger/` is not drawn: its files export nothing yet and carry to-do notes for the payment build steps.

**Evidence:** `src/proxy.ts`, `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/*.ts`, `src/lib/env.ts`, `src/lib/api/client.ts`, `src/features/identity/*.ts`, `src/features/safety/*`, `src/features/geo/*`, `src/lib/geo.ts`, `src/components/layout/*`, `src/components/ui/*`
