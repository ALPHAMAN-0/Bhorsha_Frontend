# 12. Glossary

## Domain terms

| Term | Meaning in this project |
|------|-------------------------|
| Bhorsha (ভরসা) | The platform. The word means "trust" in Bangla. |
| Rider | A user who books or shares a ride. Role `RIDER`. |
| Driver | A user who drives a bike, car or CNG. Role `DRIVER`. A driver profile has a verification status: PENDING, VERIFIED or REJECTED. |
| Support Officer | Ops staff who handle cases, strikes, appeals and payments. Role `SUPPORT`. |
| Admin | Ops staff with all Support Officer rights, plus users, driver checks and fare rules. Role `ADMIN`. |
| Ops console | The area for Support Officers and Admins, under the ops path. |
| Shared ride | A seat in a car that other riders can join, at a lower fare. |
| Fare rule | The price rule for a vehicle type, kept by the backend. |
| Legal ceiling | The highest fare allowed, set by the BRTA (named on the landing page). |
| Pickup PIN | A 4-digit code that the rider gives the driver before the trip starts (landing page). |
| Seat | A passenger place in a vehicle. Its count depends on the type (`VEHICLE_SEATS` in `src/features/fleet/types.ts`). |
| Tk | Taka, the currency. Amounts are shown with the prefix Tk. |
| bKash | A mobile payment provider. The payment return page is its return target. |
| Dues | Amount a driver owes. The planned earnings page shows a settle button while dues are above zero (inferred from the ledger TODOs). |
| Earnings | Money a driver has earned from rides (inferred from the earnings page comment). |
| Strike | A penalty recorded against a user. The landing page says strikes expire after 90 days. |
| Case | A problem report. The account menu offers "Report a problem". |
| Appeal | A request to review a strike. |
| SOS | An emergency alert with the device location, sent to the safety inbox. |
| Route offer | A menu item for driver route offers. Its behaviour is not built yet (inferred from the menu name). |
| Demo data | The sample accounts and rides in the database image. |

## Technical terms

| Term | Meaning in this project |
|------|-------------------------|
| App Router | The Next.js routing model under `src/app/`. |
| Route handler | A route file that answers HTTP methods. Used for the session route and the API gateway under `src/app/api/`. |
| Page guard | `src/proxy.ts`. Next.js 16 runs it before pages. It replaces middleware here. |
| Cache Components | A Next.js 16 option (`cacheComponents`) that changes how params and data are read. |
| BFF (backend for frontend) | The server-side gateway that sits between the browser and the API. See [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md). |
| Gateway | The route handler under /api/v1 that forwards calls to the API. |
| httpOnly cookie | A cookie that page scripts cannot read. |
| JWT | JSON Web Token, the format of the access token from the API. |
| Envelope | The JSON wrapper `{ success, data, meta }` used by the API. |
| ApiError | The error class in `src/lib/api/errors.ts`. |
| TanStack Query | The library that caches and refreshes API data in the browser. |
| Stale time | How long cached data is reused before a new request is made. Here 15 seconds. |
| Mutation | A write call, such as a create or update, in TanStack Query. |
| Idempotency-Key | A header that lets the server ignore a repeated payment request. Planned for payments. |
| Places API (New) | The Google place search used by the place picker. |
| Routes API | The Google service that returns the driving route and distance. |
| Map ID | The Google map style ID used for the pins. `DEMO_MAP_ID` works in development. |
| ADR | Architecture Decision Record. See [docs/adr/](../adr/README.md). |
| RTM | Requirements traceability matrix. See [the matrix](../requirements/traceability-matrix.md). |
| arc42 | The architecture documentation template used in this folder. |
