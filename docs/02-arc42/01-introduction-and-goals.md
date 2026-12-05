# 1. Introduction and goals

This section says what the app is for, how far it has been built, and which qualities matter most.

## Requirements overview

Bhorsha (ভরসা, "trust") is a ride-hailing and seat-sharing platform for Dhaka. It offers bike, car and CNG rides, and shared seats. The fare is locked at booking and capped at the legal ceiling, as the landing page states. This repository is the web app. It serves four kinds of user from one Next.js app:

- **Riders** book and share rides, and pay for them.
- **Drivers** manage rides, offers, vehicles and earnings.
- **Support Officers** and **Admins** use the ops console for cases, strikes, appeals, rides and payments. Admins also manage users, driver checks and fare rules.
- **Visitors** see the landing page and log in or sign up.

Key features that the code has today:

- Landing page with the platform's promises (`src/app/page.tsx`).
- Login session in httpOnly cookies (`src/app/api/session/route.ts`).
- Gateway from the browser to the API, with the token added on the server (`src/app/api/v1/[...path]/route.ts`).
- Role-based page guard (`src/proxy.ts`, `src/lib/auth/roles.ts`).
- Typed API client that turns error envelopes into `ApiError` (`src/lib/api/client.ts`).
- SOS alert with the device location, written but not yet placed on a page (`src/features/safety/components/sos-button.tsx`).
- Google Maps pickers and a road route, on the map check page (`src/features/geo/`).
- UI kit (`src/components/ui/`).

The full list of requirements, with their status and tests, is in the [requirements traceability matrix](../05-rtm/README.md).

## Status

The README marks the project as early.

| Area | State |
|------|-------|
| Landing page, login session, API gateway, UI kit | Done |
| Identity API and hooks, SOS component | Written. The SOS component is not placed on any page yet. |
| Login and register pages | Not built |
| Rider, driver, ops and account pages | Not built. The menus link to them. |
| Payment pages | Placeholders. Each page says "Not built yet." |
| Google Maps trip planner | In progress. Only the map check development page uses it. |

## Quality goals

The top four goals, in priority order. The full tree is in [section 10](10-quality-requirements.md).

| Priority | Quality goal | Motivation |
|----------|--------------|------------|
| 1 | Security (NFR-01, NFR-02 in the [RTM](../05-rtm/README.md#non-functional-requirements)) | The token must never reach page scripts. The code comments and the README say so. |
| 2 | Maintainability (NFR-06) | One source of truth: the backend decides every rule and the frontend only shows it ([ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md)). |
| 3 | Performance efficiency, resource use (NFR-04, NFR-05) | Google requests are billed (inferred from the billing notes in `src/features/geo/components/route-line.tsx`). The map check page is hidden in production, and routes are requested only when a point changes. |
| 4 | Reliability (NFR-04) | Network and 5xx errors are retried twice, 4xx errors are not retried, and errors show the API's message and request ID. |

## Stakeholders

| Role | Expectation |
|------|-------------|
| Rider | Book, share and pay for fair rides. Use SOS when in danger. |
| Driver | Accept offers, see earnings and dues, and get verified. |
| Support Officer | Handle cases, strikes, appeals and payments. |
| Admin | Manage users, driver checks and fare rules. |
| Visitor | Read what the platform offers, then log in or sign up. |
| Safety team | Receives SOS alerts by email. The backend sends them, as the README says. |
| Maintainers of this repository | Keep the app and these docs correct. |
| Maintainers of the Bhorsha API (Bhorsha_Backend) | Own the API contract that this app calls. |

**Evidence:** `README.md`, `src/app/page.tsx`, `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/proxy.ts`, `src/lib/api/client.ts`, `src/features/safety/components/sos-button.tsx`, `src/features/geo/components/`, `src/components/ui/`
