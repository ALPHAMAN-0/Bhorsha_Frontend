# C4 Level 1: System context, Bhorsha Frontend

This diagram shows the Bhorsha Frontend as one box, the five kinds of people who use it, and the two outside systems it depends on. Anyone can read it.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]<br/>Reads the landing page and opens the login page"])
    rider(["<b>Rider</b><br/>[Person]<br/>Books and shares rides, pays for them, sends an SOS"])
    driver(["<b>Driver</b><br/>[Person]<br/>Sees offers, vehicles and earnings"])
    support(["<b>Support Officer</b><br/>[Person]<br/>Works cases, strikes, appeals and payments"])
    admin(["<b>Admin</b><br/>[Person]<br/>Does the Support Officer work and manages users, driver checks and fare rules"])
    frontend["<b>Bhorsha Frontend</b><br/>[Software System]<br/>Web app that shows the pages, keeps the login cookie on the server and forwards API calls"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS REST API]<br/>Holds the business rules and the data"]
    maps["<b>Google Maps Platform</b><br/>[External System]<br/>Map tiles, place search and driving routes"]

    visitor -->|"Opens pages using<br/>[HTTPS]"| frontend
    rider -->|"Uses the rider pages using<br/>[HTTPS]"| frontend
    driver -->|"Uses the driver pages using<br/>[HTTPS]"| frontend
    support -->|"Uses the ops console using<br/>[HTTPS]"| frontend
    admin -->|"Uses the ops console using<br/>[HTTPS]"| frontend
    frontend -->|"Logs in and forwards every API call using<br/>[REST/JSON over HTTP]"| api
    frontend -->|"Loads the map, places and routes in the browser using<br/>[JavaScript API over HTTPS]"| maps

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,rider,driver,support,admin c4person
    class frontend c4system
    class api,maps c4external
```

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Visitor | Person | Browser | Reads the landing page, then logs in or signs up. The login and register pages are not built yet. |
| Rider | Person | Browser | Books and shares rides and pays for them. The rider pages are not built yet, except the payments placeholder. |
| Driver | Person | Browser | Sees the driver area. Only the earnings placeholder exists. |
| Support Officer | Person | Browser | Uses the ops console for cases, strikes, appeals, rides and payments. The pages are not built yet. |
| Admin | Person | Browser | Uses the ops console, with the Admin-only users, driver checks and fare rules pages. The pages are not built yet. |
| Bhorsha Frontend | Software system | Next.js 16 and React 19 | This repository. Serves the pages, keeps the session in cookies and forwards API calls. |
| Bhorsha API | External system | NestJS 12 REST API, `/api/v1` | Owns the business rules, the data and the role checks. Lives in the Bhorsha_Backend repository. |
| Google Maps Platform | External system | Maps JavaScript API, Places API (New), Routes API | Map, place search and driving routes. Called from the browser with a public browser key. |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Visitor, Rider, Driver, Support Officer, Admin | Bhorsha Frontend | Open pages and use the app | HTTPS |
| Bhorsha Frontend | Bhorsha API | Logs in with phone and password and forwards every API call with the token from the cookie | REST/JSON over HTTP, address in `BACKEND_URL` |
| Bhorsha Frontend | Google Maps Platform | The browser loads the map, place search and routes | JavaScript API over HTTPS, browser key from `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` |

The payment provider bKash is not drawn. The arc42 context section names it as the planned payment provider, and the payments code is still placeholders.

**Evidence:** `src/app/page.tsx`, `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/env.ts`, `src/features/geo/config.ts`, `src/features/geo/components/maps-provider.tsx`, `src/components/layout/nav-config.ts`, `README.md`
