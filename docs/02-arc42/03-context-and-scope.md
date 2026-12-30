# 3. Context and scope

This section shows who uses the app, which systems it talks to, and where its scope ends.

## Business context

| Actor or system | What it sends to the app | What it gets back |
|-----------------|--------------------------|-------------------|
| Visitor | Page requests, login details, sign-up details, the one-time code | The landing page, and a login |
| Rider | Trips, bookings, requests to join a driver, chat messages, ratings, payments, SOS alerts, problem reports, flood reports | Quotes, the ride as it happens, the pickup PIN, receipts, strikes and answers to reports |
| Driver | The wish to settle dues | Earnings, dues and a link to the driver app |
| Support Officer | Decisions on cases, strikes, appeals, refunds, zones and flood reports | SOS alerts, the live map, and lists of cases, rides, payments and changes |
| Admin | The same as a Support Officer, plus changes of users, driver checks and fare rules | The same pages, plus the pages for Admins |
| bKash | Sends the payer back to `/payments/return` with a payment number | Nothing. The app opens the address of the bKash page that the API gives. The API talks to bKash. |
| Safety team, emergency contact | Nothing | Nothing from this app. The API sends the SOS email. A rider can share the tracking link of the SOS by hand. |

## Technical context

| Interface | Protocol / format | Channel |
|-----------|-------------------|---------|
| Browser to Next.js Server | HTTPS in production, HTTP locally. Pages, the login routes, the ticket route and the `/api/v1` calls. | Same origin, so no CORS |
| Next.js Server to Bhorsha API | REST over HTTP with JSON and a Bearer token. The JSON envelope is `{ success, data, meta }`. For most ops pages and the profile, the server also reads the first data itself. With `WEB_GATEWAY_SECRET` it also sends the address of the visitor. | Address in the `BACKEND_URL` variable, under `/api/v1` |
| Browser to Bhorsha API | Socket.IO over WebSocket, or long polling when WebSocket fails. Namespaces `/rider` and `/ops`. Opened with a one-time ticket. | Address in `NEXT_PUBLIC_API_ORIGIN`. The only direct way for data from the browser to the API ([ADR-0010](../04-adr/0010-live-socket-with-one-time-tickets.md)). |
| Browser to Google Maps Platform, when a key is set | JavaScript API over HTTPS, with the public browser key | Google's script, with the key from `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` |
| Browser to OpenStreetMap and Esri | HTTPS, map tiles as pictures | Leaflet map of the rider without a Google key: the street map of OpenStreetMap or of Esri, or pictures from above from Esri. The maps of the ops console always use OpenStreetMap. |
| Browser to Photon and Nominatim | HTTPS with JSON: place search and the name of a point | `src/features/trips/geocoding.ts`. Nominatim is also asked for the name of the pickup when a Google key is set. |
| Browser to OSRM | HTTPS with JSON: the road between two points | `src/features/trips/components/dhaka-map.tsx` |
| Backend_DB_Bhorsha (PostgreSQL) | Not used directly. Only the API connects to it. | Not applicable |

The public map servers see the places that a rider looks up. See [R-18](11-risks-and-technical-debt.md).

**Diagram:** [C4 Level 1: System Context](../03-c4-model/01-system-context.md) shows this section as a diagram. [C4 Level 2: Container](../03-c4-model/02-container.md) shows the running parts.

## Scope

In scope: the web app, its route handlers, its page guard, its feature folders, its UI kit and its service worker.

Out of scope: the API with its rules and data ([Bhorsha_Backend](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/README.md)), the driver app and the support app (in the folders `driver-app/` and `support-app/`, each with its own README), the Android app that is packed from the driver app (`driver-app/android/`; the reason is product decision ADR-004 in the [README of Bhorsha_Backend](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/README.md)), the database image (Backend_DB_Bhorsha), and the Google Cloud settings for the key.

**Evidence:** `src/app/api/`, `src/lib/api/backend.ts`, `src/lib/env.ts`, `src/features/realtime/`, `src/features/geo/config.ts`, `src/features/trips/geocoding.ts`, `src/features/trips/components/dhaka-map.tsx`, `src/features/zones/components/zone-map.tsx`, `src/features/ledger/`, `src/app/payments/return/page.tsx`, `README.md`
