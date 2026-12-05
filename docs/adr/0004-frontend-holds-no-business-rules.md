# ADR-0004: The frontend holds no business rules; the backend decides

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context
The platform has rules for fares, seats, roles, strikes, cases and payments. The README says that every rule lives in the NestJS API and that this app only shows it. The page guard reads the token without checking its signature, so its decisions are only a guess about the user. The comments in `src/lib/auth/roles.ts` say that the role check decides only what the UI shows.

## Decision
The frontend shows data and collects input. Every rule is enforced by the NestJS API, which checks the token and the role on each request. The frontend checks roles only to pick pages and menu items.

## Alternatives Considered
### Alternative 1: Repeat the fare rules in the frontend for instant quotes
- **Pros**: Instant price on screen.
- **Cons**: The two copies can drift apart. The booked fare could differ from the quote.
- **Why not**: (inferred) The comment on `distanceKm` in `src/lib/geo.ts` says that the backend measures distance the same way when no route distance is sent. The trip planner comment says the road distance from the map can be sent with the fare quote, so the quote and the booked fare match.

### Alternative 2: Enforce access only in the page guard
- **Pros**: One place for access rules.
- **Cons**: The guard reads an unsigned token and an unsigned display cookie. Anyone can edit those.
- **Why not**: The token signature is checked only by the backend (`src/lib/auth/token.ts`).

## Consequences
### Positive
- The rules live in one place, the backend.
- A user cannot get more access by changing the frontend.

### Negative
- Some screens must wait for the API before they show a result.
- The frontend computes distances for the trip planner. The planned fare quote may take the road distance from the browser, so part of the fare input comes from the client.

### Risks
- A missing server check would leave a hole that the frontend does not close. The frontend cannot test the backend checks.
