# 1. Introduction and goals

This section says what the app is for, how far it has been built, and which qualities matter most.

## Requirements overview

Bhorsha Ride (ভরসা রাইড; ভরসা means "trust") is a ride-hailing and seat-sharing platform for Dhaka. It offers bike, car and CNG rides, and shared seats. The API locks the fare at booking and caps it at the legal ceiling. This repository is the web app. It serves four kinds of user from one Next.js app:

- **Riders** book and share rides, follow them live, pay for them and ask for help.
- **Drivers** see their earnings and settle dues here. Rides, offers and vehicles are in the driver app, a separate app in the folder [`driver-app/`](../../driver-app/README.md) of this repository.
- **Support Officers** and **Admins** use the ops console for SOS alerts, the live map, cases, strikes, appeals, rides, payments and zones. Admins also manage users, driver checks and fare rules.
- **Visitors** see the landing page and log in or sign up.

Key features that the code has today:

- Landing page with the platform's promises (`src/app/page.tsx`).
- Login, sign-up and password reset. The login is kept in httpOnly cookies and renews itself (`src/app/api/session/`, `src/lib/api/keep-alive.ts`).
- Gateway from the browser to the API, with the token added on the server (`src/app/api/v1/[...path]/route.ts`).
- Role-based page guard (`src/proxy.ts`, `src/lib/auth/roles.ts`).
- Booking with a quote and a map, shared rides, and the ride as it happens with PIN, chat, receipt and rating. Each step has its own page (`src/features/rider/`, `src/features/trips/`).
- A dashboard for the rider, with the rides and the spending of each month, counted from the ride history (`src/features/rider/components/rider-dashboard.tsx`).
- SOS for riders on every rider page, also as a page with a button to hold for one second, and SOS alerts for officers on every ops page (`src/features/safety/`, `src/features/rider/components/rider-sos.tsx`, `src/features/sos/`).
- bKash and cash payments, refunds, earnings and dues (`src/features/ledger/`).
- Problem reports with photos, strikes and appeals (`src/features/account/`, `src/features/cases/`).
- The ops console, with a dashboard and a live map of the city (`src/app/ops/`, `src/features/dashboard/`, `src/features/realtime/`).
- An installable app with an offline page (`src/app/manifest.ts`, `public/sw.js`).

The full list of requirements, with their status and tests, is in the [requirements traceability matrix](../05-rtm/README.md).

## Status

| Area | State |
|------|-------|
| Landing page, login, sign-up, password reset | Built |
| Rider pages, account pages, ops console | Built |
| Driver pages | Built: a link to the driver app, and earnings |
| Women-only sharing | Built, but hidden until the API switches it on |
| Google map | Built, but never tried with a real key ([R-20](11-risks-and-technical-debt.md)) |
| bKash | Built, but never tried with the real bKash ([R-31](11-risks-and-technical-debt.md)) |
| Push notifications, Bangla | Not built ([R-22, R-25](11-risks-and-technical-debt.md)) |
| Hosting | Online: the web app, the driver app, the support app, the API and the database ([§7](07-deployment-view.md#hosting)). A merge into `main` puts a new version of the web app online. |
| Container image | Built, started and published by the workflow ([§7](07-deployment-view.md#the-image-of-the-web-app)) |

## Quality goals

The top four goals, in priority order. The full tree is in [section 10](10-quality-requirements.md).

| Priority | Quality goal | Motivation |
|----------|--------------|------------|
| 1 | Security (NFR-01, NFR-02, NFR-10 in the [RTM](../05-rtm/README.md#non-functional-requirements)) | The tokens must never reach page scripts. The code comments and the README say so. |
| 2 | Maintainability (NFR-06) | One source of truth: the backend decides every rule and the frontend only shows it ([ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md)). |
| 3 | Performance efficiency (NFR-04, NFR-05, NFR-09, NFR-23) | An officer sees the first data of a page as soon as possible, also on a slow line. Google requests are billed, so a route is asked for only when a point changes. The live connection replaces most of the repeated questions to the API. |
| 4 | Reliability (NFR-04, NFR-11, NFR-12, NFR-14) | A rider uses the app on a phone, on the street, with a connection that comes and goes (inferred). A retry must not book twice, a lost event must not leave a wrong price, and a short break must not log the rider out. |

## Stakeholders

| Role | Expectation |
|------|-------------|
| Rider | Book, share and pay for fair rides. Use SOS when in danger. |
| Driver | See earnings and settle dues. Everything else is in the driver app. |
| Support Officer | See an SOS at once. Handle cases, strikes, appeals, payments and flood reports. |
| Admin | Manage users, driver checks and fare rules. |
| Visitor | Read what the platform offers, then log in or sign up. |
| Safety team | Receives SOS alerts by email. The API sends them. |
| Maintainers of this repository | Keep the app and these docs correct. |
| Maintainers of the Bhorsha API (Bhorsha_Backend) | Own the API contract that this app calls. |

**Evidence:** `README.md`, `src/app/page.tsx`, `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/proxy.ts`, `src/lib/api/`, `src/features/`, `src/app/ops/`, `public/sw.js`
