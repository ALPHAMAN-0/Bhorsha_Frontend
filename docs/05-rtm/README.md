# Requirements traceability matrix

The requirements below come from the README (the feature list, the status table and the setup steps), from the code comments and placeholder notes (for example the to-do notes in the payments files), from the landing page promises, and from behaviour that the code shows clearly. Rows taken from the code are marked `Inferred from code`. The matrix was traced against commit `c643a60` on 2026-12-06. That commit adds only docs, so the code is the same as on 2026-12-05, when the first matrix was written. The repository has no issue tracker data. IDs FR-01 to FR-19 and NFR-01 to NFR-08 keep their meaning from the 2026-12-05 matrix. FR-20 to FR-25 and NFR-09 were added on 2026-12-06.

**Status legend:** `Implemented` (code exists and does what the requirement says) · `Partial` (some of it exists) · `Not implemented` (stated but missing in code) · `Unverified` (code exists, but reading it cannot tell whether it works) · `Removed` (dropped, kept for history).

Status describes the code. The Verification column says whether an automated test exists. The repository has no test files, so every row says `None (no automated test)`.

## Functional requirements

| ID | Requirement | Source | Design | Implementation | Verification | Status |
|----|-------------|--------|--------|----------------|--------------|--------|
| FR-01 | A public landing page shows the platform's promises, with links to log in and sign up | README.md | [§5](../02-arc42/05-building-block-view.md), [C4 L2](../03-c4-model/02-container.md) | `src/app/page.tsx` | None (no automated test) | Implemented |
| FR-02 | A user logs in with phone and password. The session is kept in httpOnly cookies for the length of the token. | README.md | [§6.1](../02-arc42/06-runtime-view.md#61-log-in), [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | `src/app/api/session/route.ts`, `src/lib/auth/session.ts`, `src/features/identity/hooks.ts` | None (no automated test) | Partial |
| FR-03 | A user logs out, and the session cookies are deleted | README.md | [§6.1](../02-arc42/06-runtime-view.md#61-log-in), [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | `src/app/api/session/route.ts`, `src/features/identity/hooks.ts`, `src/components/layout/user-menu.tsx` | None (no automated test) | Implemented |
| FR-04 | Each signed-in role goes to its own area, and cannot open the other areas | README.md | [§8](../02-arc42/08-crosscutting-concepts.md#authorization-in-the-ui), [ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md) | `src/proxy.ts`, `src/lib/auth/roles.ts` | None (no automated test) | Partial |
| FR-05 | Each API call goes through the `/api/v1` gateway, which adds the token from the cookie. The gateway blocks the login path. | README.md | [§6.2](../02-arc42/06-runtime-view.md#62-call-the-api-through-the-gateway), [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | `src/app/api/v1/[...path]/route.ts` | None (no automated test) | Implemented |
| FR-06 | The client unwraps success envelopes, turns failures into an `ApiError`, and sends a 401 to the login page | README.md | [§8](../02-arc42/08-crosscutting-concepts.md#error-handling) | `src/lib/api/client.ts`, `src/lib/api/errors.ts` | None (no automated test) | Implemented |
| FR-07 | Identity features: login, logout, register, users, staff accounts and driver verification, as API calls and hooks | README.md | [§5](../02-arc42/05-building-block-view.md), [ADR-0005](../04-adr/0005-tanstack-query-for-server-state.md) | `src/features/identity/api.ts`, `src/features/identity/hooks.ts` | None (no automated test) | Partial |
| FR-08 | A visitor registers as a rider or a driver on a register page | README.md | [§5](../02-arc42/05-building-block-view.md) | `src/features/identity/api.ts` (the register call only; no page) | None (no automated test) | Not implemented |
| FR-09 | An SOS alert sends the device location, about a ride or without one | README.md | [§6](../02-arc42/06-runtime-view.md), [§10](../02-arc42/10-quality-requirements.md#quality-scenarios) | `src/features/safety/components/sos-button.tsx`, `src/features/safety/api.ts`, `src/lib/geo.ts` | None (no automated test) | Partial |
| FR-10 | A rider or driver picks a pickup and a drop-off with a Google place search limited to Bangladesh | README.md | [§5](../02-arc42/05-building-block-view.md), [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | `src/features/geo/components/place-search.tsx`, `src/features/geo/components/maps-provider.tsx` | None (no automated test) | Partial |
| FR-11 | The map shows the driving route, road distance and driving time between pickup and drop-off | README.md | [§6.4](../02-arc42/06-runtime-view.md#64-plan-a-trip-on-the-map-check-page), [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | `src/features/geo/components/route-line.tsx`, `src/features/geo/components/ride-map.tsx`, `src/features/geo/components/trip-planner.tsx` | None (no automated test) | Partial |
| FR-12 | A rider or driver picks a known Dhaka place, or uses the device location, without Google | README.md | [§5](../02-arc42/05-building-block-view.md), [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | `src/lib/geo.ts` | None (no automated test) | Partial |
| FR-13 | Money is shown in Tk, and times in the Asia/Dhaka time zone | README.md | [§8](../02-arc42/08-crosscutting-concepts.md#internationalisation-and-formatting) | `src/lib/format.ts` | None (no automated test) | Partial |
| FR-14 | A rider sees their payments and refunds | README.md | [§5](../02-arc42/05-building-block-view.md) | `src/app/rider/payments/page.tsx` (placeholder) | None (no automated test) | Not implemented |
| FR-15 | A driver sees earnings and dues, and can settle dues | README.md | [§5](../02-arc42/05-building-block-view.md) | `src/app/driver/earnings/page.tsx` (placeholder) | None (no automated test) | Not implemented |
| FR-16 | Support Officers and Admins see all payments, one payment, and can refund | README.md | [§5](../02-arc42/05-building-block-view.md) | `src/app/ops/payments/page.tsx`, `src/app/ops/payments/[id]/page.tsx` (placeholders) | None (no automated test) | Not implemented |
| FR-17 | A rider pays for a booked ride with bKash, and the return page shows the result | README.md | [§5](../02-arc42/05-building-block-view.md) | `src/app/payments/return/page.tsx`, `src/features/ledger/components/pay-button.tsx` (placeholders) | None (no automated test) | Not implemented |
| FR-18 | Each role sees only its own menu. Admin-only ops items are hidden from Support Officers. | README.md | [§5](../02-arc42/05-building-block-view.md), [§8](../02-arc42/08-crosscutting-concepts.md#authorization-in-the-ui) | `src/components/layout/nav-config.ts`, `src/components/layout/area-nav.tsx` | None (no automated test) | Partial |
| FR-19 | The rider, driver, ops and account pages listed in the menus | README.md | [§5](../02-arc42/05-building-block-view.md) | None yet. The menu links are in `src/components/layout/nav-config.ts`. | None (no automated test) | Not implemented |
| FR-20 | A rider gives a 4-digit pickup PIN to the driver, and the driver starts the trip only with it | Landing page promise, `src/app/page.tsx` | [§12](../02-arc42/12-glossary.md) | None yet. The landing page shows a sample PIN as text. | None (no automated test) | Not implemented |
| FR-21 | Strikes expire after 90 days, and each strike can be appealed | Landing page promise, `src/app/page.tsx` | [§5](../02-arc42/05-building-block-view.md), [§12](../02-arc42/12-glossary.md) | `src/components/layout/nav-config.ts` (menu links only) | None (no automated test) | Not implemented |
| FR-22 | A user reports a problem as a case from the account area | Inferred from code | [§5](../02-arc42/05-building-block-view.md) | `src/components/layout/nav-config.ts` (menu link only) | None (no automated test) | Not implemented |
| FR-23 | A driver adds and edits vehicles | Inferred from code | [§5](../02-arc42/05-building-block-view.md) | `src/features/fleet/types.ts` (types only) | None (no automated test) | Not implemented |
| FR-24 | A phone number must be a Bangladesh mobile number before a form sends it | Inferred from code | [§8](../02-arc42/08-crosscutting-concepts.md#validation) | `src/features/identity/types.ts` (`PHONE_PATTERN`) | None (no automated test) | Partial |
| FR-25 | A rider joins a shared seat in a car going the same way, at a lower fare, or lets others join their car | Landing page promise, `src/app/page.tsx` | [§5](../02-arc42/05-building-block-view.md), [§12](../02-arc42/12-glossary.md) | `src/components/layout/nav-config.ts` (menu link only) | None (no automated test) | Not implemented |

## Non-functional requirements

| ID | Requirement | Source | Design | Implementation | Verification | Status |
|----|-------------|--------|--------|----------------|--------------|--------|
| NFR-01 | The session token is never readable by page scripts | README.md | [§8](../02-arc42/08-crosscutting-concepts.md#authentication-and-sessions), [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | `src/lib/auth/cookies.ts`, `src/lib/auth/session.ts` | None (no automated test) | Implemented |
| NFR-02 | The browser talks only to its own origin, so the API needs no CORS | README.md | [§3](../02-arc42/03-context-and-scope.md), [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | `src/lib/env.ts`, `src/app/api/v1/[...path]/route.ts` | None (no automated test) | Implemented |
| NFR-03 | The session lasts as long as the token. The cookies get the same lifetime. | Inferred from code | [§8](../02-arc42/08-crosscutting-concepts.md#authentication-and-sessions) | `src/lib/auth/session.ts`, `src/lib/auth/token.ts` | None (no automated test) | Implemented |
| NFR-04 | API data is reused for 15 seconds, and 4xx errors are not retried | Inferred from code | [§10](../02-arc42/10-quality-requirements.md#quality-scenarios), [ADR-0005](../04-adr/0005-tanstack-query-for-server-state.md) | `src/app/providers.tsx` | None (no automated test) | Implemented |
| NFR-05 | The Google Maps check page is not served in production, to protect the Maps quota | Inferred from code | [§10](../02-arc42/10-quality-requirements.md#quality-scenarios), [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | `src/app/map-check/page.tsx` | None (no automated test) | Implemented |
| NFR-06 | The code is linted and type checked with `pnpm lint` and `pnpm typecheck` | README.md | [§10](../02-arc42/10-quality-requirements.md#quality-scenarios) | `eslint.config.mjs`, `tsconfig.json`, `package.json` | None (no automated test) | Implemented |
| NFR-07 | Layouts adapt to phone and desktop screens | Inferred from code | [§10](../02-arc42/10-quality-requirements.md#quality-scenarios) | `src/components/layout/app-shell.tsx`, `src/components/ui/table.tsx` | None (no automated test) | Unverified |
| NFR-08 | The Google browser key must be restricted to the app's address and to the three Maps APIs | README.md | [§7](../02-arc42/07-deployment-view.md), [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | `.env.example`, `src/features/geo/components/maps-provider.tsx` | None (no automated test) | Unverified |
| NFR-09 | A route request is made to Google only when a coordinate changes, to limit billed requests | Inferred from code | [§10](../02-arc42/10-quality-requirements.md#quality-scenarios), [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | `src/features/geo/components/route-line.tsx` | None (no automated test) | Implemented |

## Coverage summary

- Requirements: 34 in total, 25 functional (FR) and 9 non-functional (NFR).
- With automated tests: 0 of 34. The repository has no test files.
- Status:
  - Implemented: 11 (FR-01, FR-03, FR-05, FR-06, NFR-01 to NFR-06, NFR-09)
  - Partial: 10 (FR-02, FR-04, FR-07, FR-09, FR-10, FR-11, FR-12, FR-13, FR-18, FR-24)
  - Not implemented: 11 (FR-08, FR-14 to FR-17, FR-19 to FR-23, FR-25)
  - Unverified: 2 (NFR-07, NFR-08)
  - Removed: 0

## Gaps

Requirements without automated tests:

- All 34 rows. No test file, test script or test configuration exists in the repository. Lint and type checks (NFR-06) are not tests.

Stated or planned in the code, but not implemented, or only partly there:

- The login page (FR-02). The session route and the hook exist, and the 401 redirect to `/login` ends in a 404 page.
- The register page (FR-08).
- The home pages for the rider, driver and ops areas, and the account pages (FR-04, FR-19). The guard sends each role to a page that does not exist.
- The rider, driver, ops and account pages listed in the README status table (FR-19), and the menu items for cases, strikes, appeals, rides, audit log and vehicles (FR-21, FR-22, FR-23, FR-25).
- The payment screens and the bKash return flow (FR-14 to FR-17). The ledger code is stubs, and `src/features/ledger/api.ts` lists the calls that are planned.
- The Idempotency-Key header is not forwarded by the gateway, so the payment calls cannot use it yet (FR-14 to FR-17). See [section 11](../02-arc42/11-risks-and-technical-debt.md), R-04.
- The SOS button is not placed on any page (FR-09).
- The place list and the Tk formatter (`formatTk`) are not used by any screen yet (FR-12, FR-13).
- The pickup PIN and the strike and appeal rules exist only as landing page text (FR-20, FR-21).
- The phone number pattern is defined, but no login or register form uses it yet (FR-24).
- The map pickers run only on the map check page (FR-10, FR-11). The README says the maps work is in progress.

Unverified, because reading the code cannot show it:

- NFR-07. Whether the layout works on a phone or a desktop needs a device.
- NFR-08. The key restrictions are set in Google Cloud, outside the repository.
