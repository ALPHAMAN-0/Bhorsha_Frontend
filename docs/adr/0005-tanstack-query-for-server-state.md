# ADR-0005: Use TanStack Query for server state

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context
The app loads lists with paging (`page` and `limit`), refreshes them after changes, and keeps the signed-in user in memory. Several pages will show the same data. The code uses TanStack Query 5 (the package listed in `package.json`). `src/app/providers.tsx` sets a 15-second stale time for queries and skips retries on 4xx errors. The hooks in `src/features/identity/hooks.ts` use query keys and invalidate lists after a change.

## Decision
We fetch and cache API data with TanStack Query hooks. Each feature has a hooks file. The default stale time is 15 seconds. A 4xx answer is not retried. Network and 5xx errors are retried twice.

## Alternatives Considered
### Alternative 1: SWR
- **Pros**: Similar model and a small API.
- **Cons**: Less help for mutations and cache invalidation in this code style.
- **Why not**: (inferred) No reason is written in the repository.

### Alternative 2: Redux Toolkit Query or a global store
- **Pros**: One store for all state.
- **Cons**: More setup. The app holds very little client-side state.
- **Why not**: (inferred) The app keeps the user in TanStack Query and the token in cookies.

### Alternative 3: Plain `fetch` in `useEffect`
- **Pros**: No library.
- **Cons**: Each page repeats the loading, error and cache code.
- **Why not**: (inferred) The client in `src/lib/api/client.ts` does the fetch, and TanStack Query handles the state.

## Consequences
### Positive
- Lists refresh after a mutation with one call to invalidate.
- `keepPreviousData` keeps a list on screen while the next page loads.

### Negative
- The team must learn query keys and invalidation rules.

### Risks
- The 15-second stale time means a list can show old data for up to 15 seconds.
