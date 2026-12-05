# 8. Crosscutting concepts

This section describes the concepts that cut across the app: sessions, roles in the UI, errors, validation, caching, logging, persistence, formatting, styling, configuration and testing.

## Authentication and sessions

- The API issues a JWT at `POST /api/v1/auth/login`. The app keeps it in the httpOnly cookie `bhorsha_token` (the name is in `src/lib/auth/cookies.ts`).
- The cookie `bhorsha_user` holds the name, phone, email and role for the header. It is plain JSON and not signed. The code uses it for display only. The role that counts comes from the token.
- The cookie lifetime equals the token's remaining lifetime (`startSession` in `src/lib/auth/session.ts`). The README says the token lasts 15 minutes.
- The app reads the token claims (`sub`, `role`, `exp`) without checking the signature (`src/lib/auth/token.ts`). Only the backend checks the signature.
- A token that the API rejects with 401 is deleted together with the user cookie. There is no refresh token, so the user logs in again.
- Cookie options: httpOnly, `sameSite` lax, path `/`, and `secure` in production (`COOKIE_OPTIONS` in `src/lib/auth/session.ts`).

## Authorization (in the UI)

- The page guard (`src/proxy.ts`) runs for the landing page, the login and register pages, and the rider, driver, ops and account areas. It reads the claims from the cookie.
- The areas and their roles are in `src/lib/auth/roles.ts`: riders to the rider area, drivers to the driver area, Support Officers and Admins to the ops area, and any role to the account area.
- The users, driver checks and fare rules pages in the ops area are for Admins only (`ADMIN_ONLY`). The menu hides these links for Support Officers (`src/components/layout/area-nav.tsx`).
- The API checks the role on every request. The UI rules are not a security control.

## Error handling

- The API answers with `{ success, data, meta }` on success and `{ success: false, error: { code, message, details }, meta: { requestId } }` on failure.
- The client (`src/lib/api/client.ts`) turns a failure into an `ApiError` with the HTTP status, code, message, field details and request ID (`src/lib/api/errors.ts`). A network failure becomes the code `NETWORK_ERROR` with status 0.
- `fieldErrors` maps a validation error (`VALIDATION_FAILED`) to one message per field. `errorMessage()` joins the messages for display.
- A 401 sends the browser to the login page with reason set to `expired` and the next path, unless the browser is already on the login page.
- The gateway returns 502 with `BACKEND_UNREACHABLE` when the API cannot be reached.
- The `ErrorAlert` component (`src/components/ui/alert.tsx`) shows the message and the request ID.

## Validation

- Phone numbers have a pattern, `PHONE_PATTERN` in `src/features/identity/types.ts`. No form uses it yet, because the login and register pages are not built.
- The login route sends only `phone` and `password` to the API. Other fields are dropped.
- The backend checks every field again. The app does not change the money or time values it gets from the API.

## Caching and data freshness

- Queries are cached for 15 seconds (`src/app/providers.tsx`). Session data is cached for 5 minutes (`useSession` in `src/features/identity/hooks.ts`).
- The API client and the session fetch use `cache: 'no-store'`. The server routes also use `no-store` for their upstream calls.
- Paged lists keep the previous page on screen while the next one loads (`keepPreviousData`).
- Mutations update or invalidate the related query keys. For example, a profile update also invalidates the session query, because the gateway refreshed the cookie.

## Logging and diagnostics

- The app has no logging library. Failed Google Places and Routes calls go to `console.error` (`place-search.tsx`, `route-line.tsx`).
- The request ID in each error envelope is kept in `ApiError.requestId` and shown to the user, for support.
- No analytics or error tracking is configured in the repository.

## Persistence and state

- The app has no database. The API and its database hold all the data.
- Session state lives in two cookies. Server data lives in the TanStack Query cache in memory.
- The code does not use `localStorage` or `sessionStorage`.

## Internationalisation and formatting

- The HTML language is `en` (`src/app/layout.tsx`). All text is in English, except the brand name in Bangla on the landing page.
- Money uses the `en-BD` number format with up to two decimals, prefixed with `Tk` (`formatTk` in `src/lib/format.ts`). No screen calls `formatTk` yet.
- Dates and times use the Asia/Dhaka time zone (`formatDateTime`).
- Google Maps uses the region `BD` and the language `en` (`src/features/geo/components/maps-provider.tsx`).

## Styling and UI kit

- Tailwind CSS 4 styles the pages. Its CSS loader is set in `next.config.ts`.
- The Geist and Geist Mono fonts are loaded in `src/app/layout.tsx`.
- Shared components are in `src/components/ui/`. They use `cn()` from `src/lib/cn.ts` to join class names.
- Layouts use Tailwind breakpoints (`md:`, `lg:`, `sm:`) for small and large screens.

## Configuration

- Server settings come from environment variables, read in one place (`src/lib/env.ts`, `src/features/geo/config.ts`). The variable names are in [section 7](07-deployment-view.md).
- The `server-only` and `client-only` imports keep server code and browser code apart.

## Testing

- The repository has no automated tests. There are no test files, no test script and no test configuration.
- The quality checks are `pnpm lint` and `pnpm typecheck`. No CI workflow runs them. See [R-07](11-risks-and-technical-debt.md).

**Evidence:** `src/lib/auth/session.ts`, `src/lib/auth/token.ts`, `src/lib/auth/roles.ts`, `src/proxy.ts`, `src/lib/api/client.ts`, `src/lib/api/errors.ts`, `src/components/ui/alert.tsx`, `src/app/providers.tsx`, `src/features/identity/hooks.ts`, `src/lib/format.ts`, `src/app/layout.tsx`, `src/features/identity/types.ts`, `next.config.ts`
