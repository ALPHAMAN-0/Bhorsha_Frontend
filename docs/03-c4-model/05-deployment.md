# C4 Deployment view, Bhorsha Frontend (local development)

The app is not hosted yet: the repository has no Dockerfile, no hosting file and no deployment workflow. This diagram shows the setup that the README describes for local development. It is supplementary to the Level 2 view. [Section 7 of arc42](../02-arc42/07-deployment-view.md) lists what a host must provide.

```mermaid
flowchart TB
    subgraph machine ["Developer machine [Deployment node: local, Node.js 20.9 or newer]"]
        server["<b>Next.js Server</b><br/>[Container: Next.js 16]<br/>Started with pnpm dev on port 3001"]
        api["<b>Bhorsha API</b><br/>[External System: NestJS]<br/>Started from Bhorsha_Backend, port 3000 by default"]
    end
    browser["<b>Browser App</b><br/>[Container: React 19]<br/>Runs in the developer's browser at localhost:3001"]
    google["<b>Google Maps Platform</b><br/>[External System]<br/>Only with a key"]
    public["<b>Public map services</b><br/>[External System]<br/>Reached over the internet"]

    browser -->|"Requests pages and calls the app's routes using<br/>[HTTP on localhost]"| server
    server -->|"Logs in and forwards API calls using<br/>[HTTP, address in BACKEND_URL]"| api
    browser -->|"Gets live changes using<br/>[Socket.IO, address in NEXT_PUBLIC_API_ORIGIN]"| api
    browser -->|"Loads the map, places and routes using<br/>[HTTPS]"| google
    browser -->|"Loads tiles, places and roads using<br/>[HTTPS]"| public

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class server,browser c4container
    class api,google,public c4external
    style machine fill:none,stroke:#444444
```

## Elements

| Element | Where it runs | Technology | Notes |
|---------|---------------|------------|-------|
| Next.js Server | Developer machine, port 3001 | Next.js 16 | `pnpm dev` for development. `pnpm build` and `pnpm start` serve a production build on the same port. |
| Bhorsha API | Developer machine | NestJS | Port 3000 by default. The code default for `BACKEND_URL` is port 3002 ([R-06](../02-arc42/11-risks-and-technical-debt.md)). Its `CORS_ORIGINS` must list the address of this app for the live connection. |
| Browser App | Developer's browser | React 19 | Served by the Next.js Server. The Service Worker is not registered in development. |
| Google Maps Platform | Google's cloud | Maps JavaScript API, Places API (New), Routes API | Used only with a key in `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. |
| Public map services | Servers of other projects | OpenStreetMap, CARTO, Esri, Photon, Nominatim, OSRM | Used without a Google key ([R-18](../02-arc42/11-risks-and-technical-debt.md)). |

**Evidence:** `package.json` (scripts), `README.md`, `.env.example`, `src/lib/env.ts`, `src/features/realtime/config.ts`, `src/features/geo/config.ts`, `src/components/layout/service-worker.tsx`. No Dockerfile and no hosting file were in the repository on 2026-12-24.
