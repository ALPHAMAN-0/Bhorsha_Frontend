# C4 Deployment view, Bhorsha Frontend (local development)

The repository does not define a production host: it has no Dockerfile, no hosting file and no deployment workflow. This diagram shows the setup the README describes for local development. It is supplementary to the Level 2 view. Production hosting is unknown; arc42 section 7 lists what a host must provide.

```mermaid
flowchart TB
    subgraph machine ["Developer machine [Deployment node: local, Node.js 20.9 or newer]"]
        server["<b>Next.js Server</b><br/>[Container: Next.js 16]<br/>Started with pnpm dev on port 3001"]
        api["<b>Bhorsha API</b><br/>[External System: NestJS REST API]<br/>Started from Bhorsha_Backend, port 3000 as the README says"]
    end
    browser["<b>Browser App</b><br/>[Container: React 19]<br/>Runs in the developer's browser at localhost:3001"]
    maps["<b>Google Maps Platform</b><br/>[External System]<br/>Reached over the internet"]

    browser -->|"Requests pages and calls /api/v1 using<br/>[HTTP on localhost]"| server
    server -->|"Logs in and forwards API calls using<br/>[HTTP, address in BACKEND_URL]"| api
    browser -->|"Loads the map, places and routes using<br/>[HTTPS]"| maps

    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class server,browser c4container
    class api,maps c4external
    style machine fill:none,stroke:#444444
```

## Elements

| Element | Where it runs | Technology | Notes |
|---------|---------------|------------|-------|
| Next.js Server | Developer machine, port 3001 | Next.js 16 | `pnpm dev` for development. `pnpm build` and `pnpm start` serve production on port 3001. |
| Bhorsha API | Developer machine | NestJS REST API | The README says port 3000. The code default for `BACKEND_URL` is port 3002, and the README warns about the mismatch ([R-06](../02-arc42/11-risks-and-technical-debt.md)). |
| Browser App | Developer's browser | React 19 | Served by the Next.js Server. |
| Google Maps Platform | Google's cloud | Maps JavaScript API, Places API (New), Routes API | Needs the browser key in `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Without the key the map shows a warning. |

**Evidence:** `package.json` (scripts), `README.md` (Install and run, Environment variables), `.env.example`, `src/lib/env.ts`, `src/features/geo/config.ts`. The repository has no `Dockerfile`, no GitHub workflow folder and no hosting configuration file (checked on 2026-12-06).
