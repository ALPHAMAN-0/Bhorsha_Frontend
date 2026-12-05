# 1. Introduction and goals

## Purpose
Bhorsha (ভরসা, "trust") is a ride-hailing and seat-sharing platform for Dhaka. It offers bike, car and CNG rides, and shared seats. The fare is locked at booking and capped at the legal ceiling, as the landing page states.

This repository is the web app. It serves four roles from one Next.js app:

- **Riders** book and share rides, and pay for them.
- **Drivers** manage rides, offers, vehicles and earnings.
- **Support Officers** and **Admins** use the ops console for cases, strikes, appeals, rides and payments. Admins also manage users, driver checks and fare rules.
- **Visitors** see the landing page and log in or sign up.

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

## Key features
- Landing page with the platform's promises (`src/app/page.tsx`).
- Login session in httpOnly cookies (`src/app/api/session/route.ts`).
- Gateway from the browser to the API, with the token added on the server (`src/app/api/v1/[...path]/route.ts`).
- Role-based page guard (`src/proxy.ts`, `src/lib/auth/roles.ts`).
- Typed API client that turns error envelopes into `ApiError` (`src/lib/api/client.ts`).
- SOS alert with the device location (`src/features/safety/components/sos-button.tsx`).
- Google Maps pickers and road route (`src/features/geo/`).
- UI kit in `src/components/ui/`.

## Quality goals
Top four goals, in order of priority. The full tree is in [section 10](10-quality-requirements.md).

| Priority | Goal | Why |
|----------|------|-----|
| 1 | Security of the session | The token must never reach page scripts. |
| 2 | One source of truth | The backend decides every rule. The frontend only shows it. |
| 3 | Maintainability | One folder per backend module, so the code follows the API. |
| 4 | Cost control for maps | Google requests are billed. The map check page is hidden in production, and routes are requested only when a point changes. |

## Stakeholders

| Stakeholder | Interest |
|-------------|----------|
| Riders | Book, share and pay for fair rides. Use SOS when in danger. |
| Drivers | Accept offers, see earnings and dues, and get verified. |
| Support Officers | Handle cases, strikes, appeals and payments. |
| Admins | Manage users, driver checks and fare rules. |
| Safety team | Receives SOS alerts by email, sent by the backend (per the README). |
| Repository maintainers | Keep the app and these docs correct. |
| Bhorsha_Backend team | Owns the API contract that this app calls. |
