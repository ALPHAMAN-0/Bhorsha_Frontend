# C4 Level 2: Container view, Bhorsha Frontend

This diagram opens the Bhorsha Frontend box. The app has two main running parts: the React code in the browser, and the Next.js server that renders pages and runs the route handlers. A small service worker belongs to the installed app. Technical readers use this page to see which part talks to which.

```mermaid
flowchart TB
    people(["<b>Visitor, Rider, Driver, Support Officer, Admin</b><br/>[Person]"])
    api["<b>Bhorsha API</b><br/>[External System: NestJS, REST and Socket.IO]"]
    google["<b>Google Maps Platform</b><br/>[External System]"]
    public["<b>Public map services</b><br/>[External System]"]
    bkash["<b>bKash</b><br/>[External System]"]

    subgraph boundary ["Bhorsha Frontend [Software System]"]
        browser["<b>Browser App</b><br/>[Container: React 19, TanStack Query 5]<br/>Pages, hooks, the API client, the live connection and the maps"]
        worker["<b>Service Worker</b><br/>[Container: JavaScript]<br/>Shows an offline page when a page cannot load"]
        server["<b>Next.js Server</b><br/>[Container: Next.js 16 on Node.js 20.9 or newer]<br/>Page guard, pages with their first data, login routes, ticket route and API gateway"]
    end

    people -->|"Use the pages using<br/>[HTTPS]"| browser
    browser -->|"Requests pages through<br/>[Fetch event]"| worker
    worker -->|"Loads the page using<br/>[HTTPS, same origin]"| server
    browser -->|"Logs in, gets tickets and calls /api/v1 using<br/>[HTTPS, same origin]"| server
    server -->|"Logs in, reads the first data and forwards calls with a Bearer token using<br/>[REST/JSON over HTTP]"| api
    browser -->|"Gets live changes with a one-time ticket using<br/>[Socket.IO]"| api
    browser -->|"Loads the map, places and routes using<br/>[JavaScript API over HTTPS]"| google
    browser -->|"Loads tiles, places and roads using<br/>[HTTPS]"| public
    browser -->|"Opens the payment page using<br/>[HTTPS]"| bkash

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class people c4person
    class browser,worker,server c4container
    class api,google,public,bkash c4external
    style boundary fill:none,stroke:#444444,stroke-dasharray:5 5
```

The five kinds of people are one box here, because they all use the same browser code. The page guard and the menus decide which pages each of them sees.

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Browser App | Container | React 19, TanStack Query 5, Socket.IO client 4.8, Leaflet 1.9, Tailwind CSS 4 | Shows the pages, fetches the data, renews the login, keeps the live connection and draws the maps. It never sees a token of the login. |
| Service Worker | Container | JavaScript, `public/sw.js` | Loads each page from the network, and shows the offline page when that fails. Stores only this page and an icon. Runs only in a production build. |
| Next.js Server | Container | Next.js 16 App Router, Node.js 20.9 or newer | Guards the pages by role, sends a static frame and streams the first data into it, logs in and out, renews the login, gets socket tickets, and forwards the API calls. Port 3001 with `pnpm dev` and `pnpm start`. |
| Bhorsha API | External system | NestJS, REST under `/api/v1`, Socket.IO | Checks the token and the role on every request. Lives in another repository. |
| Google Maps Platform | External system | Maps JavaScript API, Places API (New), Routes API | Map, place search and routes, when a key is set. |
| Public map services | External system | OpenStreetMap, CARTO, Esri, Photon, Nominatim, OSRM | Tiles, places and roads for riders when no key is set. The tiles of the ops maps always. |
| bKash | External system | Web page | Takes a payment and sends the payer back. |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Visitor, Rider, Driver, Support Officer, Admin | Browser App | Open and use the pages | HTTPS |
| Browser App | Service Worker | Requests a page. Without a service worker the request goes straight to the server. | Fetch event in the browser |
| Service Worker | Next.js Server | Loads the page | HTTPS on the same origin |
| Browser App | Next.js Server | Posts the login to `/api/session`, renews it, gets a ticket from `/api/realtime/ticket`, and calls `/api/v1/*` | HTTPS on the same origin |
| Next.js Server | Bhorsha API | Logs in, renews and logs out, reads the first data of a page, and forwards each `/api/v1` call. It adds the Bearer token from the cookie. | REST/JSON over HTTP, fixed host from `BACKEND_URL` |
| Browser App | Bhorsha API | Opens the namespace `/rider` or `/ops` with a ticket. While the API sleeps, also one call without data that wakes it up. | Socket.IO and HTTPS, host from `NEXT_PUBLIC_API_ORIGIN` |
| Browser App | Google Maps Platform | Loads the map script once, runs place search, and asks for routes when a point changes | JavaScript API over HTTPS, public browser key |
| Browser App | Public map services | Loads tiles, searches places, names points and asks for roads | HTTPS |
| Browser App | bKash | Opens the payment page whose address the API gave | HTTPS |

## Why REST calls go through the server, and the socket does not

The access token is in the httpOnly cookie `bhorsha_token`. Only the Next.js Server can read it. So the browser sends its calls to its own origin, and the server adds the token ([ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md)). For the same reason, the server can read the first data of a page before the code of the page has arrived ([ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md)). A socket stays open, so it goes straight to the API. It is opened with a ticket that works once, and not with the token ([ADR-0010](../04-adr/0010-live-socket-with-one-time-tickets.md)).

**Evidence:** `src/app/api/`, `src/proxy.ts`, `src/lib/api/client.ts`, `src/lib/api/prefetch.tsx`, `src/lib/api/keep-alive.ts`, `src/features/realtime/use-live-socket.ts`, `src/features/geo/components/maps-provider.tsx`, `src/features/trips/components/dhaka-map.tsx`, `public/sw.js`, `src/lib/env.ts`, `package.json`, `next.config.ts`
