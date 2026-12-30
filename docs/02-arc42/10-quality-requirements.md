# 10. Quality requirements

This section shows the quality tree and the scenarios that test it. The requirement IDs point to the [requirements traceability matrix](../05-rtm/README.md). Where a test checks a scenario, the measure names it. The other measures are a value in the code or a check that a reviewer can make.

## Quality tree

```mermaid
flowchart LR
    quality["Quality"]
    security["Security"]
    reliability["Reliability"]
    performance["Performance efficiency"]
    usability["Usability"]
    maintainability["Maintainability"]
    qs01["QS-01 tokens out of page scripts"]
    qs02["QS-02 token runs out during a call"]
    qs03["QS-03 call to another host"]
    qs15["QS-15 write from another site"]
    qs04["QS-04 API down during a query"]
    qs05["QS-05 API answers 4xx"]
    qs12["QS-12 two tabs renew the login"]
    qs13["QS-13 connection lost while booking"]
    qs14["QS-14 live connection lost"]
    qs17["QS-17 old event arrives late"]
    qs16["QS-16 no connection in the installed app"]
    qs20["QS-20 back while the API sleeps"]
    qs21["QS-21 back to a page that was used"]
    qs06["QS-06 list opened again in 15 s"]
    qs07["QS-07 billed route requests"]
    qs19["QS-19 first data on a slow line"]
    qs08["QS-08 no location or refused"]
    qs11["QS-11 phone layout"]
    qs18["QS-18 SOS while an officer works"]
    qs09["QS-09 new subject"]
    qs10["QS-10 change breaks lint, types or tests"]

    quality --> security
    quality --> reliability
    quality --> performance
    quality --> usability
    quality --> maintainability
    security --> qs01
    security --> qs03
    security --> qs15
    reliability --> qs02
    reliability --> qs04
    reliability --> qs05
    reliability --> qs12
    reliability --> qs13
    reliability --> qs14
    reliability --> qs17
    reliability --> qs16
    reliability --> qs20
    reliability --> qs21
    performance --> qs06
    performance --> qs07
    performance --> qs19
    usability --> qs08
    usability --> qs11
    usability --> qs18
    maintainability --> qs09
    maintainability --> qs10
```

## Quality scenarios

Each scenario is written as source, stimulus and response. The measure is a value from the code, or "Target not defined" when the repository gives none.

