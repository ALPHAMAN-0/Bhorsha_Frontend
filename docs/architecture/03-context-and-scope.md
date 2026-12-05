# 3. Context and scope

## Business context

| Actor or system | What it does with this app |
|-----------------|----------------------------|
| Visitor | Reads the landing page. Opens the login and register pages (not built yet). |
| Rider | Books and shares rides, sees "My rides", pays for a ride, and sends an SOS. Pages are not built yet, except the payments placeholder. |
| Driver | Sees the dashboard, offers, vehicles and earnings. Pages are not built yet, except earnings. |
| Support Officer | Uses the ops console for cases, strikes, appeals, rides, payments and refunds. |
| Admin | Uses the same console and also manages users, driver checks and fare rules. |
| Safety team | Receives the SOS email. The backend sends it, not this app. |
| bKash | The payment provider. It sends the payer back to the payments return page (the backend holds the return URL). |

## Technical context

| Neighbour | Protocol | What crosses the boundary |
|-----------|----------|---------------------------|
| Browser | HTTPS in production, HTTP locally | Page requests, form posts, API calls to the same origin |
| Bhorsha_Backend (NestJS API) | HTTP JSON at the URL in `BACKEND_URL`, under the path /api/v1 | Login (phone and password), API calls with a Bearer token, JSON envelopes |
| Google Maps platform | HTTPS, browser SDK | Map tiles, place suggestions, route requests, with the public browser key |
| Backend_DB_Bhorsha | Not used directly | The app never connects to PostgreSQL. The backend does. |

```mermaid
flowchart LR
    browser["Browser<br/>pages and TanStack Query"]
    subgraph app["Bhorsha_Frontend: Next.js server, port 3001"]
        pages["Pages and layout"]
        sessionRoute["POST and GET and DELETE /api/session"]
        gateway["/api/v1 gateway"]
        guard["src/proxy.ts page guard"]
    end
    api["Bhorsha_Backend: NestJS API<br/>BACKEND_URL, /api/v1"]
    db[("PostgreSQL in Backend_DB_Bhorsha")]
    google["Google Maps platform"]

    browser -->|"page requests"| guard
    guard --> pages
    browser -->|"login"| sessionRoute
    browser -->|"API calls"| gateway
    sessionRoute -->|"POST auth/login"| api
    gateway -->|"Bearer token from cookie"| api
    api --> db
    browser -.->|"map, places, routes"| google
```

## Scope
In scope: the web app, its route handlers, its page guard, its feature modules and its UI kit.

Out of scope: the API rules and data (Bhorsha_Backend), the database image (Backend_DB_Bhorsha), the Google Cloud settings for the key, and the native mobile apps (none exist in these repos).
