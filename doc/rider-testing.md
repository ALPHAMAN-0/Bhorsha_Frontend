# Rider Testing

This document explains what the automated tests cover for the rider pages and
how to run them. The goal is simple: when booking, safety, dashboard, or Ops
ride code changes, a broken rule should fail a test before it reaches a rider.

## Commands

Run these from the frontend project folder:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

- `pnpm test` runs the Vitest test suite.
- `pnpm lint` checks code style and common mistakes.
- `pnpm typecheck` checks TypeScript types.
- `pnpm build` checks that the production website can be built.

All four should pass before a pull request is merged.

## Test files

| File | What it protects |
| --- | --- |
| `src/features/rider/__tests__/rider-logic.test.ts` | Dashboard aggregation, Ops filters, Ops search, pagination labels, and basic form schemas. |
| `src/features/rider/__tests__/rider-schemas.test.ts` | Booking, flood report, emergency contact, rating, payment, report, and appeal validation rules. |
| `src/features/rider/__tests__/rider-api.test.ts` | Rider API routes and request payload mapping. |
| `src/features/rider/__tests__/rider-pages.test.tsx` | Rider dashboard, Ops ride details, Safety switches, and emergency contact form behaviour. |
| `src/features/trips/__tests__/rider-flows.test.tsx` | Existing booking, active ride, sharing, and Ops ride flows. |
| `src/features/trips/__tests__/location-picker.test.tsx` | Place search and location picking behaviour. |
| `src/features/trips/__tests__/trips-api-and-types.test.ts` | Trip API helpers and ride state rules. |

## Validation rules under test

### Booking

- Solo, Shared, and Women only car bookings are accepted.
- A bike can be booked solo, but not as a shared or women-only ride.
- Pickup and drop-off cannot be the same place.
- Nearby but different places are still accepted.
- Trips shorter than 0.5 km or longer than 200 km are rejected.
- Blank place labels and impossible coordinates are rejected.
- Valid labels are trimmed before submission.

### Flood report

- Ankle deep, knee deep, and road closed are accepted.
- A note and coordinates are optional.
- Very short road names, over-long road names, and notes over 500 characters
  are rejected.
- Unknown water levels are rejected.

### Emergency contact

- Bangladeshi numbers such as `+8801712345678` are accepted.
- Local format such as `01712345678` is rejected because the backend expects
  international format.
- Short numbers, extra digits, and invalid operator prefixes are rejected.
- The error is reported on the phone field so the form can show it beside the
  input.

### Rating, payment, report, and appeal

- Star ratings must be whole numbers from 1 to 5.
- Rating chips and comments have length limits.
- Payment accepts cash and bKash only.
- A something-else problem report must include a written explanation.
- An appeal needs a positive strike number and a clear reason.

## Dashboard rules under test

The dashboard must calculate from real ride history only.

- Completed ride fares count toward spending.
- Cancelled rides do not count toward spending.
- Shared rides are counted separately.
- Average fare uses completed rides as the divisor.
- Monthly buckets place rides and spending in the correct month.
- A rider with no rides sees an empty state instead of invented numbers.
- Long ride histories load more than one API page.

## Ops rules under test

- Design filters map to the correct backend ride statuses.
- Search finds rides by route, ride number, rider, driver, and status text.
- The today filter uses the ride creation date.
- Pagination labels show the visible range and total count.
- Ride details show trip steps, fare breakdown, legal limit, people, and
  problem state.
- A failed ride load shows an error instead of invented details.

## Safety page behaviour under test

- The protection summary shows three of four safety steps done.
- Emergency contact, flood alerts, and help rows are present.
- Share every trip and Ask for trip PIN switches can be turned off and on.
- An invalid emergency contact shows an inline error and is not saved.
- A valid emergency contact is sent once and the saved state is shown only
  after the API accepts it.

## API mapping under test

The rider API helpers are tested with a mocked API client. The tests check
that each helper calls the expected route with the expected payload:

- safety summary loads from the safety route;
- emergency contact is saved with a PUT request;
- flood reports post road, water level, note, and coordinates;
- problem reports map `rideId` to the backend field `ride_id`;
- empty optional report fields are omitted;
- appeals post to the selected strike;
- payment posts to the selected ride;
- backend failures are passed through to the page instead of being hidden.

## What automated tests do not prove

Automated tests do not replace a live backend check. Before final delivery,
the booking flow still needs to be tested against the running backend for:

- login and rider session handling;
- fare quote and locked fare values;
- driver assignment and ride status changes;
- trip PIN delivery;
- shared ride seat conflicts;
- SOS delivery;
- flood report creation and expiry;
- emergency contact saving;
- Ops ride data and case state.

Map tiles, place search, current-location permission, and route drawing also
need a browser check on laptop and mobile because they depend on external map
services and device permission.

## Adding a new test

When a rider rule changes, add or update the smallest test that proves the new
rule:

1. Put pure calculation and filter rules in a logic test.
2. Put form rules in a schema test.
3. Put route and payload checks in an API test.
4. Put visible page behaviour in a component test.
5. Run `pnpm test`, `pnpm lint`, `pnpm typecheck`, and `pnpm build`.

Tests should describe rider-visible behaviour, not private implementation
details. A good test name says what the rider or support officer should see.
