# 12. Glossary

This section defines the terms used in the code and in these docs, in alphabetical order.

| Term | Definition |
|------|------------|
| Access token | The short proof of a login, 15 minutes long. It is a JWT in the cookie `bhorsha_token`. |
| Admin | The ops role `ADMIN`. Has all Support Officer rights, and also manages users, drivers and fare rules. |
| ADR | Architecture Decision Record. One file per significant decision in [docs/04-adr/](../04-adr/README.md). |
| ApiError | The error class in `src/lib/api/errors.ts`. Holds the status, the code, the message, the field details and the request ID of a refused call. |
| App Router | The Next.js routing model under `src/app/`. |
| Appeal | A user's request to review a strike. Officers decide it on `/ops/appeals`. |
| arc42 | The architecture documentation template used for this folder, with 12 sections. |
| Audit log | The API's list of changes: who changed what, and when. Officers read it on `/ops/audit-logs`. |
| Bearer token | The access token sent in the `Authorization` header as `Bearer <token>`. The gateway adds it from the cookie. |
| BFF | Backend for frontend. The gateway on the Next.js server, between the browser and the API. See [ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md). |
| Bhorsha Ride | The name of the app and the platform, in Bangla ভরসা রাইড. The word ভরসা means "trust". Repositories, folders and the database are called Bhorsha. |
| bKash | A mobile payment service. A rider can pay a fare with it, and a driver can settle dues. |
| Browser key | The Google Maps key that the browser uses. It is public, so it must be restricted in Google Cloud. |
| C4 model | The architecture diagram model (context, container, component, code, deployment). See [docs/03-c4-model/](../03-c4-model/README.md). |
| Cache Components | A Next.js 16 option (`cacheComponents`) that changes how route params and data are read. With it, one page can have static parts and parts that the server sends later. |
| Capacitor | A tool that packs web pages as an app for phones. The driver app uses it for Android. |
| Case | A problem report of a user. Officers work on it in the ops console, and can issue a strike when it is upheld. |
| Closed account | An account that an Admin has switched off. The API says inactive. Its user is logged out everywhere, and nothing is deleted. |
| Container image | A program with everything that it needs to run, for Docker. The web app has one ([ADR-0017](../04-adr/0017-ship-the-web-app-as-a-container-image-too.md)). |
| Co-rider | Another rider in the same shared ride. |
| Deep water | A flooded place. Riders and drivers report it, and the API can close it for some vehicle types. |
| Demo data | The sample accounts and rides in the database image, used for local development. |
| Dispatch | The search for a driver: the API offers a ride to drivers in rounds until one accepts. Officers see it on `/ops/dispatch`. |
| Driver | The role `DRIVER`. A user who drives a bike, car or CNG. A driver has a verification status: PENDING, VERIFIED or REJECTED. |
| Dues | Money that a driver owes the platform. The earnings page shows it with a button to settle it. |
| Earnings | Money that a driver has earned from rides. |
| Envelope | The JSON wrapper that the API uses: `{ success, data, meta }` on success, and `{ success, error, meta }` on failure. |
| Fare rule | The price rule for a vehicle type, kept by the API. An Admin changes it on `/ops/fare-rules`. Old versions stay, and a ride keeps the version it was booked with. |
| Gateway | The route handler under `/api/v1` that forwards calls to the API. See [section 5](05-building-block-view.md). |
| Handover | When a driver's vehicle breaks down, the API asks another driver to take the rider on for the same fare. |
| httpOnly cookie | A cookie that page scripts cannot read. The tokens of the login are stored in such cookies. |
| Idempotency-Key | A header with a number for one action. The API runs an action once and answers a repeat with the first answer. |
| Join request | A rider's request for a seat with a driver, or a driver's invitation to a rider. |
| JWT | JSON Web Token, the format of the access token from the API. |
| Leaflet | The open-source map library. It draws the rider's map when no Google key is set, and every map of the ops console. |
| Legal ceiling | The highest fare allowed, set by the BRTA (the road transport authority). The API never charges more. |
| MADR | Markdown Architectural Decision Records, the format of the ADRs in this folder. |
| Map ID | The Google map style ID for the pins. `DEMO_MAP_ID` works in development. |
| Mutation | A write call, such as a create or an update, in TanStack Query. |
| Namespace | One of the separate channels of the API's Socket.IO server. This app uses `/rider` and `/ops`. |
| Nightly check | Each night the API compares the payments of the day before with bKash and with its own ledger. |
| Nominatim, Photon | Free public servers. Photon finds places by name. Nominatim names a point on the map. |
| OIDC | OpenID Connect. Here it is the way in which GitHub proves to Vercel which repository and which branch a job runs for, so no key has to be stored ([section 7](07-deployment-view.md#from-main-to-the-live-site)). |
| Ops console | The area for Support Officers and Admins, under `/ops`. |
| OSRM | A free public server that finds the road between two points. |
| Page guard | `src/proxy.ts`. Next.js 16 runs it before the pages in its matcher. It replaces middleware here. |
| Paused account | An account that cannot start anything new until a certain time, because of three strikes or by an Admin. The API says suspended. |
| Pickup PIN | A 4-digit code that the rider sees and tells the driver. The driver types it into the driver app to start the trip. |
| Places API (New) | The Google place search used by the place picker. |
| Planned trip | The two places that a rider has chosen, and the distance. The tab keeps them from page to page until a driver has the ride ([ADR-0018](../04-adr/0018-a-page-for-each-step-of-a-ride.md)). |
| PWA | Progressive web app: a website that can be installed on a phone. |
| Refresh token | The long proof of a login. It works once and gives a new pair of tokens. It is in the cookie `bhorsha_refresh`. |
| Ride credit | Change that a driver could not give a rider. It pays part of the next cash fare. |
| Rider | The role `RIDER`. A user who books or shares a ride. |
| Route handler | A Next.js route file that answers HTTP methods. Used for the login, the ticket and the gateway under `src/app/api/`. |
| Route offer | A driver's offer of free seats on a way they drive anyway. Drivers make it in the driver app. Riders see it on `/rider/share`. |
| Routes API | The Google service that returns the driving route, the distance and the time. |
| RTM | Requirements traceability matrix. See the [RTM](../05-rtm/README.md). |
| Same-origin check | The rule that a write must come from a page of this app. See [section 8](08-crosscutting-concepts.md#calls-from-other-sites). |
| Seat | A passenger place in a vehicle. The count depends on the type (`VEHICLE_SEATS` in `src/features/fleet/types.ts`). |
| Service worker | A small script that the browser keeps for the installed app. Here it only shows the offline page. |
| Share question | A driver's question to a solo rider whether to share the ride for a lower fare. |
| Shared ride | A seat in a car that other riders can join, at a lower fare. |
| Skeleton | The grey shape of a page or a list while its data is on the way. It is as high as what comes, so nothing jumps. |
| Socket.IO | The library for the live connection between the browser and the API. |
| SOS | An alarm with the position of the device. The API emails the safety team, and officers see it in the ops console. |
| Stale time | How long cached data is reused before a new request is made. Here 15 seconds for queries and 5 minutes for the session. |
| Static frame | The part of a page that is the same for everyone: menu, heading and skeletons. It is made in the build and sent at once. |
| Streaming | The server sends a page in parts, each one when it is ready. Here the static frame comes first, and the data follows ([ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md)). |
| Strike | A penalty for a user. It counts for up to 90 days. Three that count suspend the user for 7 days. |
| Support Officer | The ops role `SUPPORT`. Handles SOS alerts, cases, strikes, appeals, payments and zones. |
| Surge | A higher price while many riders ask for a ride. The app shows it before the booking. |
| TanStack Query | The library that caches and refreshes API data in the browser. |
| Ticket | A one-time code that opens a live connection. It works once and for 60 seconds. |
| Tk | Taka, the currency. Amounts are shown with the prefix `Tk`. |
| Web Lock | A browser function that lets only one tab do something at a time. The renewal of the login uses it. |
| Zod Mini | The small version of Zod, a library that checks data against a schema. The forms use it ([ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md)). |
| Zone | An area that some vehicle types may not enter, because of a ban or deep water. |

**Evidence:** `src/lib/`, `src/features/`, `src/components/layout/nav-config.ts`, `src/app/`, `README.md`
