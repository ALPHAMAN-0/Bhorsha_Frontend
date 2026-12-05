# ADR-0003: Use a backend-for-frontend gateway with the token in an httpOnly cookie

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context
The browser has to call the NestJS API under the path /api/v1. The API issues a JWT at POST /api/v1/auth/login. The token lasts 15 minutes, and the code has no refresh token. The code comments say the token must never reach page scripts. The API is also on another origin, so direct calls would need CORS.

## Decision
The browser calls only routes on its own origin. POST /api/session logs in through the API and stores the token in the httpOnly cookie `bhorsha_token`. The catch-all route `src/app/api/v1/[...path]/route.ts` forwards each /api/v1 call to `BACKEND_URL` with a Bearer header taken from that cookie. The gateway blocks auth/login, so the token cannot be obtained through it.

## Alternatives Considered
### Alternative 1: Keep the token in browser storage and call the API directly with CORS
- **Pros**: No gateway to maintain. Fewer hops.
- **Cons**: Any script on the page can read the token. The API needs CORS rules.
- **Why not**: The code's comments state the requirement that the token stays out of page code. Browser storage does not meet it (inferred from the code comments).

### Alternative 2: A cookie that page scripts can read
- **Pros**: Scripts can send the token themselves.
- **Cons**: The same exposure as browser storage.
- **Why not**: The cookie is set with `httpOnly: true` in `src/lib/auth/session.ts` on purpose.

## Consequences
### Positive
- Page scripts never hold the token.
- No CORS rules are needed on the API.
- The upstream host is fixed by `BACKEND_URL`, so the token cannot be sent to another host.
- A 401 from the API clears both cookies at once.

### Negative
- Each call takes one more hop through the Next.js server.
- A header that the API needs must be forwarded by the gateway. Today the gateway forwards only the `content-type` header and always sends its own `accept` header. The planned `Idempotency-Key` header (see `src/features/ledger/api.ts`) is not forwarded yet.
- The session ends after 15 minutes, and the user logs in again.

### Risks
- Cookie-based requests can be sent cross-site. The gateway has no CSRF token. The protection relies on the cookie's `sameSite: lax` setting (inferred). See the risks in [section 11](../architecture/11-risks-and-technical-debt.md).
