# Bhorsha_Frontend

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TanStack Query 5](https://img.shields.io/badge/TanStack_Query-5-FF4154?logo=reactquery&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

The web app of **Bhorsha Ride (ভরসা রাইড)**, a fair ride-hailing and ride-sharing platform for Dhaka (bike, car and CNG, with shared seats and a fare that is locked at booking and capped at the legal ceiling). One Next.js 16 app serves riders, the ops console for Support Officers and Admins, and the drivers' earnings. Drivers do their rides in the separate [driver app](driver-app/README.md), and the [support app](support-app/README.md) has the support pages alone. This app holds no business logic. Every rule lives in the NestJS API, and this app only shows it.

**Online:** [bhorsha-frontend.vercel.app](https://bhorsha-frontend.vercel.app), for drivers [bhorsha-driver-app.vercel.app](https://bhorsha-driver-app.vercel.app), and for support [bhorsha-support-app.vercel.app](https://bhorsha-support-app.vercel.app). The API sleeps on its free plan. After a break the web app says that the server is starting, and goes on by itself after about a minute. **Documentation:** [docs](docs/README.md).

This repository is one of three:

| Repository | What it is |
|---|---|
| **Bhorsha_Frontend** (this repo) | Next.js web app for riders and the ops console, the driver app in [driver-app](driver-app/README.md) and the support app in [support-app](support-app/README.md) |
| [Bhorsha_Backend](https://github.com/ALPHAMAN-0/Bhorsha_Backend) | NestJS 12 REST API (`/api/v1`) and its live sockets. Its README holds the full Architecture v3.1 document |
| [Backend_DB_Bhorsha](https://github.com/ALPHAMAN-0/Backend_DB_Bhorsha) | Source of the `siam001/bhorsha-db` Docker image: PostgreSQL 16 with 13 tables, the business rules and demo data |

> **Status:** the rider app, the account pages and the ops console work against the API on `main` of Bhorsha_Backend, and they are [online](#hosting). Not built: push notifications. Text messages (sign-up codes, the SOS link) stay in the API's log until the API has an SMS gateway. No email leaves the online API either, because it has no key for an email service. Not tried yet: the Google map with a real key (without one the app uses OpenStreetMap).

## Team

Each member builds on their own branch and opens a pull request into `main`. `main` is protected: only the repository owner can merge into it.

| Name | Role | Branch | Pages and code in this repo |
|---|---|---|---|
| Siam Hossain ([@ALPHAMAN-0](https://github.com/ALPHAMAN-0)) | Admin | `siam` | `/`, `/login`, `/register`, `/reset-password`, `/account`; in the ops console the dashboard, the live map, users, drivers, fare rules, floods, zones, payments and dispatch; the shared design and forms; Docker, hosting and CI. Details: [the `siam` part](docs/parts/siam-branch.md) |
| Sumaiya Akter Roshni ([@sumaiya-akter-roshni](https://github.com/sumaiya-akter-roshni)) | Driver | `roshni` | The driver app, in [driver-app](driver-app/README.md); `src/features/fleet/` |
| Mahbuba Nasrin ([@MahbubaNasrin-54976](https://github.com/MahbubaNasrin-54976)) | Support | `nasrin` | `/report-problem`; the support app, in [support-app](support-app/README.md) |
| Numman ([@Numman07](https://github.com/Numman07)) | Rider | `numman` | `/rider` and the pages under it, `/ops/rides`, `/ops/rides/[id]`; `src/features/rider/`, `src/features/trips/`, `src/features/safety/`; the `Dockerfile` of the web app. Details: [rider pages](doc/rider-pages.md) |
| Anyka | Support | `anyka` | |

## Contributors

Everyone who wrote code in this repository. The [contributors graph](https://github.com/ALPHAMAN-0/Bhorsha_Frontend/graphs/contributors) shows who did how much, and when.

<table>
  <tr>
    <td align="center"><a href="https://github.com/ALPHAMAN-0"><img src="https://github.com/ALPHAMAN-0.png?size=160" width="80" height="80" alt=""><br>Siam Hossain</a></td>
    <td align="center"><a href="https://github.com/sumaiya-akter-roshni"><img src="https://github.com/sumaiya-akter-roshni.png?size=160" width="80" height="80" alt=""><br>Sumaiya Akter Roshni</a></td>
    <td align="center"><a href="https://github.com/MahbubaNasrin-54976"><img src="https://github.com/MahbubaNasrin-54976.png?size=160" width="80" height="80" alt=""><br>Mahbuba Nasrin</a></td>
    <td align="center"><a href="https://github.com/Numman07"><img src="https://github.com/Numman07.png?size=160" width="80" height="80" alt=""><br>Numman</a></td>
  </tr>
</table>

## Features

**For riders**

- **Book a ride** (`/rider`, then `/rider/choose`): pick the places on a map, by name, or from the last trips. Choose car, bike or CNG, alone or shared, and see the price of each before booking. The fare is locked when the ride is booked.
- **The ride as it happens** (`/rider/ride/[id]`): the search for a driver, then the driver's first name, rating, number plate and position, the pickup PIN, a chat with masked contact, and at the end what to pay and a rating. One address for the whole ride. A Socket.IO connection brings the changes; while it is down the page asks every few seconds instead.
- **Sharing** (`/rider/going-your-way`, `/rider/share`): seats going your way, invites from drivers, and the question whether your own ride may take another rider. Nobody is added without a yes.
- **When something goes wrong:** what cancelling costs before you confirm it, a new driver after a breakdown, and an SOS (`/rider/sos`, and in the header of every rider page). Hold it for one second: it alerts the ops team and texts your emergency contact a live link.
- **Safety** (`/rider/safety`): the emergency contact, the location for an SOS, and what protects every ride.
- **Report a problem** (`/report-problem`): what happened, on which ride, with photos or a PDF.
- **Deep water and no-entry zones** (`/rider/report-flood`, and on the map): report deep water, confirm or deny a report.
- **Dashboard** (`/rider/dashboard`): rides and spending of the last six months, counted from the ride history.
- **Payments** (`/rider/payments`): pay by bKash, see refunds. bKash sends the payer back to `/payments/return`, which waits for the API to confirm the payment.
- **Installable** (`src/app/manifest.ts`, `public/sw.js`): the app can be added to the home screen. Without a connection it shows a page with the emergency number. It never stores a page or an API answer on the phone, so nobody sees an old fare.

**For everyone with a login**

- **Accounts:** sign up with a texted code, log in, reset a forgotten password, edit the profile and the emergency contact.
- **Reports, strikes and appeals** (`/account/cases`, `/account/strikes`): report a problem with photos or a PDF, follow it, and appeal a strike.
- **Earnings for drivers** (`/driver/earnings`): what was earned, the commission owed on cash fares, and paying it by bKash.

**Ops console** for Support Officers and Admins (`src/app/ops/`)

| Page | What it does |
|---|---|
| `/ops` | What needs attention now: SOS alerts, the numbers of the day, the cases that wait and, for an Admin, the drivers who wait for a decision |
| `/ops/live` | Drivers, waiting riders, deep water and SOS alerts on a map of Dhaka (Leaflet with OpenStreetMap, no key needed). The first paint is `GET /ops/live`, then the `/ops` socket moves the pins. An event whose ride version is not newer than the one held is dropped, and a reconnect reloads the snapshot |
| `/ops/sos` | Every SOS with the phone number to call, the driver and the plate of that moment. A new SOS also shows on every other ops page |
| `/ops/cases` | The case queue: filters, "Assign to me", evidence, the request log of the case, status changes, and issuing a strike from an upheld case |
| `/ops/dispatch` | Which drivers were offered a ride, round by round, and why it did or did not work out |
| `/ops/strikes`, `/ops/appeals` | Strikes, and deciding appeals. The API does not let anyone decide an appeal against their own strike |
| `/ops/rides`, `/ops/rides/[id]` | All rides by status, and one ride with its map, its steps with their times, the people and what each rider paid |
| `/ops/payments` | Payments, refunds and the daily check against bKash |
| `/ops/floods`, `/ops/zones` | Reports of deep water, and the areas that some vehicles may not enter |
| `/ops/audit-logs` | Who changed what |
| `/ops/users`, `/ops/drivers`, `/ops/fare-rules` | Admin only: users, staff accounts and suspensions, driver checks with their documents, and prices |

**Under the hood**

- **Login session in httpOnly cookies.** `POST /api/session` logs in at the API and keeps both tokens in cookies that page scripts cannot read. The access token lasts 15 minutes; `src/lib/api/keep-alive.ts` renews it before it runs out.
- **Backend-for-frontend gateway.** `/api/v1/*` on this app forwards to `/api/v1/*` on NestJS and adds the `Authorization: Bearer` header from the cookie. The token never reaches page code. A call that changes something must come from this app's own pages (`src/lib/security/same-origin.ts`).
- **Role-based areas.** `src/proxy.ts` (Next.js 16's replacement for middleware) sends each role to its home (`/rider`, `/driver`, `/ops`) and keeps them out of the other areas. The API still checks the role on every call.
- **Typed API client** (`src/lib/api/client.ts`) that unwraps the API's `{ success, data, meta }` envelope and turns error envelopes into an `ApiError`. Booking, joining, accepting and paying carry an idempotency key, so a repeated tap cannot do it twice.
- **First data with the page.** Every page has a static frame that is there at once. For the profile and most ops pages the server reads the first data and streams it into the frame. Which page works how, and what it gained: [Rendering and speed](docs/parts/rendering-and-speed.md).
- **One way to check a form** (`src/lib/forms/`): the rules of the API in Zod Mini, each problem beside its field, also when the API refuses it.
- **UI kit** in `src/components/ui/`: buttons, cards, badges, alerts, dialog, form fields, table with pagination, file preview, spinners and empty states.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19 |
| Language | TypeScript 5, path alias `@/*` → `src/*` |
| Data fetching | TanStack Query 5 (15 s stale time; no retry on 4xx), Socket.IO client for what is live |
| Forms | Zod Mini, loaded when a form is used |
| Styling | Tailwind CSS 4 through `@tailwindcss/turbopack`, Plus Jakarta Sans and Hind Siliguri fonts, `lucide-react` icons |
| Maps | Leaflet with OpenStreetMap and Esri; for riders `@vis.gl/react-google-maps` when a Google Maps browser key is set |
| Tests | Vitest and Testing Library |
| Lint | ESLint 9 with `eslint-config-next` (core web vitals and TypeScript rules) |
| Package manager | pnpm |

## Architecture

```mermaid
flowchart LR
    browser["Browser<br/>React pages and TanStack Query"]

    subgraph nextServer["Bhorsha_Frontend: Next.js server, port 3001"]
        proxy["src/proxy.ts<br/>role check on page routes"]
        pages["app/**/page.tsx<br/>static frame, then the first data"]
        session["app/api/session<br/>log in, renew, log out, who am I"]
        gateway["app/api/v1/[...path]<br/>forwards to the API"]
        ticket["app/api/realtime/ticket<br/>one-time socket ticket"]
    end

    subgraph backend["Bhorsha_Backend: NestJS, port 3000"]
        api["REST /api/v1<br/>JwtAuthGuard, RolesGuard"]
        sockets["Socket.IO<br/>/rider and /ops"]
    end

    db[("Backend_DB_Bhorsha image<br/>PostgreSQL 16, port 5433")]
    maps{{"Map servers<br/>OpenStreetMap or Google"}}

    browser -->|"page request"| proxy
    proxy -->|"allowed"| pages
    pages -->|"first data, with the token from cookie"| api
    browser -->|"phone and password"| session
    browser -->|"fetch /api/v1/..."| gateway
    browser -->|"before each connection"| ticket
    browser <-->|"live events, with the ticket"| sockets
    session -->|"POST /auth/login, /auth/refresh"| api
    gateway -->|"Bearer token from cookie"| api
    ticket -->|"POST /realtime/ticket"| api
    api -->|"TypeORM"| db
    browser -.->|"map tiles, places, routes"| maps
```

For data the browser never calls NestJS directly. It calls this app's route handlers on its own origin. `app/api/session/route.ts` exchanges the phone and password for two tokens and keeps them in httpOnly cookies: `bhorsha_token` (the access token) and `bhorsha_refresh` (sent only to `/api/session`). A third cookie, `bhorsha_user`, holds the name and role for the header. `app/api/v1/[...path]/route.ts` is a fixed-origin gateway: only the path and query come from the request, the upstream host is always `BACKEND_URL`, and `auth/login`, `auth/refresh` and `auth/logout` are blocked there so no token can leak through it.

**Live connection.** The browser may not hold the JWT, so the socket does not use it. `POST /api/realtime/ticket` (`src/app/api/realtime/ticket/route.ts`) reads the cookie on the server, calls the backend's `POST /realtime/ticket` and returns only `{ ticket, expiresInSeconds }`. The browser then connects straight to the backend (`NEXT_PUBLIC_API_ORIGIN` + `/rider` or `/ops`, path `/socket.io`) with `auth: { ticket }`. A ticket works once for 60 seconds, so every connection attempt, including a reconnect, fetches a new one. This is the one place the browser calls the API directly, so the API's `CORS_ORIGINS` must list this app's origin.

`src/proxy.ts` reads the token's claims (without checking the signature, which only the backend can do) to route pages. It doesn't replace the backend's checks: the API verifies the token and the role on every request.

### Logging in and calling the API

```mermaid
sequenceDiagram
    participant U as Browser
    participant S as "Next.js /api/session"
    participant G as "Next.js /api/v1/*"
    participant A as "NestJS API"

    U->>S: POST phone and password
    S->>A: POST /api/v1/auth/login
    A-->>S: access token, refresh token and user
    S-->>U: Set httpOnly cookies, return home path for the role
    U->>G: GET /api/v1/rides/my
    G->>A: same path with Authorization Bearer token
    A-->>G: success, data, meta envelope
    G-->>U: response passed through
    Note over U,S: before the 15 minutes are over
    U->>S: POST /api/session/refresh
    S->>A: POST /api/v1/auth/refresh
    A-->>S: a new pair of tokens, the old refresh token is used up
    S-->>U: Set the new cookies
    Note over U,A: when the API refuses the refresh token, the browser goes to /login
```

## How It Works

1. **Visiting a page.** `src/proxy.ts` runs for `/`, `/login/*`, `/register/*`, `/rider/*`, `/driver/*`, `/ops/*` and `/account/*`. A signed-in user on the landing or login page goes to their role's home (`HOME_BY_ROLE` in `src/lib/auth/roles.ts`). A visitor on a protected page goes to `/login?next=...`, or to `/login/staff?next=...` for the ops console.
2. **Staying logged in.** `startSession()` in `src/lib/auth/session.ts` writes the cookies. `src/lib/api/keep-alive.ts` renews the access token half a minute before it runs out, and once more when a call gets a 401. A refresh token works once and the API ends the login when one is used twice, so only one tab renews at a time (a Web Lock).
3. **Calling the API.** Feature modules call `api.get/post/patch/...` from `src/lib/api/client.ts` with the same paths that Swagger shows (for example `api.post('/sos', ...)`). The client adds `/api/v1`, and the gateway adds the token and forwards the request.
4. **Errors.** The backend answers `{ success: false, error: { code, message, details }, meta: { requestId } }`. The client turns that into an `ApiError` with the status, code, field errors and request ID, and `ErrorAlert` shows it, with a short reference (the first 8 characters of the request ID) that support can look up in the request log. A 401 sends the user back to the login page.
5. **A sleeping API.** On its free plan the API sleeps after 15 minutes. `src/lib/api/wake.ts` then asks `/api/awake` until it answers, `ServerStarting` says so at the bottom of the page, and reads and logins are sent again. Other writes do not wait: when they are refused, the user reads why ([ADR-0016](docs/04-adr/0016-the-browser-waits-for-a-sleeping-api.md)).
6. **Menus.** `src/components/layout/nav-config.ts` defines the links of the four areas (rider, driver, ops, account). `AppShell` shows them in the header, and `OpsShell` in the dark sidebar of the ops console.
7. **Live updates.** `useLiveSocket()` in `src/features/realtime/use-live-socket.ts` keeps one connection to the API's `/rider` or `/ops` namespace, with a fresh ticket for every attempt. An event mostly says "read this again": the page then asks the API, so a lost event can never leave a wrong price or status on the screen.
8. **Maps.** Without a Google key the rider's map is Leaflet with tiles from OpenStreetMap ("Detailed") and Esri ("Streets" and "Satellite"). Places come from Photon, the name of a pin from Nominatim, and the route line from the public OSRM server. These are free public servers for light use, and they see the places a rider looks up. Before real riders use the app, set a Google key or host your own. The maps of the ops console always use Leaflet with OpenStreetMap.

## Project Structure

```text
Bhorsha_Frontend/
├── src/
│   ├── proxy.ts                    page guard: who is logged in and which area their role may open
│   ├── app/
│   │   ├── layout.tsx              root layout, fonts, TanStack Query provider
│   │   ├── manifest.ts             makes the app installable
│   │   ├── page.tsx                public landing page
│   │   ├── error.tsx not-found.tsx global-error.tsx   when something is wrong (each area has its own error.tsx)
│   │   ├── login/ register/ reset-password/           also login/staff and register/driver
│   │   ├── api/session/            log in / renew / who am I / log out (httpOnly cookies)
│   │   ├── api/awake/              wakes the API up and says when it answers
│   │   ├── api/v1/[...path]/       gateway to the NestJS API
│   │   ├── api/realtime/ticket/    one-time ticket for the live socket
│   │   ├── rider/                  book, the ride, share, my rides, payments, safety, SOS, dashboard
│   │   ├── report-problem/         report a problem with a ride, for riders and drivers
│   │   ├── driver/                 link to the driver app, earnings
│   │   ├── ops/                    the ops console, one folder per page
│   │   ├── account/                profile, reports, strikes
│   │   ├── payments/return/        where bKash sends the payer back
│   │   └── map-check/              development only: is the Google key working?
│   ├── components/
│   │   ├── layout/                 AppShell, OpsShell, area nav, user menu, page header, nav-config.ts
│   │   └── ui/                     button, card, badge, alert, dialog, field, table, feedback
│   ├── features/                   api calls, hooks and components, one folder per subject
│   │   ├── identity/ account/      login and sign-up; profile, reports and strikes of the user
│   │   ├── rider/                  the pages of the rider app, and the trip that is being planned
│   │   ├── trips/ safety/ flood/   rides, sharing, chat, the map; SOS; floods and zones
│   │   ├── ledger/                 payments, earnings, refunds, reconciliation
│   │   ├── realtime/               the live socket and the ops live map
│   │   ├── dashboard/ cases/ dispatch/ fleet/ users/ …  the ops console's subjects
│   │   ├── ops/                    list, filter and dialog parts the ops pages share
│   │   └── geo/                    Google Maps components, and the map tiles of the ops console
│   └── lib/
│       ├── api/                    client, errors, idempotency keys, keep-alive, the call to NestJS, reads on the server
│       ├── auth/                   cookies, roles, session, token claims
│       ├── forms/                  one hook for all forms, and the fields that they share
│       ├── security/               same-origin check for calls that change something
│       └── env.ts, format.ts, phone.ts, geo.ts …
├── driver-app/                     the driver app, with its own package.json and README
├── support-app/                    the support app, with its own package.json and README
├── docs/                           architecture, decisions, requirements, and one page per part
├── public/                         app icons, sw.js and offline.html
├── doc/                            the rider pages and their tests; Google Maps API setup notes
├── .github/workflows/ci.yml        types, lint, tests, builds and the image on every push; deploys main
├── .env.example                    every setting, with placeholders
├── Dockerfile                      the web app as an image
└── package.json                    scripts (pnpm)
```

## Getting Started

### Prerequisites

- Node.js LTS (Next.js 16 needs 20.9 or newer) and pnpm
- The Bhorsha API running locally. Follow [Bhorsha_Backend → Getting Started](https://github.com/ALPHAMAN-0/Bhorsha_Backend#20-getting-started): it starts the `siam001/bhorsha-db` database from [Backend_DB_Bhorsha](https://github.com/ALPHAMAN-0/Backend_DB_Bhorsha) with Docker, then the API with `pnpm start:dev` on port 3000.
- Optional: a Google Maps browser key for the riders' maps. Without it they use OpenStreetMap

### Install and run

```bash
git clone https://github.com/ALPHAMAN-0/Bhorsha_Frontend.git
cd Bhorsha_Frontend
pnpm install
cp .env.example .env          # Windows: copy .env.example .env
pnpm dev                      # http://localhost:3001
```

**Or start everything at once.** With only Docker, one command in the folder `bhorsha/` of Bhorsha_Backend starts the database, the API, this app and a mailbox for tests: `docker compose --profile app up -d --build`. More in [its README](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/bhorsha/README.md).

### Environment variables

Copy `.env.example` and set the port your API uses. The two API addresses must match it.

| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Base URL of the NestJS API, without `/api/v1`. Read on the server only (`src/lib/env.ts`). `.env.example` and the code default to `http://localhost:3002`, but the API listens on `PORT=3000` by default, so set this to the port your API uses |
| `NEXT_PUBLIC_API_ORIGIN` | The API's public origin, without `/api/v1` and without a trailing slash, for the live connection (the browser connects to it directly with a ticket). Defaults to `http://localhost:3002` in development; required in a production build. The API's `CORS_ORIGINS` must include this app's origin |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional Google Maps browser key for the riders' maps. Restrict it to `http://localhost:3001/*` and to Maps JavaScript API, Places API (New) and Routes API |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Map ID for the map pins; `DEMO_MAP_ID` works while developing |
| `NEXT_PUBLIC_DRIVER_APP_URL` | Where the driver app is hosted, for the button on `/driver`. Empty: the page only explains |
| `NEXT_PUBLIC_DEMO_ACCOUNTS` | `true` shows the seed accounts as one-tap logins in a production build. Only for a demo site: one of them is an admin |
| `WEB_GATEWAY_SECRET` | Optional, the same value as on the API (`openssl rand -hex 32`). With it the API's limits per network count this app's visitors one by one instead of this server. Set it only on a host that writes `X-Forwarded-For` itself, as Vercel does |

Restart `pnpm dev` after changing `.env`. `NEXT_PUBLIC_` values are built into the browser code, so a production build has to be rebuilt after a change.

### Scripts

| Command | Does |
|---|---|
| `pnpm dev` | Development server on port 3001 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build on port 3001 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generate the route types (`next typegen`), then `tsc --noEmit` |
| `pnpm test` | Unit and component tests (Vitest) |

### Logging in

Use the demo accounts that come with the database image. Every password is `Bhorsha@123`, and you log in with the phone number: for example `+8801711000003` (rider), `+8801911000005` (driver) or `+8801700000001` (admin). The full list is in [Backend_DB_Bhorsha → Demo accounts](https://github.com/ALPHAMAN-0/Backend_DB_Bhorsha#10-demo-accounts-and-demo-story). Riders and drivers log in on `/login`, Support Officers and Admins on `/login/staff`. In development `/login` offers the rider as a one-tap login, and `/login/staff` the Admin and the Support Officer. Sign-up and password codes are not texted: the API writes them to its log.

## Docker

The [Dockerfile](Dockerfile) makes an image of the web app, with only what it needs to run:

```bash
docker build -t bhorsha-web .
docker run --rm -p 3001:3001 -e BACKEND_URL=http://host.docker.internal:3002 bhorsha-web
```

`BACKEND_URL` is the API as the container sees it: `host.docker.internal` is your own computer. The `NEXT_PUBLIC_` values are built in, so another one needs a new build, for example `--build-arg NEXT_PUBLIC_API_ORIGIN=http://localhost:3000`.

GitHub builds the image for every pull request and starts it once. From `main` it is also published, built for the hosted API, as `ghcr.io/alphaman-0/bhorsha-web`.

## Hosting

| Part | Where | Address |
|---|---|---|
| Web app | Vercel | [bhorsha-frontend.vercel.app](https://bhorsha-frontend.vercel.app) |
| Driver app | Vercel | [bhorsha-driver-app.vercel.app](https://bhorsha-driver-app.vercel.app) |
| Support app | Vercel | [bhorsha-support-app.vercel.app](https://bhorsha-support-app.vercel.app) |
| API | Render | [bhorsha-api.onrender.com/api/docs](https://bhorsha-api.onrender.com/api/docs) |
| Database | Neon (PostgreSQL) | only the API reaches it |

**After a merge into `main`** the workflow checks everything again. Only when all checks are green does it deploy the web app to Vercel. Render does the same for the API. The driver app and the support app are deployed [by hand](docs/02-arc42/07-deployment-view.md#by-hand). No key is stored on GitHub: Vercel trusts this workflow on `main` ([how](docs/02-arc42/07-deployment-view.md#from-main-to-the-live-site)).

To host it somewhere else, use a host that runs a Next.js server, because the login cookies and the gateway live on the server.

1. Host the API first ([Bhorsha_Backend: DEPLOY.md](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/bhorsha/doc/DEPLOY.md)).
2. Here, set `BACKEND_URL` and `NEXT_PUBLIC_API_ORIGIN` to the API's https address before the build.
3. On the API, add this site's https origin to `CORS_ORIGINS` (for the live connection), and set `PAYMENT_RETURN_URL` to `https://<this site>/payments/return`.
4. Optional: the same `WEB_GATEWAY_SECRET` on both.

## Status

| Area | Pages | State |
|---|---|---|
| Visitor | `/`, `/login`, `/register`, `/reset-password` | Done |
| Rider | `/rider` and the pages under it, `/report-problem` | Done. One seat per booking, because the API's booking takes no seat number. Women-only sharing appears once the API switches it on |
| Driver | `/driver`, `/driver/earnings` | Done. Rides, offers and vehicles are in the driver app |
| Ops console | `/ops` and the pages listed above | Done |
| Account | `/account`, `/account/cases`, `/account/strikes` | Done |
| Hosting | Web app, driver app, support app, API and database | Done, on free plans |
| Later | Push notifications, an SMS gateway and a key for emails in the API | To do |

## Author

[ALPHAMAN-0](https://github.com/ALPHAMAN-0)

## License

[MIT](LICENSE) © 2026 SIAM HOSSAIN
