# Rider Testing

This document says what the automatic tests of the rider pages check, and what they do not. When the code of a booking, a ride or the dashboard changes, a broken rule should fail a test before it reaches a rider.

## Commands

```bash
pnpm test        # all tests
pnpm lint
pnpm typecheck
pnpm build
```

All four must pass before a pull request is merged. GitHub runs them for every push. One file alone: `pnpm exec vitest run src/features/rider/__tests__/rider-ride.test.tsx`.

## Test files

| File | What it checks |
| --- | --- |
| `src/features/rider/__tests__/rider-logic.test.ts` | Which part of a ride it is, the ideas for places, the numbers of the dashboard |
| `src/features/rider/__tests__/rider-forms.test.ts` | The rules of the booking, the report of deep water and the rating |
| `src/features/rider/__tests__/trip-plan.test.tsx` | The plan stays after a reload, and bad data in the browser is ignored |
| `src/features/rider/__tests__/rider-booking.test.tsx` | Home and "Choose a ride": places, prices, the booking, a vehicle that may not go there, a refusal |
| `src/features/rider/__tests__/rider-ride.test.tsx` | The page of a ride, from the search to the rating, also shared, cancelled and not found |
| `src/features/rider/__tests__/rider-pages.test.tsx` | Dashboard, safety, SOS, deep water, rides going your way |
| `src/features/trips/__tests__/ops-rides.test.tsx` | The list of the office with its filter and pages, and one ride |
| `src/features/trips/__tests__/filters.test.ts` | The filter in the address of the office list |
| `src/features/trips/__tests__/rider-flows.test.tsx` | Invites of drivers, the share page, the ride history |
| `src/features/trips/__tests__/location-picker.test.tsx` | Search, map and pins |
| `src/features/safety/components/sos-button.test.tsx` | The SOS in the header |
| `src/lib/use-on-leave.test.tsx` | A page that was left and is opened again |

The rides, prices and invites in the tests come from `src/features/trips/__tests__/make-ride.ts`, so that every test uses the same shape as the API. `showKept` in `src/lib/__tests__/kept-page.tsx` shows a page the way Next keeps it: a test can leave it and come back.

## Rules that must stay

- A price is never shown for another trip or another vehicle.
- No driver, PIN or position is shown that the API did not send.
- After the pickup there is no cancel and no PIN.
- A rider who was not in the vehicle is never asked to pay or to rate.
- A sent booking, report or SOS is not there again when the rider comes back to the page.
- An SOS is not sent when the finger lets go too early. It is sent without a location, and also when the ride number is wrong.
- A place in the browser's memory from an earlier rider is gone after a logout.
- An error of the API is shown as an error, never as an empty list.

## Writing a new test

1. A rule that only calculates goes into `rider-logic.test.ts`, a rule of a form into `rider-forms.test.ts`.
2. What the rider sees goes into the test of that page. Look for texts and buttons, as a rider does.
3. Replace the API (`vi.mock('@/features/trips/api')`), the map and the place search. No test may call a real service.

## What the tests do not prove

They replace the API with fixed answers. Before a release, try one whole trip with a running API, with a rider in the web app and a driver in the driver app: log in, book, accept, message, arrive, a wrong PIN and the right one, SOS, finish, rate. Look at the maps too, because the pictures, the place search and the road come from other services.
