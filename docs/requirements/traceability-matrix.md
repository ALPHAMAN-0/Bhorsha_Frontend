# Requirements traceability matrix

**Reconstructed on:** 2026-12-05 from the repository's own files.

## Sources

Requirements come from three places:

- `README.md`: the features, the status table and the setup steps.
- Code comments and TODO notes in the source files, for example the placeholder pages and the ledger stubs.
- `Inferred from code`: behaviour that the code shows clearly, but that no document states as a requirement. These rows are marked as inferred in the Source column.

The repository has no issue tracker data in the files. The `doc/` folder holds a setup note for Google Maps. It adds no requirements.

## Status legend

| Status | Meaning |
|--------|---------|
| `Implemented` | The code does what the requirement says. |
| `Partial` | Some of the code exists. Some part is missing, or the feature works only on a development page. |
| `Not implemented` | The requirement is described, but the code for it is missing or is a placeholder. |
| `Unverified` | Static reading cannot tell whether the requirement holds. |

Verification is `None (no automated test)` for every row, because the repository has no test files.

## Requirements

Functional requirements (FR):

| ID | Requirement | Source | Design (arc42 / ADR) | Implementation | Verification | Status |
|----|-------------|--------|----------------------|----------------|--------------|--------|
| FR-01 | A public landing page shows the platform promises, with links to log in and sign up | README.md | [§5](../architecture/05-building-block-view.md) | `src/app/page.tsx` | None (no automated test) | Implemented |
| FR-02 | A user logs in with phone and password. The session is kept in httpOnly cookies for the length of the token. | README.md | [§6](../architecture/06-runtime-view.md), [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md) | `src/app/api/session/route.ts`, `src/lib/auth/session.ts`, `src/features/identity/hooks.ts` | None (no automated test) | Partial (the login page is not built. The session route and the hook exist.) |
| FR-03 | A user logs out, and the session cookies are deleted | README.md | [§6](../architecture/06-runtime-view.md), [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md) | `src/app/api/session/route.ts`, `src/features/identity/hooks.ts`, `src/components/layout/user-menu.tsx` | None (no automated test) | Implemented |
| FR-04 | Each signed-in role goes to its own area, and cannot open the other areas | README.md | [§8](../architecture/08-crosscutting-concepts.md), [ADR-0004](../adr/0004-frontend-holds-no-business-rules.md) | `src/proxy.ts`, `src/lib/auth/roles.ts` | None (no automated test) | Partial (the home pages for each role and the login page do not exist yet) |
| FR-05 | Each API call goes through the /api/v1 gateway, which adds the token from the cookie. The gateway blocks the login path. | README.md | [§6](../architecture/06-runtime-view.md), [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md) | `src/app/api/v1/[...path]/route.ts` | None (no automated test) | Implemented |
| FR-06 | The client unwraps success envelopes, turns failures into an ApiError, and sends a 401 to the login page | README.md | [§8](../architecture/08-crosscutting-concepts.md) | `src/lib/api/client.ts`, `src/lib/api/errors.ts` | None (no automated test) | Implemented |
| FR-07 | Identity features: login, logout, register, users, staff accounts and driver verification, as API calls and hooks | README.md | [§5](../architecture/05-building-block-view.md), [ADR-0005](../adr/0005-tanstack-query-for-server-state.md) | `src/features/identity/api.ts`, `src/features/identity/hooks.ts` | None (no automated test) | Partial (the calls and hooks are written. No page uses the user or driver hooks yet.) |
| FR-08 | A visitor registers as a rider or a driver on a register page | README.md | [§5](../architecture/05-building-block-view.md) | Register call only, in `src/features/identity/api.ts`. No page. | None (no automated test) | Not implemented |
| FR-09 | An SOS alert sends the device location, about a ride or without one | README.md | [§6](../architecture/06-runtime-view.md), [§10](../architecture/10-quality-requirements.md) | `src/features/safety/components/sos-button.tsx`, `src/features/safety/api.ts`, `src/lib/geo.ts` | None (no automated test) | Partial (the component is written. No page shows it yet.) |
| FR-10 | A rider or driver picks a pickup and a drop-off with a Google place search limited to Bangladesh | README.md | [§5](../architecture/05-building-block-view.md), [ADR-0006](../adr/0006-google-maps-with-known-places-fallback.md) | `src/features/geo/components/place-search.tsx`, `src/features/geo/components/maps-provider.tsx` | None (no automated test) | Partial (only on the map check page. The README says the maps work is in progress.) |
| FR-11 | The map shows the driving route, road distance and driving time between pickup and drop-off | README.md | [§6](../architecture/06-runtime-view.md), [ADR-0006](../adr/0006-google-maps-with-known-places-fallback.md) | `src/features/geo/components/route-line.tsx`, `src/features/geo/components/ride-map.tsx`, `src/features/geo/components/trip-planner.tsx` | None (no automated test) | Partial (only on the map check page) |
| FR-12 | A rider or driver picks a known Dhaka place, or uses the device location, without Google | README.md | [§5](../architecture/05-building-block-view.md), [ADR-0006](../adr/0006-google-maps-with-known-places-fallback.md) | `src/lib/geo.ts` | None (no automated test) | Partial (the list and the device location helper exist. No screen uses the list yet.) |
| FR-13 | Money is shown in Tk, and times in the Asia/Dhaka time zone | README.md | [§8](../architecture/08-crosscutting-concepts.md) | `src/lib/format.ts` | None (no automated test) | Partial (date and time formatting is used by the SOS component. The Tk formatter waits for the payment screens.) |
| FR-14 | A rider sees their payments and refunds | README.md | [§5](../architecture/05-building-block-view.md) | `src/app/rider/payments/page.tsx` (placeholder) | None (no automated test) | Not implemented |
| FR-15 | A driver sees earnings and dues, and can settle dues | README.md | [§5](../architecture/05-building-block-view.md) | `src/app/driver/earnings/page.tsx` (placeholder) | None (no automated test) | Not implemented |
| FR-16 | Support Officers and Admins see all payments, one payment, and can refund | README.md | [§5](../architecture/05-building-block-view.md) | `src/app/ops/payments/page.tsx`, `src/app/ops/payments/[id]/page.tsx` (placeholders) | None (no automated test) | Not implemented |
| FR-17 | A rider pays for a booked ride with bKash, and the return page shows the result | README.md | [§5](../architecture/05-building-block-view.md) | `src/app/payments/return/page.tsx`, `src/features/ledger/components/pay-button.tsx` (placeholders) | None (no automated test) | Not implemented |
| FR-18 | Each role sees only its own menu. Admin-only ops items are hidden from Support Officers. | README.md | [§5](../architecture/05-building-block-view.md), [§8](../architecture/08-crosscutting-concepts.md) | `src/components/layout/nav-config.ts`, `src/components/layout/area-nav.tsx` | None (no automated test) | Partial (most linked pages are not built) |
| FR-19 | The rider, driver, ops and account pages listed in the menus | README.md | [§5](../architecture/05-building-block-view.md) | None yet. The menu links are in `src/components/layout/nav-config.ts`. | None (no automated test) | Not implemented |

