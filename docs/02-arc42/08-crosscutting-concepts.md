# 8. Crosscutting concepts

This section describes the concepts that cut across the app: sessions, roles in the UI, calls from other sites, errors, validation, writes, how a page is made, what a page keeps, caching, live updates, the installed app, logging, storage, formatting, styling, configuration and testing.

## Authentication and sessions

- A login gives two tokens. The access token lasts 15 minutes. The refresh token lasts as long as the API says, 30 days by default, and works once.
- Three cookies hold the login (`src/lib/auth/cookies.ts`, `src/lib/auth/session.ts`):

| Cookie | Content | Lifetime | Flags |
|--------|---------|----------|-------|
| `bhorsha_token` | Access token | The rest of the token's 15 minutes | httpOnly, `sameSite` lax, path `/` |
| `bhorsha_refresh` | Refresh token | As long as the login | httpOnly, `sameSite` strict, path `/api/session` |
| `bhorsha_user` | Id, name, phone, email and role as plain JSON, not signed | As long as the login | httpOnly, `sameSite` lax, path `/` |

- All three are `secure` in production.
- The browser renews the login 30 seconds before the access token ends, and once after a 401. One tab at a time does it (`src/lib/api/keep-alive.ts`, [§6.3](06-runtime-view.md#63-renew-the-login)).
- Only a 401 from the API ends the login. The reason of the API, for example a changed password, is shown on the login page.
- The app reads the claims of the token (`sub`, `role`, `exp`) without checking the signature (`src/lib/auth/token.ts`). Only the API checks it.

## Authorization (in the UI)

- The page guard (`src/proxy.ts`) runs for the landing page, the login and register pages, the page to report a problem, and the rider, driver, ops and account areas. It takes the role from the access token, or from `bhorsha_user` when that token has ended.
- The areas and their roles are in `src/lib/auth/roles.ts`: riders to the rider area, drivers to the driver area, Support Officers and Admins to the ops area, and any role to the account area and to `/report-problem`.
- The pages for users, drivers and fare rules in the ops area are for Admins only (`ADMIN_ONLY`). The menu hides them from Support Officers (`src/components/layout/area-nav.tsx`). On the other ops pages, buttons that only an Admin may use are left out for a Support Officer.
- The API checks the role on every request. The UI rules are not a security control.

## Calls from other sites

- Cookies go along with a call from any site. So each write to the app's own routes must come from this app: a foreign `Origin` header or `Sec-Fetch-Site: cross-site` gets a 403 (`src/lib/security/same-origin.ts`).
- The check covers the login, the renewal, the logout, the ticket route and all writes through the gateway. A call without these two headers passes, for example from a script on a server. Such a call brings no cookies of a user.
- `next.config.ts` forbids other sites to show the app in a frame. The app has no content security policy. See [R-29](11-risks-and-technical-debt.md).

## Error handling

- The API answers with `{ success, data, meta }` on success and `{ success: false, error: { code, message, details }, meta: { requestId } }` on failure.
- The client (`src/lib/api/client.ts`) turns a failure into an `ApiError` with the HTTP status, code, message, field details and request ID (`src/lib/api/errors.ts`). A network failure becomes the code `NETWORK_ERROR` with status 0.
- `fieldErrors` maps a validation error (`VALIDATION_FAILED`) to one message per field. `errorMessage()` joins the messages for display.
- After a 401 the login is renewed once. If that fails, the browser goes to the login page with reason set to `expired` and the page to come back to.
- The gateway returns 502 with `BACKEND_UNREACHABLE` when the API cannot be reached, or when its host answers for it with an error page. Nobody knows then whether the API got the call (`src/lib/api/backend.ts`).
- When the host refuses a call because the API sleeps, the answer is 503 with `SERVER_STARTING`. [The next part](#while-the-api-sleeps) says what the browser does then.
- `ErrorAlert` (`src/components/ui/alert.tsx`) shows the message and the first 8 characters of the request ID as a reference. Support finds the request with it.
- `DownloadButton` shows a refusal next to the button, so a private file never opens as a page of JSON (`src/components/ui/download-button.tsx`).
- When a page has a fault, `error.tsx` of its area shows a page with "Try again" and a way back. The menu and the SOS alerts stay. A fault outside the areas goes to `src/app/error.tsx`, and one in the root layout to `src/app/global-error.tsx`. An unknown address gets `src/app/not-found.tsx`.
- Next.js loads these pages with every other page, so they use no other part of the app and no icons (`src/components/layout/page-error.tsx`).

## While the API sleeps

The API sleeps after 15 minutes without a call and needs about a minute to wake up. The flow is in [section 6.13](06-runtime-view.md#613-open-a-page-while-the-api-sleeps), and the decision in [ADR-0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md).

- `whenAwake` (`src/lib/api/wake.ts`) makes a call. When the API sleeps, it waits and makes the call again. `api.get`, `api.page` and `api.cursor` do this by themselves, so a page that only reads needs nothing more.
- Around a write, use `whenAwake` only when the user may wait for it. The login, the sign-up, the codes by SMS and the new password do. An SOS, a booking or a payment does not: it is tried at once, and when the host refuses it, the user reads that and decides.
- `ServerStarting` (`src/components/layout/server-starting.tsx`) says at the bottom of every page that the server is starting. It is not at the top, because the SOS button of a rider is there.
- The renewal of a login first asks whether the API is awake. The host keeps every call and hands them all over later, and a refresh token that arrives twice ends the login.
- An API that is down is not called starting. `/api/awake` tells the two apart (`notAwake` in `src/lib/api/backend.ts`).

## Validation

- The forms for the login, the sign-up, the account, the ops pages of the `siam` part, the booking, the rating, deep water and the report of a problem check their fields with Zod Mini before they send anything. The rules are those of the API: the same lengths, the same phone pattern and the same limits ([ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md)). They are in the `forms.ts` files of the features, and the common ones in `src/lib/forms/fields.ts`.
- `useForm` (`src/lib/forms/use-form.ts`) shows each problem beside its field and moves to the first one. The button is off while the form is sent. What the API refuses (400 and 409) goes beside its field too (`src/lib/forms/refused-fields.ts`). How to build a form is in [the `siam` part](../parts/siam-branch.md#a-form).
- The rules of a form are loaded when somebody goes into its first field. If they cannot be loaded, the form says so and sends nothing.
- When the page reads its data again, the fields that nobody has typed in follow it. So a form never saves an old value over what somebody else has just changed.
- The chat, the appeal of a user, and the forms of officers for cases, strikes and appeals check their fields by themselves, without a schema.
- A price is never typed or worked out in the browser. The booking sends only what was chosen, and the API sets the price.
- Phone numbers are checked and brought into one form in `src/lib/phone.ts`.
- The login route sends only `phone` and `password` to the API. Other fields are dropped.
- The API checks every field again. The app does not change the money or time values it gets from the API.

## Writes and retries

- Every write except a file upload has an `Idempotency-Key` header. The API runs a key once and answers a repeat with the first answer ([ADR-0012](../04-adr/0012-idempotency-key-with-every-write.md)).
- The key stays the same while no clear answer came: after a network error, a 5xx, or the answer that the first request is still running. It is forgotten after 2 minutes.
- TanStack Query does not repeat a write by itself. The user presses the button again.

## How a page is made

- Every page starts as a static frame: the menu, the heading and skeletons in the size of what comes. The host sends it at once.
- For the profile and most ops pages, the server then reads the first data and streams it into the frame. The other pages read in the browser. Each page has its reason in [Rendering and speed](../parts/rendering-and-speed.md#every-page-and-the-reason), and the decision is in [ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md).
- What the server reads comes from the cookies of this visitor, so it is made for each visit and never kept.
- Texts that depend on the clock, such as "5 min ago", are written in the browser with `useNow` (`src/features/ops/use-now.ts`). The clock of the server would give another text than the browser.
- Heavy code comes only where it is needed: the maps, the live connection and the rules of a form are loaded after the page. The list is in [Rendering and speed](../parts/rendering-and-speed.md#what-keeps-the-pages-light).

## A page that is opened again

Next.js keeps up to three pages that were left, with their state and their fields, and shows them again ([ADR-0019](../04-adr/0019-put-away-what-was-sent-when-a-page-is-left.md)).

- What was only typed may stay. What was sent must go: the answer of an SOS, a report, the state of a button.
- `useOnLeave(function)` in `src/lib/use-on-leave.ts` runs the function when the page is left. Use it to forget an answer.
- `useStartAgain()` gives a `key` for a form with many parts, and `done` to call once the form was sent.
- In a test, `showKept` from `src/lib/__tests__/kept-page.tsx` hides a page and shows it again as Next.js does. A test that opens a page only once does not find this kind of fault.
- A Leaflet map is taken off the page with `removeMap` (`src/features/geo/remove-map.ts`). Leaflet's own `remove()` does not stop a zoom that is still running, and this ends in an error in the browser.

## Caching and data freshness

- Queries are cached for 15 seconds (`src/app/providers.tsx`), the session for 5 minutes and a fare quote for 30 seconds. What the server has read goes into the same cache, so the browser does not read it twice (`src/lib/api/server-data.tsx`).
- The API client and the session fetch use `cache: 'no-store'`. The server routes also use `no-store` for their upstream calls.
- Paged lists keep the previous page on screen while the next one loads (`keepPreviousData`).
- Mutations update or invalidate the related query keys. For example, a profile update also invalidates the session query, because the gateway refreshed the cookie.

## Live updates

- `useLiveSocket()` keeps one Socket.IO connection to the namespace `/rider` or `/ops` ([ADR-0010](../04-adr/0010-live-socket-with-one-time-tickets.md)). It asks for a new one-time ticket for each attempt.
- An event is mostly a sign to read again. Only the position of the driver and chat messages are shown straight from the event.
- The ops live map also uses the content of the events. It drops a ride event that is not newer than the ride it knows, and it reads the whole state again every 30 seconds (`src/features/realtime/live-state.ts`, `src/features/realtime/use-ops-live.ts`).
- All ops pages share one connection (`src/features/realtime/ops-socket.tsx`).
- The ride of a rider and the SOS list also work without the connection. They then ask more often:

| Data | With the connection | Without it |
|------|---------------------|------------|
| The running ride | every 20 seconds | every 4 seconds |
| Position of the driver | every 60 seconds | every 8 seconds |
| Chat | by event only | every 8 seconds |
| SOS list for officers | every 60 seconds | every 15 seconds |

- While the email or the text message of an SOS is on its way, the SOS list asks every 3 seconds, with or without the connection (`src/features/sos/sos.ts`).
- The ops live map reads everything again every 30 seconds, and every 10 seconds without the connection. It says so then (`src/features/realtime/use-ops-live.ts`). The dashboard reads its numbers again every 30 to 60 seconds.
- Other lists always ask on a timer: requests to join every 4 seconds, the rider's own rides every 6 seconds, nearby offers and all rides every 10 seconds, zones and deep water every 60 seconds.

## The installed app

- `src/app/manifest.ts` makes the web app installable. `public/sw.js` shows an offline page when a page cannot load. It stores no page and no API answer ([ADR-0011](../04-adr/0011-offline-page-only-in-the-service-worker.md)).
- The service worker runs only in a production build (`src/components/layout/service-worker.tsx`). There are no push notifications ([R-22](11-risks-and-technical-debt.md)).

## Logging and diagnostics

- The app has no logging library. Failed Google Places and Routes calls go to `console.error` (`src/features/geo/components/place-search.tsx`, `src/features/geo/components/route-line.tsx`).
- The request ID in each error envelope is kept in `ApiError.requestId`. Its first 8 characters are shown to the user, for support.
- No analytics or error tracking is configured in the repository.

## Persistence and state

- The app has no database. The API and its database hold all the data.
- The login lives in three cookies. Data from the API lives in the TanStack Query cache in memory.
- Browser storage holds only small helpers, never a token:

| Key | Storage | Content |
|-----|---------|---------|
| `bhorsha:token-until` | `localStorage` | When the access token ends |
| `bhorsha:logged-out` | `sessionStorage` | Why the API ended the login, for the login page |
| `bhorsha.sos.seen.<officer id>` | `sessionStorage` | The SOS alerts that this officer has closed |
| `bhorsha-ride-selection` | `sessionStorage` | The two places of the planned trip and the distance, until a driver has the ride or the rider logs out ([ADR-0018](../04-adr/0018-a-page-for-each-step-of-a-ride.md)) |

- The filters of the ops lists are in the address of the page, so a colleague can open the same list (`src/features/ops/use-url-filters.ts`).

## Internationalisation and formatting

- The app is called Bhorsha Ride, in Bangla ভরসা রাইড. Repositories, folders and the database keep the name Bhorsha.
- The HTML language is `en` (`src/app/layout.tsx`). All text is in English, except the name in Bangla, in the logo and on the landing page. See [R-25](11-risks-and-technical-debt.md).
- Money uses the `en-BD` number format with up to two decimals, prefixed with `Tk` (`formatTk` in `src/lib/format.ts`).
- Dates and times use the Asia/Dhaka time zone (`formatDateTime`). Day filters of the ops lists count days as Dhaka does (`src/features/ops/dates.ts`).
- Google Maps uses the region `BD` and the language `en` (`src/features/geo/components/maps-provider.tsx`).

## Styling and UI kit

- Tailwind CSS 4 styles the pages. Its CSS loader is set in `next.config.ts`.
- The fonts are Plus Jakarta Sans, Hind Siliguri for Bangla letters, and Geist Mono for codes and times. They are set up in `src/app/layout.tsx`. Only the first one is loaded early. The other two come when a page has such text.
- Shared components are in `src/components/ui/`. They use `cn()` from `src/lib/cn.ts` to join class names.
- The colours, text sizes and shadows of the v2 design are in the `@theme` block of `src/app/globals.css`, with names such as `brand`, `muted` and `line`. A second block gives the old colour names of Tailwind the same colours, for the pages that still use them ([R-35](11-risks-and-technical-debt.md)). The names, the shared components and the rules for using them are in [the `siam` part](../parts/siam-branch.md#the-shared-design).
- Layouts use Tailwind breakpoints (`md:`, `lg:`, `sm:`) for small and large screens.

## Configuration

- Server settings come from environment variables, read in a few places (`src/lib/env.ts`, `src/lib/api/backend.ts`, `src/features/geo/config.ts`, `src/features/realtime/config.ts`). The variable names are in [section 7](07-deployment-view.md).
- The `server-only` and `client-only` imports keep server code and browser code apart.

## Testing

- Vitest runs two projects: `*.test.ts` in plain Node (logic, API client, route handlers) and `*.test.tsx` in jsdom (components). The setup is in `vitest.config.mts`.
- On 2026-12-30 there were 69 test files with 466 tests, and all passed. They need no API and no database: the calls to the API are replaced by fixed answers.
- CI runs types, lint, tests and the build on every push and pull request. The job that deploys `main` needs all of them (`.github/workflows/ci.yml`).
- CI also builds the container image and starts it. It checks the types, the lint rules and the build of the support app, which has no tests ([R-42](11-risks-and-technical-debt.md)).
- There are no end-to-end browser tests in the repository, and some parts have no test at all. See [R-21](11-risks-and-technical-debt.md) and the [gaps in the RTM](../05-rtm/README.md#gaps).

**Evidence:** `src/lib/auth/`, `src/lib/api/`, `src/lib/forms/`, `src/lib/security/same-origin.ts`, `src/lib/phone.ts`, `src/lib/format.ts`, `src/proxy.ts`, `src/app/providers.tsx`, `src/lib/use-on-leave.ts`, `src/features/realtime/`, `src/features/rider/`, `src/features/trips/hooks.ts`, `src/features/sos/`, `src/features/identity/hooks.ts`, `src/components/ui/`, `src/app/manifest.ts`, `public/sw.js`, `src/app/layout.tsx`, `next.config.ts`, `vitest.config.mts`
