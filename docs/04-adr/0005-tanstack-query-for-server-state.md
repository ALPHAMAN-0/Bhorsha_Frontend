---
status: accepted
date: 2026-11-21
decision-makers: project maintainers
---

# Use TanStack Query for server state

## Context and Problem Statement

The app loads lists with paging (`page` and `limit`), refreshes them after changes, and keeps the signed-in user in memory. Several pages will show the same data. How should the browser fetch, cache and refresh API data?

## Decision Drivers

* Lists must refresh after a change without repeated code on each page.
* Several pages share the same data.
* Failed calls must be retried only when a retry can help.

## Considered Options

* TanStack Query 5 hooks, one hooks file per feature (chosen)
* SWR
* Redux Toolkit Query or a global store
* Plain `fetch` in `useEffect`

## Decision Outcome

Chosen option: "TanStack Query 5 hooks", because the app needs cache keys, invalidation after a change and kept data while the next page loads, and the library provides them. `src/app/providers.tsx` sets a 15-second stale time and skips retries on 4xx errors. The hooks in `src/features/identity/hooks.ts` use query keys and invalidate lists after a change.

We fetch and cache API data with TanStack Query hooks. Each feature has a hooks file. The default stale time is 15 seconds. A 4xx answer is not retried. Network and 5xx errors are retried twice.

### Consequences

* Good, because lists refresh after a mutation with one call to invalidate.
* Good, because `keepPreviousData` keeps a list on screen while the next page loads.
* Bad, because the team must learn query keys and invalidation rules.
* Bad, because the 15-second stale time means a list can show old data for up to 15 seconds.

### Confirmation

`src/app/providers.tsx` holds the defaults. Each feature hooks file (for example `src/features/identity/hooks.ts`) builds its keys from one `*Keys` object. `package.json` lists `@tanstack/react-query`.

## Pros and Cons of the Options

### SWR

* Good, because it has a similar model and a small API.
* Bad, because it gives less help with mutations and cache invalidation in this code style (inferred).

### Redux Toolkit Query or a global store

* Good, because one store holds all state.
* Bad, because it needs more setup. The app holds very little client-side state.
* Neutral, because the app keeps the user in TanStack Query and the token in cookies (inferred: this is why the option was not chosen).

### Plain `fetch` in `useEffect`

* Good, because it needs no library.
* Bad, because each page repeats the loading, error and cache code.
* Neutral, because the client in `src/lib/api/client.ts` does the fetch, and TanStack Query handles the state (inferred: this is why the option was not chosen).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `src/app/providers.tsx`, `src/features/identity/hooks.ts`, `src/lib/api/client.ts`, `package.json`. The first git evidence is the commit that added these files (`fae7d1f`, 2026-11-21). The original reasoning was not recorded; points marked (inferred) are reconstructed. The quality numbers for this decision are in [section 10](../02-arc42/10-quality-requirements.md) (QS-04 to QS-06).
