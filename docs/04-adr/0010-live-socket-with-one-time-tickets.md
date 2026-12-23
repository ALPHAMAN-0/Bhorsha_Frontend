---
status: accepted
date: 2026-12-08
decision-makers: project maintainers
---

# Connect the browser to the API's sockets with a one-time ticket

## Context and Problem Statement

A ride changes while the rider looks at it, and the ops console shows drivers that move. The API sends these changes over Socket.IO. REST calls go through the gateway ([ADR-0009](0009-refresh-token-cookies-renewed-by-the-browser.md)), but a Next.js route handler cannot keep a socket open (inferred). A direct connection needs a proof of the login, and the access token must not reach page scripts. How should the browser get live changes?

## Decision Drivers

* The access token must stay out of page scripts.
* A lost event must not leave a wrong price or a wrong status on the page.
* The page must still work while the socket is down.

## Considered Options

* A direct socket to the API, opened with a one-time ticket (chosen)
* Only asking again every few seconds (polling)
* A direct socket that is opened with the access token

## Decision Outcome

Chosen option: "A direct socket to the API, opened with a one-time ticket", because the ticket is the only thing that page scripts see. It works once, for 60 seconds.

* `POST /api/realtime/ticket` is a route of this app. It asks the API for a ticket with the token from the cookie, and gives the page only the ticket and its lifetime.
* `src/features/realtime/use-live-socket.ts` gets a new ticket for each attempt to connect to `/rider` or `/ops` at `NEXT_PUBLIC_API_ORIGIN`.
* Most events mean "read this again". The page then asks the API through the gateway. After each new connection it reads everything again.
* While the socket is down, the rider's ride and the SOS list ask every few seconds. While it is up, they ask much less often. The ops live map does not ask by itself while the socket is down. It has a button for that.
* All ops pages share one connection (`src/features/realtime/ops-socket.tsx`), because the API gives a login only 5 tickets a minute.

### Consequences

* Good, because a stolen ticket is of little use: it works once and ends after 60 seconds.
* Good, because a lost event is repaired by the next read.
* Bad, because officers can look at an old live map while the socket is down. See [R-34 in section 11](../02-arc42/11-risks-and-technical-debt.md).
* Bad, because the browser now talks to the API's host directly. The API must list this app in `CORS_ORIGINS`, and the app must know the public address of the API when it is built.
* Bad, because without `NEXT_PUBLIC_API_ORIGIN` a production build has no live connection. The ride and the SOS list then only ask every few seconds, and the ops live map stands still.

### Confirmation

`src/app/api/realtime/ticket/route.test.ts` checks that the answer has only the ticket. `src/features/trips/__tests__/use-ride-live.test.tsx`, `src/features/realtime/use-ops-live.test.tsx` and `src/features/realtime/ops-socket.test.tsx` check the reading after a connection and the shared connection.

## Pros and Cons of the Options

### Only polling

* Good, because there is one way to the API and no CORS rule.
* Bad, because a change shows up late, and each open page asks all the time.

### A direct socket with the access token

* Good, because no ticket route is needed.
* Bad, because page scripts would see the access token. This is what ADR-0009 avoids.

## More Information

Evidence: `src/app/api/realtime/ticket/route.ts`, `src/features/realtime/`, `src/features/trips/use-ride-live.ts`, `src/features/sos/`. First git evidence: `3131fa4` (2026-12-08); the rider's connection and the shared ops connection followed on 2026-12-24 (`b0ef09c`, `a6e0dcf`). Written on 2026-12-24 from the code; points marked (inferred) are reconstructed. The server side is in [backend ADR-0011](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/04-adr/0011-pushed-offers-over-sockets-with-optional-redis.md).
