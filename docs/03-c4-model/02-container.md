# C4 Level 2: Container view, Bhorsha Frontend

This diagram opens the Bhorsha Frontend box. The app has two running parts: the React code that runs in the browser, and the Next.js server that renders pages and runs the route handlers. Technical readers use it to see which part talks to which.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]"])
    rider(["<b>Rider</b><br/>[Person]"])
    driver(["<b>Driver</b><br/>[Person]"])
    support(["<b>Support Officer</b><br/>[Person]"])
    admin(["<b>Admin</b><br/>[Person]"])
    api["<b>Bhorsha API</b><br/>[External System: NestJS REST API]"]
    maps["<b>Google Maps Platform</b><br/>[External System]"]

    subgraph boundary ["Bhorsha Frontend [Software System]"]
        browser["<b>Browser App</b><br/>[Container: React 19, TanStack Query 5]<br/>Pages, hooks, the API client, the map and the SOS button"]
        server["<b>Next.js Server</b><br/>[Container: Next.js 16 on Node.js 20.9 or newer]<br/>Page guard, session route and API gateway"]
    end

    visitor -->|"Opens pages using<br/>[HTTPS]"| browser
    rider -->|"Uses the app using<br/>[HTTPS]"| browser
    driver -->|"Uses the app using<br/>[HTTPS]"| browser
    support -->|"Uses the app using<br/>[HTTPS]"| browser
    admin -->|"Uses the app using<br/>[HTTPS]"| browser
    browser -->|"Requests pages, logs in and calls /api/v1 using<br/>[HTTPS, same origin]"| server
    server -->|"Logs in and forwards API calls with a Bearer token using<br/>[REST/JSON over HTTP]"| api
    browser -->|"Loads the map, place search and routes using<br/>[JavaScript API over HTTPS]"| maps

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,rider,driver,support,admin c4person
    class browser,server c4container
    class api,maps c4external
    style boundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Browser App | Container | React 19, TanStack Query 5, Tailwind CSS 4 | Shows the pages and the menus, runs the hooks that fetch data, and holds the map and SOS components. It never sees the token. |
| Next.js Server | Container | Next.js 16 App Router, Node.js 20.9 or newer | Guards the pages by role, logs in and out, and forwards the API calls. It is the only part that calls the Bhorsha API. Port 3001 in development and production. |
| Bhorsha API | External system | NestJS REST API under `/api/v1` | Checks the token and the role on every request. Lives in another repository. |
| Google Maps Platform | External system | Maps JavaScript API, Places API (New), Routes API | Map, place search and routes, called from the browser. |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Visitor, Rider, Driver, Support Officer, Admin | Browser App | Open and use the pages | HTTPS |
| Browser App | Next.js Server | Requests pages through the page guard, posts the login to `/api/session`, and calls `/api/v1/*` | HTTPS on the same origin |
| Next.js Server | Bhorsha API | Posts the login to `auth/login`, and forwards each `/api/v1` call with the Bearer token read from the cookie | REST/JSON over HTTP, fixed host from `BACKEND_URL` |
| Browser App | Google Maps Platform | Loads the map script once, runs place search, and asks for routes when a point changes | JavaScript API over HTTPS, public browser key |

## Why the browser never calls the API directly

The token is kept in the httpOnly cookie `bhorsha_token`. Only the Next.js Server can read it, so the browser sends calls to its own origin and the server adds the token. This is decided in [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md).

**Evidence:** `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/proxy.ts`, `src/lib/api/client.ts`, `src/app/providers.tsx`, `src/features/geo/components/maps-provider.tsx`, `src/lib/env.ts`, `package.json`, `next.config.ts`
