# C4 Deployment view, Bhorsha Frontend

These two diagrams show where the parts run: online, and in local development. They are supplementary to the Level 2 view. [Section 7 of arc42](../02-arc42/07-deployment-view.md) has the addresses, the settings and the commands.

## Online

State on 2026-12-29. Vercel, Render and Neon run the parts in Singapore.

```mermaid
flowchart TB
    subgraph github ["GitHub [Deployment node: GitHub Actions]"]
        ci["<b>CI workflow</b><br/>[.github/workflows/ci.yml]<br/>Checks every push, and can deploy main"]
    end
    subgraph vercel ["Vercel [Deployment node: HTTPS]"]
        server["<b>Next.js Server</b><br/>[Container: Next.js 16]<br/>Project bhorsha-frontend"]
        driverapp["<b>Driver App</b><br/>[External System: static files]<br/>Project bhorsha-driver-app"]
    end
    subgraph render ["Render [Deployment node: HTTPS, free plan]"]
        api["<b>Bhorsha API</b><br/>[External System: NestJS]<br/>Service bhorsha-api"]
    end
    subgraph neon ["Neon [Deployment node: PostgreSQL]"]
        db[("<b>Database</b><br/>[PostgreSQL]<br/>Belongs to the Bhorsha API")]
    end
    browser["<b>Browser App</b><br/>[Container: React 19]<br/>Runs in the browser of the user"]

    ci -->|"Deploys the web app, once this is switched on, using<br/>[Vercel CLI]"| server
    browser -->|"Requests pages and calls the app's routes using<br/>[HTTPS]"| server
    browser -->|"Opens from the page /driver using<br/>[HTTPS]"| driverapp
    server -->|"Logs in, reads the first data and forwards API calls using<br/>[HTTPS, address in BACKEND_URL]"| api
    browser -->|"Gets live changes using<br/>[Socket.IO, address in NEXT_PUBLIC_API_ORIGIN]"| api
    driverapp -->|"Calls the API from the browser using<br/>[HTTPS and Socket.IO]"| api
    api -->|"Reads and writes using<br/>[PostgreSQL over TLS]"| db

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class server,browser c4container
    class ci,driverapp,api,db c4external
    style github fill:none,stroke:#444444
    style vercel fill:none,stroke:#444444
    style render fill:none,stroke:#444444
    style neon fill:none,stroke:#444444
```

The map services are left out here. The browser reaches them in the same way as in the diagram below.

| Element | Where it runs | Technology | Notes |
|---------|---------------|------------|-------|
| CI workflow | GitHub Actions | `.github/workflows/ci.yml` | Can deploy a commit of `main` whose checks are green, without a key on GitHub. This is not switched on yet ([how](../02-arc42/07-deployment-view.md#from-main-to-the-live-site)). |
| Next.js Server | Vercel | Next.js 16, Node.js 22 | Static frames and files come from the network of Vercel, the rest from functions in Singapore. |
| Driver App | Vercel | Static files | Built from `driver-app/` and deployed by hand. It has no server of its own. |
| Bhorsha API | Render | NestJS | Sleeps after 15 minutes without a visitor ([R-39](../02-arc42/11-risks-and-technical-debt.md)). Render deploys a commit of `main` when its checks are green. |
| Database | Neon | PostgreSQL | Only the API reaches it. |

The support app (`support-app/`) runs on Vercel too, as a project of its own.

## Local development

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
    server -->|"Logs in, reads the first data and forwards API calls using<br/>[HTTP, address in BACKEND_URL]"| api
    browser -->|"Gets live changes using<br/>[Socket.IO, address in NEXT_PUBLIC_API_ORIGIN]"| api
    browser -->|"Loads the map, places and routes using<br/>[HTTPS]"| google
    browser -->|"Loads tiles, places and roads using<br/>[HTTPS]"| public

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class server,browser c4container
    class api,google,public c4external
    style machine fill:none,stroke:#444444
```

| Element | Where it runs | Technology | Notes |
|---------|---------------|------------|-------|
| Next.js Server | Developer machine, port 3001 | Next.js 16 | `pnpm dev` for development. `pnpm build` and `pnpm start` serve a production build on the same port. |
| Bhorsha API | Developer machine | NestJS | Port 3000 by default. The code default for `BACKEND_URL` is port 3002 ([R-06](../02-arc42/11-risks-and-technical-debt.md)). Its `CORS_ORIGINS` must list the address of this app for the live connection. |
| Browser App | Developer's browser | React 19 | Served by the Next.js Server. The Service Worker is not registered in development. |
| Google Maps Platform | Google's cloud | Maps JavaScript API, Places API (New), Routes API | Used by the rider pages, and only with a key in `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. |
| Public map services | Servers of other projects | OpenStreetMap, CARTO, Esri, Photon, Nominatim, OSRM | Used by the rider pages without a Google key, and always by the maps of the ops console ([R-18](../02-arc42/11-risks-and-technical-debt.md)). |

One compose file of Bhorsha_Backend can also start all of this in containers, with the database and a mailbox for tests ([§7](../02-arc42/07-deployment-view.md#everything-in-containers)).

**Evidence:** `package.json` (scripts), `README.md`, `.env.example`, `.github/workflows/ci.yml`, `src/lib/env.ts`, `src/features/realtime/config.ts`, `src/features/geo/config.ts`, `src/components/layout/service-worker.tsx`, `driver-app/next.config.ts`, and the settings on Vercel, Render and Neon (read on 2026-12-29)
