# Bhorsha_Frontend

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TanStack Query 5](https://img.shields.io/badge/TanStack_Query-5-FF4154?logo=reactquery&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

The web app of **Bhorsha (ভরসা)**, a fair ride-hailing and ride-sharing platform for Dhaka (bike, car and CNG, with shared seats and a fare that is locked at booking and capped at the legal ceiling). One Next.js 16 app serves all four roles: riders, drivers, and the ops console for Support Officers and Admins. It holds no business logic. Every rule lives in the NestJS API, and this app only shows it.

This repository is one of three:

| Repository | What it is |
|---|---|
| **Bhorsha_Frontend** (this repo) | Next.js web app for riders, drivers and the ops console |
| [Bhorsha_Backend](https://github.com/ALPHAMAN-0/Bhorsha_Backend) | NestJS 12 REST API (`/api/v1`) with JWT auth, roles, the seat transaction, cases, strikes and appeals. Its README holds the full Architecture v3.1 document |
| [Backend_DB_Bhorsha](https://github.com/ALPHAMAN-0/Backend_DB_Bhorsha) | Source of the `siam001/bhorsha-db` Docker image: PostgreSQL 16 with 13 tables, the business rules and demo data |

> **Status:** early. The app shell, login session, API gateway, UI kit and the API helpers for identity and SOS are in place. The landing page is done, and the payment pages are placeholders for the ledger work. The rider, driver, ops and account pages listed in the menus are still to be built, and the Google Maps work in `src/features/geo/` is in progress.

## Branch owner: Siam Hossain (Admin)

This is the **`siam`** branch. Siam Hossain builds the admin module here and opens a pull request into `main` when a piece is ready. `main` is protected: only the repository owner can merge into it.

| Field | Value |
|---|---|
| SL | 1 |
| Student ID | 24-56637-1 |
| Name | Siam Hossain |
| GitHub | [@ALPHAMAN-0](https://github.com/ALPHAMAN-0) |
| Section | TBD |
| Role | Admin |
| Branch | `siam` |

### Module ownership

- Register and login (JWT, bcrypt)
- Roles guard
- Users
- Driver verification
- Fare rules
- Global exception filter
- Custom decorators
- Swagger and migrations

### Pages and code in this repo

| Page or folder | What it covers |
|---|---|
| `/login`, `/register` | Login and register pages (the session API and identity hooks already exist) |
| `/ops/users` | Users list for Admins |
| `/ops/drivers` | Driver verification (driver checks) |
| `/ops/fare-rules` | Fare rules |
| `src/features/identity/`, `src/lib/auth/`, `src/proxy.ts` | Auth, session, users and the role guard on page routes |

### Team branches

| SL | Name | Role | Branch |
|---|---|---|---|
| 1 | **Siam Hossain** | Admin | `siam` |
| 2 | Sumaiya Akter Roshni | Driver | `roshni` |
| 3 | Numman | Rider | `numman` |
| 4 | Anyka | Support | `anyka` |

Work on your own branch, push it, and open a pull request into `main`. The repository owner reviews and merges it.

## Features

- **Landing page** (`src/app/page.tsx`) for visitors, with the Bhorsha promises: legal fare cap, shared rides, pickup PIN, one-tap SOS and fair strikes.
- **Login session in httpOnly cookies.** `POST /api/session` logs in through the backend's `POST /auth/login` and stores the JWT in a cookie that page scripts can't read. It lasts exactly as long as the token (15 minutes on the backend).
- **Backend-for-frontend gateway.** `/api/v1/*` on this app forwards to `/api/v1/*` on NestJS and adds the `Authorization: Bearer` header from the cookie. The browser only talks to its own origin, so the API needs no CORS and the token never reaches page code.
- **Role-based areas.** `src/proxy.ts` (Next.js 16's replacement for middleware) sends each role to its home (`/rider`, `/driver`, `/ops`) and keeps them out of the other areas. Admin-only ops pages (`/ops/users`, `/ops/drivers`, `/ops/fare-rules`) are hidden from Support Officers. The backend still checks the role on every call.
- **Typed API client** (`src/lib/api/client.ts`) that unwraps the backend's `{ success, data, meta }` envelope, turns error envelopes into an `ApiError`, and sends the user to `/login?reason=expired` on a 401.
- **Identity hooks** (`src/features/identity/hooks.ts`): session, login, logout, register, users, staff accounts and driver verification, built on TanStack Query.
- **SOS button** (`src/features/safety/components/sos-button.tsx`): asks for the device location and calls `POST /sos` or `POST /rides/{id}/sos`, which the backend emails to the safety inbox.
- **UI kit** in `src/components/ui/`: buttons, cards, badges, alerts, dialog, form fields, table with pagination, spinners and empty states, styled with Tailwind CSS 4.
- **Payments skeleton** (`src/features/ledger/`): placeholder pages and components for rider payments, driver earnings and dues, ops refunds and the bKash return page. They follow the build steps in the backend's `ledger.module.ts`.
- **Ops console (S14)** for Support Officers and Admins, in `src/app/ops/` (frame in `ops/layout.tsx`):
  - **Live map** (`/ops/live`, `src/features/realtime/`): the first paint is `GET /ops/live` through the gateway, then the Socket.IO `/ops` namespace of the API moves the markers (`driver:location`) and updates ride statuses (`ride:updated`). An event whose ride version is not newer than the one held is dropped, and a reconnect reloads the snapshot. Without a Google Maps key the page shows the drivers and rides as tables.
  - **Case queue** (`/ops/cases`, `/ops/cases/[id]`, `src/features/cases/`): filters by status (sent to the API), category and assignee (applied to the loaded cases, because `GET /cases` only takes `status` and `limit`), "load 20 more" up to the API's 100, a case detail with the request log of the case, "Assign to me" and status changes (the API's own refusal, for example about separation of duties, is shown as it is), the case's strikes with issuing a strike from an upheld case, and deciding an appeal by id (the API has no list of appeals).
  - **Dispatch inspector** (`/ops/dispatch`, `src/features/dispatch/`): recent offers (`GET /dispatch/attempts`, filters ride, driver and status, cursor paging) and, with `?rideId=`, the ride's timeline by round (`GET /dispatch/rides/:rideId`). A 404 from a backend that does not have these endpoints yet shows an explanation instead of an error.
- **Maps (in progress)**: `src/features/geo/` uses `@vis.gl/react-google-maps` for the map, place search and route line. Until it lands, `src/lib/geo.ts` offers a list of known Dhaka places and the device location.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19 |
| Language | TypeScript 5, path alias `@/*` → `src/*` |
| Data fetching | TanStack Query 5 (15 s stale time; no retry on 4xx) |
| Styling | Tailwind CSS 4 through `@tailwindcss/turbopack`, Geist font, `lucide-react` icons |
| Maps | `@vis.gl/react-google-maps` with a Google Maps browser key (in progress) |
| Lint | ESLint 9 with `eslint-config-next` (core web vitals and TypeScript rules) |
| Package manager | pnpm |

## Architecture

```mermaid
flowchart LR
    browser["Browser<br/>React pages and TanStack Query"]

    subgraph nextServer["Bhorsha_Frontend: Next.js server, port 3001"]
        proxy["src/proxy.ts<br/>role check on page routes"]
        session["app/api/session<br/>log in, log out, who am I"]
        gateway["app/api/v1/[...path]<br/>forwards to the API"]
    end

    subgraph backend["Bhorsha_Backend: NestJS, port 3000"]
        api["REST /api/v1<br/>JwtAuthGuard, RolesGuard"]
    end

    db[("Backend_DB_Bhorsha image<br/>PostgreSQL 16, port 5433")]
    maps{{"Google Maps JavaScript API"}}

    browser -->|"page request"| proxy
    browser -->|"phone and password"| session
    browser -->|"fetch /api/v1/..."| gateway
    session -->|"POST /auth/login"| api
    gateway -->|"Bearer token from cookie"| api
    api -->|"TypeORM"| db
    browser -.->|"map tiles, places"| maps
```

The browser never calls NestJS directly. It calls this app's route handlers on its own origin. `app/api/session/route.ts` exchanges the phone and password for a JWT and keeps it in the `bhorsha_token` httpOnly cookie, plus a `bhorsha_user` cookie with the name and role for the header. `app/api/v1/[...path]/route.ts` is a fixed-origin gateway: only the path and query come from the request, the upstream host is always `BACKEND_URL`, and `auth/login` is blocked there so the token can't leak through it.

**Live connection.** The browser may not hold the JWT, so the socket does not use it. `POST /api/realtime/ticket` (`src/app/api/realtime/ticket/route.ts`) reads the cookie on the server, calls the backend's `POST /realtime/ticket` and returns only `{ ticket, expiresInSeconds }`. The browser then connects straight to the backend (`NEXT_PUBLIC_API_ORIGIN` + `/ops`, path `/socket.io`) with `auth: { ticket }`, and joins `ops:dhaka` on the server. A ticket works once for 60 seconds, so every connection attempt, including a reconnect, fetches a new one. This is the one place the browser calls the API directly, so the API's `CORS_ORIGINS` must list this app's origin.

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
    A-->>S: accessToken and user
    S-->>U: Set httpOnly cookies, return home path for the role
    U->>G: GET /api/v1/rides/my
    G->>A: same path with Authorization Bearer token
    A-->>G: success, data, meta envelope
    G-->>U: response passed through
    Note over G,U: on 401 the gateway deletes the cookies and the client goes to /login
```

## How It Works

1. **Visiting a page.** `src/proxy.ts` runs for `/`, `/login`, `/register`, `/rider/*`, `/driver/*`, `/ops/*` and `/account/*`. A signed-in user on the landing or login page goes to their role's home (`HOME_BY_ROLE` in `src/lib/auth/roles.ts`). A visitor on a protected page goes to `/login?next=...`, and an expired token adds `reason=expired` and clears the cookies.
2. **Logging in.** `useLogin()` in `src/features/identity/hooks.ts` posts to `/api/session`. The route calls the backend, checks the returned user with `toSessionUser()`, and `startSession()` in `src/lib/auth/session.ts` writes both cookies with `maxAge` equal to the token's remaining lifetime.
3. **Calling the API.** Feature modules call `api.get/post/patch/...` from `src/lib/api/client.ts` with the same paths that Swagger shows (for example `api.post('/sos', ...)`). The client adds `/api/v1`, and the gateway adds the token and forwards the request.
4. **Errors.** The backend answers `{ success: false, error: { code, message, details }, meta: { requestId } }`. The client turns that into an `ApiError` with the status, code, field errors and request ID, and `ErrorAlert` shows it. A 401 sends the user back to the login page.
5. **Menus.** `src/components/layout/nav-config.ts` defines the links of the four areas (rider, driver, ops, account). `AppShell` shows them in the header, or in a sidebar for the ops console.

## Project Structure

```text
Bhorsha_Frontend/
├── src/
│   ├── proxy.ts                    page guard: who is logged in and which area their role may open
│   ├── app/
│   │   ├── layout.tsx              root layout, Geist fonts, TanStack Query provider
│   │   ├── page.tsx                public landing page
│   │   ├── api/session/route.ts    log in / who am I / log out (httpOnly cookies)
│   │   ├── api/v1/[...path]/route.ts  gateway to the NestJS API
│   │   ├── rider/payments/         placeholder: rider payments and refunds
│   │   ├── driver/earnings/        placeholder: driver earnings and dues
│   │   ├── ops/payments/           placeholder: all payments, one payment, refunds
│   │   └── payments/return/        placeholder: bKash return page
│   ├── components/
│   │   ├── layout/                 AppShell, area nav, user menu, page header, logo, nav-config.ts
│   │   └── ui/                     button, card, badge, alert, dialog, field, table, feedback
│   ├── features/                   one folder per backend module
│   │   ├── identity/               api.ts, hooks.ts, types.ts (auth, users, driver checks)
│   │   ├── safety/                 SOS api and SosButton
│   │   ├── fleet/                  driver profile and vehicle types
│   │   ├── ledger/                 payments skeleton (api, hooks, components)
│   │   └── geo/                    Google Maps components and config (in progress)
│   └── lib/
│       ├── api/                    client.ts (fetch wrapper), errors.ts (ApiError)
│       ├── auth/                   cookies, roles, session, token claims
│       ├── env.ts                  BACKEND_URL (server only)
│       ├── format.ts               Tk, km and date formatting
│       └── geo.ts                  Dhaka places, distance, device location
├── doc/                            Google Maps API setup notes and screenshots
├── .env.example                    BACKEND_URL and the Google Maps settings
├── next.config.ts                  Cache Components, Turbopack Tailwind loader
└── package.json                    scripts (pnpm)
```

## Getting Started

### Prerequisites

- Node.js LTS (Next.js 16 needs 20.9 or newer) and pnpm
- The Bhorsha API running locally. Follow [Bhorsha_Backend → Getting Started](https://github.com/ALPHAMAN-0/Bhorsha_Backend#20-getting-started): it starts the `siam001/bhorsha-db` database from [Backend_DB_Bhorsha](https://github.com/ALPHAMAN-0/Backend_DB_Bhorsha) with Docker, then the API with `pnpm start:dev` on port 3000.
- A Google Maps browser key, only for the map features

### Install and run

```bash
git clone https://github.com/ALPHAMAN-0/Bhorsha_Frontend.git
cd Bhorsha_Frontend
pnpm install
cp .env.example .env          # Windows: copy .env.example .env
pnpm dev                      # http://localhost:3001
```

### Environment variables

```env
# Where the NestJS API runs. Only the Next.js server calls it.
BACKEND_URL=http://localhost:3000

# Google Maps (Maps JavaScript API, Places API (New), Routes API)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_BROWSER_KEY
NEXT_PUBLIC_GOOGLE_MAP_ID=DEMO_MAP_ID

# The API's public origin for the ops live map's socket (no /api/v1)
NEXT_PUBLIC_API_ORIGIN=http://localhost:3000
```

| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Base URL of the NestJS API, without `/api/v1`. Read on the server only (`src/lib/env.ts`). `.env.example` and the code default to `http://localhost:3002`, but the backend listens on `PORT=3000` by default, so set this to match the port your API uses |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps browser key. Restrict it to `http://localhost:3001/*` and to the three APIs above |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Map ID for the map pins; `DEMO_MAP_ID` works while developing |
| `NEXT_PUBLIC_API_ORIGIN` | The backend's public origin, without `/api/v1` and without a trailing slash, for the live map's Socket.IO connection (the browser connects to it directly with a ticket). Use the same port as `BACKEND_URL`. Defaults to `http://localhost:3002` in development; required in a production build. The API's `CORS_ORIGINS` must include this app's origin |

Restart `pnpm dev` after changing `.env`. `NEXT_PUBLIC_` values are built into the browser code, so a production build has to be rebuilt after a change.

### Scripts

| Command | Does |
|---|---|
| `pnpm dev` | Development server on port 3001 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build on port 3001 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generate the route types (`next typegen`), then `tsc --noEmit` |
| `pnpm test` | Unit tests (Vitest): the live-map reducer, filter and query builders, the ticket route |

### Logging in

Use the demo accounts that come with the database image. Every password is `Bhorsha@123`, and you log in with the phone number: for example `+8801711000003` (rider), `+8801911000005` (driver) or `+8801700000001` (admin). The full list is in [Backend_DB_Bhorsha → Demo accounts](https://github.com/ALPHAMAN-0/Backend_DB_Bhorsha#10-demo-accounts-and-demo-story). The login page itself is still to be built, so for now `POST /api/session` with `{ "phone": "...", "password": "..." }` starts a session.

## Status

| Area | Pages in the menus | State |
|---|---|---|
| Visitor | `/`, `/login`, `/register` | Landing page done; login and register pages to do (the session API and hooks exist) |
| Rider | `/rider`, `/rider/share`, `/rider/rides`, `/rider/payments` | To do; payments is a placeholder |
| Driver | `/driver`, `/driver/rides`, `/driver/offers`, `/driver/vehicles`, `/driver/earnings` | To do; earnings is a placeholder |
| Ops console | `/ops` plus live map, cases, dispatch, strikes, appeals, rides, audit log, users, driver checks, fare rules, payments | Live map, case queue and dispatch inspector done (S14); the rest to do, payments is a placeholder |
| Account | `/account`, `/account/cases`, `/account/strikes` | To do |

## Author

[ALPHAMAN-0](https://github.com/ALPHAMAN-0)

## License

[MIT](LICENSE) © 2026 SIAM HOSSAIN
