# C4 Level 1: System context, Bhorsha Frontend

This diagram shows the Bhorsha Frontend as one box, the five kinds of people who use it, and the outside systems it depends on. Anyone can read it.

```mermaid
flowchart TB
    visitor(["<b>Visitor</b><br/>[Person]<br/>Reads the landing page, signs up and logs in"])
    rider(["<b>Rider</b><br/>[Person]<br/>Books and shares rides, pays for them, sends an SOS"])
    driver(["<b>Driver</b><br/>[Person]<br/>Sees earnings and settles dues"])
    support(["<b>Support Officer</b><br/>[Person]<br/>Works on SOS alerts, cases, strikes, appeals and payments"])
    admin(["<b>Admin</b><br/>[Person]<br/>Does the Support Officer work and manages users, drivers and fare rules"])
    frontend["<b>Bhorsha Frontend</b><br/>[Software System]<br/>Web app that shows the pages, keeps the login in cookies and forwards API calls"]
    api["<b>Bhorsha API</b><br/>[External System: NestJS, REST and Socket.IO]<br/>Holds the business rules and the data"]
    google["<b>Google Maps Platform</b><br/>[External System]<br/>Map, place search and routes, when a key is set"]
    public["<b>Public map services</b><br/>[External System]<br/>Map tiles, places and roads, without a key"]
    bkash["<b>bKash</b><br/>[External System]<br/>Payment page"]
    driverapp["<b>Driver App</b><br/>[External System]<br/>Rides, offers and vehicles of a driver"]

    visitor -->|"Opens pages using<br/>[HTTPS]"| frontend
    rider -->|"Uses the rider pages using<br/>[HTTPS]"| frontend
    driver -->|"Uses the driver pages using<br/>[HTTPS]"| frontend
    support -->|"Uses the ops console using<br/>[HTTPS]"| frontend
    admin -->|"Uses the ops console using<br/>[HTTPS]"| frontend
    frontend -->|"Forwards calls and gets live changes using<br/>[REST/JSON and Socket.IO]"| api
    frontend -->|"Loads the map, places and routes in the browser using<br/>[JavaScript API over HTTPS]"| google
    frontend -->|"Loads tiles, places and roads in the browser using<br/>[HTTPS]"| public
    frontend -->|"Sends the payer to the payment page using<br/>[HTTPS]"| bkash
    frontend -->|"Links to it using<br/>[HTTPS]"| driverapp

    classDef c4person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef c4system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef c4external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class visitor,rider,driver,support,admin c4person
    class frontend c4system
    class api,google,public,bkash,driverapp c4external
```

## Elements

| Element | Type | Technology | Responsibility |
|---------|------|------------|----------------|
| Visitor | Person | Browser | Reads the landing page, then logs in or signs up. |
| Rider | Person | Browser | Books and shares rides, follows them live, pays, rates, and sends an SOS. |
| Driver | Person | Browser | Sees earnings and settles dues. Drives with the Driver App. |
| Support Officer | Person | Browser | Uses the ops console for SOS alerts, the live map, cases, strikes, appeals, rides, payments and zones. |
| Admin | Person | Browser | Uses the ops console, with the pages for users, drivers and fare rules. |
| Bhorsha Frontend | Software system | Next.js 16 and React 19 | This repository. Serves the pages, keeps the login in cookies and forwards API calls. |
| Bhorsha API | External system | NestJS, REST under `/api/v1`, Socket.IO | Owns the business rules, the data and the role checks. Its docs are in [Bhorsha_Backend](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/README.md). |
| Google Maps Platform | External system | Maps JavaScript API, Places API (New), Routes API | Map, place search and driving routes, with a public browser key. Used only when a key is set. |
| Public map services | External system | OpenStreetMap, Esri, Photon, Nominatim, OSRM | Map tiles, place search, place names and roads. Free servers that other people run. |
| bKash | External system | Web page | Takes the payment. The Bhorsha API talks to bKash about the money. |
| Driver App | External system | Next.js web app, static files | Rides, offers and vehicles of a driver. It is in `driver-app/` of this repository, calls the Bhorsha API by itself and is deployed alone. The same files can be packed as an Android app with Capacitor (`driver-app/android/`). Bhorsha_Backend has an older copy ([R-37](../02-arc42/11-risks-and-technical-debt.md)). |

## Relationships

| From | To | Description | Protocol / technology |
|------|----|-------------|-----------------------|
| Visitor, Rider, Driver, Support Officer, Admin | Bhorsha Frontend | Open pages and use the app | HTTPS |
| Bhorsha Frontend | Bhorsha API | Logs in, forwards every call with the token from the cookie, and gets live changes | REST/JSON, address in `BACKEND_URL`; Socket.IO, address in `NEXT_PUBLIC_API_ORIGIN` |
| Bhorsha Frontend | Google Maps Platform | The browser loads the map, place search and routes | JavaScript API over HTTPS, key from `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` |
| Bhorsha Frontend | Public map services | The browser loads tiles, searches places and asks for roads. With a Google key it still asks Nominatim for the name of the pickup, and the maps of the ops console always use OpenStreetMap. | HTTPS |
| Bhorsha Frontend | bKash | The browser opens the payment page. bKash sends the payer back to `/payments/return`. | HTTPS |
| Bhorsha Frontend | Driver App | A button on `/driver` | HTTPS, address in `NEXT_PUBLIC_DRIVER_APP_URL` |

`support-app/` in this repository is a second app with the pages of a Support Officer. This web app has these pages too and does not talk to it, so it is not drawn.

**Evidence:** `src/app/`, `driver-app/`, `support-app/`, `src/lib/env.ts`, `src/features/realtime/config.ts`, `src/features/geo/config.ts`, `src/features/trips/geocoding.ts`, `src/features/trips/components/dhaka-map.tsx`, `src/features/zones/components/zone-map.tsx`, `src/features/ledger/`, `src/components/layout/nav-config.ts`, `README.md`
