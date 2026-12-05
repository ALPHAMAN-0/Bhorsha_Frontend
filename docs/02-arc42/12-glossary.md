# 12. Glossary

This section defines the terms used in the code and in these docs, in alphabetical order.

| Term | Definition |
|------|------------|
| Admin | The ops role `ADMIN`. Has all Support Officer rights, and also manages users, driver checks and fare rules. |
| ADR | Architecture Decision Record. One file per significant decision in [docs/04-adr/](../04-adr/README.md). |
| ApiError | The error class in `src/lib/api/errors.ts`. Holds the status, the code, the message, the field details and the request ID of a refused call. |
| App Router | The Next.js routing model under `src/app/`. |
| Appeal | A request to review a strike. An ops page for appeals is in the menu, but it is not built yet. |
| arc42 | The architecture documentation template, used for this folder. Section 1 to section 12. |
| Bearer token | The access token sent in the `Authorization` header as `Bearer <token>`. The gateway adds it from the cookie. |
| BFF | Backend for frontend. The server-side gateway between the browser and the API. See [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md). |
| Bhorsha | The platform. The word means "trust" in Bangla (ভরসা). |
| bKash | A mobile payment provider. Its payment return page is a placeholder in this app. |
| Browser key | The Google Maps key that the browser uses. It is public, so it must be restricted in Google Cloud. |
| C4 model | The architecture diagram model (context, container, component, code, deployment). See [docs/03-c4-model/](../03-c4-model/README.md). |
| Cache Components | A Next.js 16 option (`cacheComponents`) that changes how route params and data are read. |
| Case | A problem report. The account menu offers "Report a problem". |
| Demo data | The sample accounts and rides in the database image, used for local development. |
| Driver | The role `DRIVER`. A user who drives a bike, car or CNG. A driver profile has a verification status: PENDING, VERIFIED or REJECTED. |
| Dues | An amount a driver owes. The planned earnings page shows a settle button while dues are above zero (inferred from the ledger to-dos). |
| Earnings | Money a driver has earned from rides (inferred from the earnings page comment). |
| Envelope | The JSON wrapper that the API uses: `{ success, data, meta }` on success, and `{ success, error, meta }` on failure. |
| Fare rule | The price rule for a vehicle type, kept by the backend. Admins manage it in the ops console (planned). |
| Gateway | The route handler under `/api/v1` that forwards calls to the API. See [section 5](05-building-block-view.md). |
| httpOnly cookie | A cookie that page scripts cannot read. The login token is stored in one. |
| Idempotency-Key | A header that lets the server ignore a repeated payment request. Planned for the payment calls. |
| JWT | JSON Web Token, the format of the access token from the API. |
| Legal ceiling | The highest fare allowed, set by the BRTA (named on the landing page). |
| MADR | Markdown Architectural Decision Records, the format of the ADRs in this folder. |
| Map ID | The Google map style ID for the pins. `DEMO_MAP_ID` works in development. |
| Mutation | A write call, such as a create or an update, in TanStack Query. |
| Ops console | The area for Support Officers and Admins, under `/ops`. |
| Page guard | `src/proxy.ts`. Next.js 16 runs it before the pages in its matcher. It replaces middleware here. |
| Pickup PIN | A 4-digit code that the rider gives the driver before the trip starts. The landing page promises it. The feature is not built. |
| Places API (New) | The Google place search used by the place picker. |
| Rider | The role `RIDER`. A user who books or shares a ride. |
| Route handler | A Next.js route file that answers HTTP methods. Used for the session route and the API gateway under `src/app/api/`. |
| Route offer | A menu item for driver route offers. Its behaviour is not built yet (inferred from the menu name). |
| Routes API | The Google service that returns the driving route, the distance and the time. |
| RTM | Requirements traceability matrix. See [section 5 of the RTM](../05-rtm/README.md). |
| Seat | A passenger place in a vehicle. The count depends on the type (`VEHICLE_SEATS` in `src/features/fleet/types.ts`). |
| Shared ride | A seat in a car that other riders can join, at a lower fare. |
| SOS | An emergency alert with the device location, emailed to the safety team by the backend. |
| Stale time | How long cached data is reused before a new request is made. Here 15 seconds for queries and 5 minutes for the session. |
| Strike | A penalty recorded against a user. The landing page says strikes expire after 90 days. |
| Support Officer | The ops role `SUPPORT`. Handles cases, strikes, appeals and payments. |
| Tk | Taka, the currency. Amounts are shown with the prefix `Tk`. |
| TanStack Query | The library that caches and refreshes API data in the browser. |

**Evidence:** `src/lib/api/errors.ts`, `src/lib/auth/roles.ts`, `src/features/fleet/types.ts`, `src/features/ledger/api.ts`, `src/components/layout/nav-config.ts`, `src/app/page.tsx`, `src/lib/format.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/token.ts`, `README.md`