| ID | Quality | Scenario | Measure | Related requirement |
|----|---------|----------|---------|---------------------|
| QS-01 | Security | A page script looks for a token of the login. All three cookies are httpOnly, and the routes answer with the user or a lifetime, never with a token. | Cookie flag `httpOnly: true` (`src/lib/auth/session.ts`). Test: `src/app/api/session/session-routes.test.ts`. | NFR-01 |
| QS-02 | Reliability | The access token runs out while the user works. The browser renews the login and sends the call again, and the user notices nothing. Only when the API ends the login does the login page open, with the API's reason. | One renewal and one more try after a 401 (`src/lib/api/keep-alive.ts`). Test: `src/lib/api/keep-alive.test.ts`. | FR-06, FR-26 |
| QS-03 | Security | A call tries to reach another host. The upstream host comes only from `BACKEND_URL`, and the path is checked. | A path with an empty, `.` or `..` segment gets a 400 (`src/app/api/v1/[...path]/route.ts`). Implemented, without a test. | NFR-02 |
| QS-04 | Reliability | The API is down during a query. The query is retried, then fails with an error the page can show. | Two retries after the first failure (`src/app/providers.tsx`). Implemented. | NFR-04 |
| QS-05 | Reliability | The API answers 4xx for a query. The query is not retried, because the answer will not change. | No retry for 4xx (`src/app/providers.tsx`). Implemented. | NFR-04 |
| QS-06 | Performance efficiency | The user opens the same list again within 15 seconds. The cached list is shown without a new request. | Stale time 15 000 ms (`src/app/providers.tsx`). Implemented. | NFR-04 |
| QS-07 | Performance efficiency (resource use) | The page draws again, but no pin moved. No new route request is made. | With a Google key, the effect depends on the four coordinate numbers (`src/features/geo/components/route-line.tsx`). Implemented, without a test. | NFR-09 |
| QS-08 | Usability | The browser has no location, the user refuses it, or nobody answers the browser's question. The SOS still goes out, without a position. | 3 seconds at most after "Send SOS now" (`POSITION_WAIT_MS` in `src/features/safety/components/sos-button.tsx`). Test: `src/features/safety/components/sos-button.test.tsx`. | FR-09 |
| QS-09 | Maintainability | A page for a new subject is added. It gets its own folder under `src/features/`. | Convention in [ADR-0013](../04-adr/0013-feature-folders-by-subject.md). No automated check. | None (convention only) |
| QS-10 | Maintainability | A change breaks the types, the lint rules, a test or the build. CI reports it on the push and on the pull request. If it still reaches `main`, it does not go online. | The steps in `.github/workflows/ci.yml`: the job `deploy` needs the jobs with the checks. | NFR-06, NFR-24 |
| QS-11 | Usability (responsive layout) | A user opens a page on a phone. | No page is wider than the screen on a phone, a tablet and a desktop (all pages, seen in a browser on 2026-12-30). Nobody has tried a real phone. | NFR-07 |
| QS-12 | Reliability | Two open tabs find at the same moment that the token runs out. Only one of them renews the login, because a refresh token works once. | One request to `/api/session/refresh` for both tabs. Test: `src/lib/api/keep-alive.test.ts`. | NFR-12 |
| QS-13 | Reliability | The connection drops while a rider books, and the rider presses the button again. The second request has the same key, so the API books one ride. | The key is kept for 2 minutes without a clear answer. Tests: `src/lib/api/idempotency.test.ts`, `src/lib/api/client.test.ts`. | NFR-11 |
| QS-14 | Reliability | The live connection drops during a ride. The page asks the API every few seconds, and reads everything again once the connection is back. | Every 4 seconds without the connection, every 20 seconds with it (`src/features/trips/hooks.ts`). The test `src/features/trips/__tests__/use-ride-live.test.tsx` checks the reading after a new connection. | FR-31 |
| QS-15 | Security | Another site makes the browser of a user send a write. The cookies go along, but the server refuses the call. | 403 for a foreign `Origin` or `Sec-Fetch-Site: cross-site`. Test: `src/lib/security/same-origin.test.ts`. | NFR-10 |
| QS-16 | Reliability | A rider opens the installed app without a connection. An offline page appears, and never an old fare or an old ride. | `public/sw.js` stores only the offline page and an icon. Implemented, without a test. | NFR-15 |
| QS-17 | Reliability | An older event of a ride arrives after a newer one. The page keeps the newer state. | A lower version is dropped. Test: `src/features/realtime/live-state.test.ts`. | NFR-14 |
| QS-18 | Usability | A rider sends an SOS while an officer works on another ops page. The alert appears on every ops page. | One shared connection, and a list that is read again every 15 seconds without it. Tests: `src/features/sos/sos-alerts.test.tsx`, `src/features/realtime/ops-socket.test.tsx`. | FR-50 |
| QS-19 | Performance efficiency | An officer opens a list of the ops console on a slow line. The frame of the page is there at once, and the rows come with the page instead of after its code. | First data after 0.8 seconds, and 1.9 to 2.3 seconds before the change, on a slowed-down line on 2026-12-29 ([how it was measured](../parts/rendering-and-speed.md#measure-again)). Test: `src/lib/api/server-data.test.tsx` (the browser does not read again what the server has read). | NFR-23 |
| QS-20 | Reliability | A user comes back after a break, while the API sleeps. The page says that the server is starting. When the API is awake, the page fills up by itself, and the user is still logged in. | The message is there after 5 seconds at most. After the wake-up the login is renewed once, also with two open tabs. Tests: `src/lib/api/wake.test.ts`, `src/app/api/session/session-routes.test.ts`. | NFR-25 |
| QS-21 | Reliability | A rider sent an SOS, looked at other pages, and comes back to the SOS page in a new emergency. The button is there again, and not the answer to the old SOS. | What was sent is put away when the page is left. Tests: `src/features/rider/__tests__/rider-pages.test.tsx`, `src/lib/use-on-leave.test.tsx`. | NFR-26 |

QS-03 to QS-07 and QS-16 have no test, and nobody measured the app under load. See the [traceability matrix](../05-rtm/README.md) for the requirement rows and the [gaps](../05-rtm/README.md#gaps) list.

**Evidence:** `src/app/providers.tsx`, `src/lib/api/prefetch.tsx`, `src/lib/auth/session.ts`, `src/app/api/v1/[...path]/route.ts`, `src/features/geo/components/route-line.tsx`, `src/lib/geo.ts`, `src/components/layout/app-shell.tsx`, `src/lib/api/keep-alive.ts`, `src/lib/use-on-leave.ts`, `src/lib/security/same-origin.ts`, `public/sw.js`, `package.json`, `.github/workflows/ci.yml`
