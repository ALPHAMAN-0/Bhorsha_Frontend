---
status: superseded by ADR-0009
date: 2026-11-21
decision-makers: project maintainers
---

# Use a backend-for-frontend gateway with the token in an httpOnly cookie

## Context and Problem Statement

The browser has to call the NestJS API under the path `/api/v1`. The API issues a JWT at `POST /api/v1/auth/login`. The README says the token lasts 15 minutes, and the code has no refresh token. The code comments say the token must never reach page scripts. The API runs on another origin, so direct browser calls would need CORS. How should the app keep the token and reach the API?

## Decision Drivers

* The token must stay out of page scripts (see [section 1 of arc42](../02-arc42/01-introduction-and-goals.md), quality goal 1).
* The browser should not need CORS rules on the API.
* The token must go only to the configured API host.

## Considered Options

* A backend-for-frontend (BFF) gateway in the Next.js server, with the token in an httpOnly cookie (chosen)
* Token in browser storage, and direct calls to the API with CORS
* A cookie that page scripts can read

## Decision Outcome

Chosen option: "a BFF gateway in the Next.js server, with the token in an httpOnly cookie", because page scripts never see the token, the API needs no CORS rules, and the upstream host is fixed.

The browser calls only routes on its own origin. `POST /api/session` logs in through the API and stores the token in the httpOnly cookie `bhorsha_token`. The catch-all route `src/app/api/v1/[...path]/route.ts` forwards each `/api/v1` call to `BACKEND_URL` with a Bearer header taken from that cookie. The gateway blocks `auth/login`, so the token cannot be obtained through it.

### Consequences

* Good, because page scripts never hold the token.
* Good, because no CORS rules are needed on the API.
* Good, because the upstream host is fixed by `BACKEND_URL`, so the token cannot be sent to another host.
* Good, because a 401 from the API clears both cookies at once.
* Bad, because each call takes one more hop through the Next.js server.
* Bad, because the gateway forwards only the `content-type` header and always sends its own `accept` header. The `Idempotency-Key` header that the planned payment calls need (see `src/features/ledger/api.ts`) is not forwarded yet. See [R-04 in section 11](../02-arc42/11-risks-and-technical-debt.md).
* Bad, because the session ends after 15 minutes, and the user logs in again.

### Confirmation

`src/app/api/v1/[...path]/route.ts` is the only route that adds the Bearer header, and it builds the upstream URL from `backendUrl()` (`src/lib/env.ts`). `src/lib/auth/session.ts` sets `httpOnly: true` on both cookies. Reviewers check that no page code reads `bhorsha_token`.

## Pros and Cons of the Options

### Token in browser storage, direct calls with CORS

* Good, because there is no gateway to maintain.
* Good, because there are fewer hops.
* Bad, because any script on the page can read the token.
* Bad, because the API needs CORS rules.
* Neutral, because the code comments state that the token stays out of page code. Browser storage does not meet that (inferred from the code comments).

### A cookie that page scripts can read

* Good, because scripts can send the token themselves.
* Bad, because it has the same exposure as browser storage.
* Neutral, because the cookie is set with `httpOnly: true` in `src/lib/auth/session.ts` on purpose.

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/session.ts`, `src/lib/auth/cookies.ts`, `src/lib/env.ts`. The first git evidence is the commit that added these files (`fae7d1f`, 2026-11-21). The original reasoning was not recorded; points marked (inferred) are reconstructed. The cookie flags are described in [section 8 of arc42](../02-arc42/08-crosscutting-concepts.md). The CSRF risk for cookie-based calls is in [R-03](../02-arc42/11-risks-and-technical-debt.md).
