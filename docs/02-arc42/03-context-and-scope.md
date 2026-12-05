# 3. Context and scope

This section shows who uses the app, which systems it talks to, and where its scope ends.

## Business context

| Actor or system | What it sends to the app | What it gets back |
|-----------------|--------------------------|-------------------|
| Visitor | Page requests for the landing page, and login details | The landing page. The login and register pages are not built yet. |
| Rider | Page requests, ride requests and payment choices (the rider pages are not built yet; the payments page is a placeholder) | Rider pages. The SOS alert sends a location to the safety team. |
| Driver | Page requests, vehicle and offer changes (not built yet), and a request for earnings (placeholder) | The driver pages and the earnings view, once built |
| Support Officer | Requests in the ops console (cases, strikes, appeals, rides, payments) | The ops console pages, once built |
| Admin | The same requests as a Support Officer, plus user, driver-check and fare-rule changes | The same pages, plus the Admin-only pages |
| Safety team | Receives the SOS email. The backend sends it, not this app. | Not applicable: the app never talks to the safety team directly. |
| bKash | The payment provider, planned. It sends the payer back to the payments return page. | Not applicable for now: no code calls bKash yet. The return page is a placeholder. |

## Technical context

| Interface | Protocol / format | Channel |
|-----------|-------------------|---------|
| Browser to Next.js Server | HTTPS in production, HTTP locally. Page requests, the login post and the `/api/v1` calls on the same origin. | Same origin, so no CORS |
| Next.js Server to Bhorsha API | REST over HTTP with JSON. Login with phone and password, then API calls with a Bearer token. The JSON envelope is `{ success, data, meta }`. | Address in the `BACKEND_URL` variable, under `/api/v1` |
| Browser to Google Maps Platform | JavaScript API over HTTPS, with the public browser key | Google's script loaded in the browser, with the key from `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` |
| Backend_DB_Bhorsha (PostgreSQL, through the Bhorsha API) | Not used directly. The app never connects to PostgreSQL. The backend does. | Not applicable |

**Diagram:** [C4 Level 1: System Context](../03-c4-model/01-system-context.md) shows this section as a diagram. [C4 Level 2: Container](../03-c4-model/02-container.md) shows the two running parts.

## Scope

In scope: the web app, its route handlers, its page guard, its feature modules and its UI kit.

Out of scope: the API rules and data (Bhorsha_Backend), the database image (Backend_DB_Bhorsha), the Google Cloud settings for the key (restrictions are set in Google Cloud), and the native mobile apps (none exist in these repositories).

**Evidence:** `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/env.ts`, `src/features/geo/config.ts`, `src/features/safety/api.ts`, `src/features/ledger/api.ts`, `src/app/payments/return/page.tsx`, `README.md`
