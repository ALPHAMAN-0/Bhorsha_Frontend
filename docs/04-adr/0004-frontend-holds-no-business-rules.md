---
status: accepted
date: 2026-11-21
decision-makers: project maintainers
---

# The frontend holds no business rules; the backend decides

## Context and Problem Statement

The platform has rules for fares, seats, roles, strikes, cases and payments. The README says that every rule lives in the NestJS API and that this app only shows it. The page guard reads the token without checking its signature, so its decisions are only a guess about the user. Where should the rules be enforced?

## Decision Drivers

* One source of truth for each rule.
* A user must not gain access by changing the frontend.
* The quote a rider sees must match the fare that is booked.

## Considered Options

* The backend enforces every rule, and the frontend shows data and checks roles only to pick pages and menus (chosen)
* Repeat the fare rules in the frontend for instant quotes
* Enforce access only in the page guard

## Decision Outcome

Chosen option: "the backend enforces every rule", because the backend checks the token and the role on each request, and a second copy of the rules in the frontend could drift apart.

The frontend shows data and collects input. Every rule is enforced by the NestJS API, which checks the token and the role on each request. The frontend checks roles only to pick pages and menu items. The comments in `src/lib/auth/roles.ts` say that the role check decides only what the UI shows.

### Consequences

* Good, because the rules live in one place, the backend.
* Good, because a user cannot get more access by changing the frontend.
* Bad, because some screens must wait for the API before they show a result.
* Bad, because the frontend computes the straight-line and road distances for the trip planner. A planned fare quote may send the road distance from the browser, so part of the fare input would come from the client.

### Confirmation

`src/proxy.ts` and `src/lib/auth/roles.ts` only route pages. `src/lib/auth/token.ts` says that only the backend checks the signature. A reviewer checks that a new rule goes into the API, and that the frontend only reads its result.

## Pros and Cons of the Options

### Repeat the fare rules in the frontend

* Good, because the price appears on screen at once.
* Bad, because the two copies can drift apart, and the booked fare could differ from the quote.
* Neutral, because the comment on `distanceKm` in `src/lib/geo.ts` says that the backend measures distance the same way when no route distance is sent (inferred: this is the reason the option was not chosen).

### Enforce access only in the page guard

* Good, because access rules live in one place.
* Bad, because the guard reads an unsigned token and an unsigned display cookie. Anyone can edit those.
* Bad, because only the backend checks the token signature (`src/lib/auth/token.ts`).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `src/proxy.ts`, `src/lib/auth/roles.ts`, `src/lib/auth/token.ts`, `src/lib/geo.ts`, `src/features/geo/components/trip-planner.tsx`. The first git evidence is the commit that added these files (`fae7d1f`, 2026-11-21). The original reasoning was not recorded; points marked (inferred) are reconstructed. The gap that a missing server check would leave is in [section 11](../02-arc42/11-risks-and-technical-debt.md) (R-05).
