---
status: accepted
date: 2026-12-24
decision-makers: project maintainers
---

# Keep the access and the refresh token in httpOnly cookies, and renew the login from the browser

## Context and Problem Statement

[ADR-0003](0003-backend-for-frontend-session-cookie.md) stored one token in an httpOnly cookie. That token lasts 15 minutes, so a user had to log in again every 15 minutes. The API now gives a refresh token with each login ([backend ADR-0009](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/04-adr/0009-refresh-token-sessions.md)). A refresh token works once, and the API ends the login when a used one comes back later. A user can have several tabs open. How should the web app keep a login alive without showing a token to page scripts and without using a refresh token twice?

## Decision Drivers

* No token may reach page scripts.
* Two tabs must not send the same refresh token.
* A server that does not answer must not log the user out.

## Considered Options

* Two httpOnly cookies. The browser asks for a renewal, one tab at a time (chosen)
* The gateway renews the login by itself when the API answers 401
* One cookie and a new login every 15 minutes (ADR-0003)

## Decision Outcome

Chosen option: "Two httpOnly cookies. The browser asks for a renewal, one tab at a time", because only the browser can see all tabs, and a Web Lock can put them in a line.

The gateway of ADR-0003 stays: one origin, the token added on the server, a fixed API host. What changes:

* The login sets three httpOnly cookies. `bhorsha_token` holds the access token. `bhorsha_refresh` holds the refresh token and is sent only to `/api/session`. `bhorsha_user` holds the name and the role for the page guard and the first view.
* `POST /api/session/refresh` changes the refresh token for a new pair. The answer to the page has only the lifetime in seconds.
* `src/lib/api/keep-alive.ts` renews 30 seconds before the end. After a 401 it renews once and sends the call once more. The Web Lock `bhorsha:refresh` lets one tab renew at a time, and the other tabs see that it is done.
* Only a 401 from the API ends the login. Any other failure keeps the cookies.
* Logout calls the API, which ends the session there too.

This record supersedes ADR-0003.

### Consequences

* Good, because a login lasts as long as the refresh token, and page scripts still see no token.
* Good, because the gateway now passes the `Idempotency-Key` header on ([ADR-0012](0012-idempotency-key-with-every-write.md)).
* Bad, because the login logic is now in two places: the routes on the server and the code in the browser.
* Bad, because without Web Locks (an old browser, or plain http on a network address) each tab has its own line. Two tabs can then renew at the same time. The API accepts a repeat within 30 seconds, so this should mostly do no harm (inferred).
* Bad, because the page guard trusts the unsigned `bhorsha_user` cookie once the access token has run out. See [R-05 in section 11](../02-arc42/11-risks-and-technical-debt.md).
* Neutral, because a page keeps the end time of the token in `localStorage`. It is a time, not a token.

### Confirmation

`src/app/api/session/session-routes.test.ts` checks the cookies, the renewal and the logout, and that no token is in an answer. `src/lib/api/keep-alive.test.ts` checks that two tabs share one renewal and that a network error is not a logout.

## Pros and Cons of the Options

### The gateway renews the login by itself

* Good, because the browser needs no code for it.
* Bad, because several calls arrive at the same time, and each could use the same refresh token. A token used twice ends the login. The comment in `src/proxy.ts` gives this reason.

### One cookie and a new login every 15 minutes

* Good, because it is simple.
* Bad, because a rider would lose the page in the middle of a ride.

## More Information

Evidence: `src/app/api/session/route.ts`, `src/app/api/session/refresh/route.ts`, `src/lib/auth/session.ts`, `src/lib/auth/cookies.ts`, `src/lib/api/keep-alive.ts`, `src/proxy.ts`. First git evidence: `0afd824` (2026-12-24). Written on 2026-12-24 from the code; points marked (inferred) are reconstructed. The flow is in [section 6 of arc42](../02-arc42/06-runtime-view.md#63-renew-the-login).