Non-functional requirements (NFR):

| ID | Requirement | Source | Design (arc42 / ADR) | Implementation | Verification | Status |
|----|-------------|--------|----------------------|----------------|--------------|--------|
| NFR-01 | The session token is never readable by page scripts | README.md | [§8](../architecture/08-crosscutting-concepts.md), [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md) | `src/lib/auth/cookies.ts`, `src/lib/auth/session.ts` | None (no automated test) | Implemented |
| NFR-02 | The browser talks only to its own origin, so the API needs no CORS | README.md | [§3](../architecture/03-context-and-scope.md), [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md) | `src/lib/env.ts`, `src/app/api/v1/[...path]/route.ts` | None (no automated test) | Implemented |
| NFR-03 | The session lasts as long as the token. The cookies get the same lifetime. | Inferred from code | [§8](../architecture/08-crosscutting-concepts.md) | `src/lib/auth/session.ts`, `src/lib/auth/token.ts` | None (no automated test) | Implemented |
| NFR-04 | API data is reused for 15 seconds, and 4xx errors are not retried | Inferred from code | [§10](../architecture/10-quality-requirements.md), [ADR-0005](../adr/0005-tanstack-query-for-server-state.md) | `src/app/providers.tsx` | None (no automated test) | Implemented |
| NFR-05 | The Google Maps check page is not served in production, to protect the Maps quota | Inferred from code | [§10](../architecture/10-quality-requirements.md), [ADR-0006](../adr/0006-google-maps-with-known-places-fallback.md) | `src/app/map-check/page.tsx`, `src/features/geo/config.ts` | None (no automated test) | Implemented |
| NFR-06 | The code is linted and type checked with `pnpm lint` and `pnpm typecheck` | README.md | [§10](../architecture/10-quality-requirements.md) | `eslint.config.mjs`, `tsconfig.json`, `package.json` | None (no automated test. Lint and type checks are not tests.) | Implemented |
| NFR-07 | Layouts adapt to phone and desktop screens | Inferred from code | [§10](../architecture/10-quality-requirements.md) | `src/components/layout/app-shell.tsx`, `src/components/ui/table.tsx` | None (no automated test) | Unverified (static reading cannot show how the layout looks on a device) |
| NFR-08 | The Google browser key must be restricted to the app's address and to the three Maps APIs | README.md | [§7](../architecture/07-deployment-view.md), [ADR-0006](../adr/0006-google-maps-with-known-places-fallback.md) | `.env.example`, `src/features/geo/components/maps-provider.tsx` | None (no automated test) | Unverified (the restrictions are set in Google Cloud, outside the repository) |

## Coverage summary

- Requirements: 27 in total, 19 functional (FR) and 8 non-functional (NFR).
- With automated tests: 0 of 27. The repository has no test files.
- Status:
  - Implemented: 10 (FR-01, FR-03, FR-05, FR-06, NFR-01 to NFR-06)
  - Partial: 9 (FR-02, FR-04, FR-07, FR-09, FR-10, FR-11, FR-12, FR-13, FR-18)
  - Not implemented: 6 (FR-08, FR-14, FR-15, FR-16, FR-17, FR-19)
  - Unverified: 2 (NFR-07, NFR-08)

## Gaps

Requirements without automated tests:

- All 27 rows. No test file, test script or test configuration exists in the repository.

Documented features that are missing from the code, or only partly present:

- The login page (FR-02). The session route and the hook exist.
- The register page (FR-08).
- The home pages for the rider, driver and ops areas, and the account pages (FR-04, FR-19).
- The rider, driver and ops pages listed in the README status table (FR-19).
- The payment screens and the bKash return flow (FR-14 to FR-17). The ledger code is stubs.
- The Payments item in the rider and ops menus, which the placeholder pages mention as a TODO (FR-18).
- The SOS button on any page (FR-09).
- The Tk formatter and the known-places picker in the UI (FR-12, FR-13).
- Forwarding of the `Idempotency-Key` header in the gateway, which the payment work needs (FR-14 to FR-17). See [section 11](../architecture/11-risks-and-technical-debt.md).
