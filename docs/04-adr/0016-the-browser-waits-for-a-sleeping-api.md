---
status: accepted
date: 2026-12-29
decision-makers: project maintainers
---

# Let the browser wait for a sleeping API, and send again only what may wait

## Context and Problem Statement

The API runs on the free plan of Render. It sleeps after 15 minutes without a call and needs about a minute to wake up ([Render's documentation](https://render.com/docs/free)). Until then its host answers in its place. On 2026-12-29 it refused some calls at once, with 503 and a web page or with 429 and a line of text. It held other calls for up to 68 seconds, until the API was awake. Which of the two happens cannot be predicted.

The first visitor saw an error, and the next press of the button seemed to hang. A user who came back after 15 minutes was even logged out. The browser had tried the renewal of the login several times, and the host kept every try and handed them all to the API at the end. A refresh token works once, so the API ended the login ([ADR-0009](0009-refresh-token-cookies-renewed-by-the-browser.md)). How should the web app behave while the API wakes up?

## Decision Drivers

* Nobody may lose a login because the server slept.
* The visitor must know why nothing happens, and must not have to press a button again.
* Nobody may believe that an SOS, a booking or a payment is on its way when it is not.
* It must work on the free plans.

## Considered Options

* The browser asks until the API is awake, and sends again only what may wait (chosen)
* The server of the web app waits and sends the call again
* Something calls the API every few minutes, so that it never sleeps
* A paid plan for the API

## Decision Outcome

Chosen option: "the browser asks until the API is awake", because only the browser can tell the visitor what is going on, and only the code of a page knows which call may wait.

* The server gives a refusal of the host its own code, `SERVER_STARTING`. It means that the API has not seen the call. An answer 502 or 504 does not mean that, and stays `BACKEND_UNREACHABLE`.
* `GET /api/awake` wakes the API up. It answers when the API does, or after 30 seconds with `SERVER_STARTING`. When the API is down and not asleep, it says `BACKEND_UNREACHABLE`, and nobody waits.
* `src/lib/api/wake.ts` asks this address for 3 minutes at most. All calls of a page share one question, because the host refuses everything when it gets too many. Meanwhile a line at the bottom of the page says that the server is starting.
* The browser also calls the address of the API once by itself, without any data. The host answers 429 to callers that ask too often, and does not wake the API up for them. The server of the web app shares its address with other apps, but the visitor does not.
* Reads, downloads, the login, the sign-up, the codes by SMS, the new password and the check of a payment wait, and are then sent again.
* Any other write is tried at once, also when the API only seems to sleep because the line is slow. When the host refuses it, the user reads that it was not sent.
* The renewal of a login first asks whether the API is awake, for 5 seconds at most. Only then does it send the refresh token.
* The welcome page and the pages before the login wake the API up as soon as they open, so a part of the minute is over before the visitor has typed a password.

### Consequences

* Good, because a page fills up by itself after the wake-up, and the user stays logged in.
* Good, because a page that only reads needs no code for it.
* Bad, because each renewal makes one more trip to the API, every 15 minutes.
* Bad, because the first visitor still waits about a minute. Only a paid plan changes that.
* Bad, because somebody who sends an SOS in that minute has to press again. The dialog says so, and has the button to call 999.
* Bad, because the driver app calls the API directly and does not have this. It shows an error, and the driver has to try again.
* Neutral, because on a paid plan the code has nothing to do and can stay.

### Confirmation

`src/lib/api/wake.test.ts` checks the waiting, the shared question and the end after 3 minutes. `src/app/api/awake/route.test.ts` checks that an API that is down is not called starting. `src/app/api/session/session-routes.test.ts` checks that a sleeping API never gets the refresh token. `src/lib/api/client.test.ts` checks that a read is sent again, and that an SOS is always tried and never sent twice. The login, the sign-up, a returning user, two open tabs, the SOS and the logout were also tried in a browser, with a program in front of the API that refuses and holds calls like Render. It is not in the repository.

## Pros and Cons of the Options

### The server of the web app waits and sends the call again

* Good, because the browser needs no code for it.
* Bad, because the visitor hears nothing for a minute.
* Bad, because several calls of one page would each wait and ask by themselves.

### Something calls the API every few minutes

* Good, because nobody waits.
* Bad, because one service that never sleeps needs nearly all of the 750 free hours that Render gives a workspace in a month. When they are used up, all free services of the workspace stop until the next month.
* Bad, because one more thing has to run somewhere, and nobody notices when it stops.

### A paid plan for the API

* Good, because nobody waits, and the nightly payment check always runs.
* Bad, because it costs money every month. It is the right choice before real people use the apps ([R-39](../02-arc42/11-risks-and-technical-debt.md)).

## More Information

Evidence: `src/lib/api/wake.ts`, `src/app/api/awake/route.ts`, `src/lib/api/backend.ts`, `src/app/api/session/refresh/route.ts`, `src/components/layout/server-starting.tsx`. First git evidence: `bb49a00` (2026-12-29). The flow is in [section 6 of arc42](../02-arc42/06-runtime-view.md#613-open-a-page-while-the-api-sleeps).
