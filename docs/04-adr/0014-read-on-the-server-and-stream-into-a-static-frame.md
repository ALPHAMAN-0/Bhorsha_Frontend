---
status: accepted
date: 2026-12-29
decision-makers: project maintainers
---

# Read the data of a page on the server and stream it into a static frame

## Context and Problem Statement

Until now every page was a static frame, and the browser read all data. It first loaded the page, then the code, and only then asked the API. On a slow phone line (150 ms, 1.6 Mbit/s) the first row of a list was on the screen after 2.1 to 2.4 seconds. Next.js 16 can send the frame at once and let the server fill in the rest. How should a page get its data?

## Decision Drivers

* The first data must be there early, also on a slow phone line.
* A slow answer must not hold back the rest of the page. The API sleeps on its free host, and needs about a minute to wake up.
* The token stays in httpOnly cookies, and only the browser can renew it, because a refresh token works once ([ADR-0009](0009-refresh-token-cookies-renewed-by-the-browser.md)).
* TanStack Query stays the one place for data in the browser ([ADR-0005](0005-tanstack-query-for-server-state.md)).
* Other parts of the app must be able to use it with a few lines.

## Considered Options

* The server reads with the same definitions as the browser, streams each part, and hands the answers to TanStack Query (chosen)
* The browser reads everything, as before
* Server Components read and show the data, without TanStack Query
* The server keeps answers for the next visitor (`use cache`, or pages that are made again after some time)

## Decision Outcome

Chosen option: "the server reads with the same definitions as the browser", because the data comes with the page, and nothing else has to change: filters, paging, reading again and live updates work as before.

* A feature lists what it reads in `reads.ts`. Each entry has the query key and the call.
* A page puts a part into `<Suspense>` and `<Prefetch reads={…}>`. The server asks the API with the token from the cookie, and streams the part when the answer is there. It waits 8 seconds at most.
* The component calls `useRead` with the same entry. The answer of the server is in the TanStack Query cache before the component is drawn.
* What the server cannot read is left out, and the browser reads it as before.
* Data that only the browser can know stays there: the position of the device, maps, and live events.

The list of all pages with the reason for each one, the example code and the measurements are in [Rendering and speed](../parts/rendering-and-speed.md).

### Consequences

* Good, because the first data is on the screen after 0.8 seconds on the slow line.
* Good, because the menu and the name of the user are right from the first moment, without a request.
* Good, because a sleeping API costs nothing extra: the frame is there, and the browser goes on as before.
* Good, because the address and the key of a call are written once.
* Bad, because the server and the browser both draw the page. What depends on the clock must take its time from `useNow`, or React finds two different texts.
* Bad, because a `reads.ts` file must not import code that is only for the browser. The build says so, but the reason is not obvious.
* Neutral, because the app needs a running server. It needs one for the login anyway.

### Confirmation

`src/lib/api/server-data.test.tsx` checks that an answer of the server is used, and that a newer one in the browser is kept. `pnpm build` prints `◐` for the pages that use this way. In review: a page that shows data of the API has a `reads.ts` entry, or its reason to read in the browser is on the page about rendering.

## Pros and Cons of the Options

### The browser reads everything

* Good, because there is one place that asks the API.
* Bad, because the first data waits for the page, the code and one more trip to the server.

### Server Components without TanStack Query

* Good, because these parts send no code to the browser.
* Bad, because the lists read again on a timer, after a change and after a live event. That needs the data in the browser.
* Bad, because every list would have to be written again.

### The server keeps answers for the next visitor

* Good, because the API would be asked less often.
* Bad, because nearly every answer belongs to one person. A mistake in the key would show it to somebody else.
* Bad, because rides, offers and SOS alerts are old after seconds.

## More Information

Evidence: `src/lib/api/read.ts`, `src/lib/api/prefetch.tsx`, `src/lib/api/server-data.tsx`, `src/lib/api/use-read.ts`, `src/app/ops/`, `src/app/account/page.tsx`, `next.config.ts`. First git evidence: `ffca878` (2026-12-29).

TanStack's own `HydrationBoundary` was tried first. When another part of the page has already asked for the same data, it hands the answer over only after the page is drawn. React then finds a difference between the two versions of the page. `ServerData` hands it over while drawing.
