---
status: accepted
date: 2026-12-30
decision-makers: project maintainers
---

# Give each step of a ride its own page, and keep the planned trip in the tab

## Context and Problem Statement

A rider did everything on one page, `/rider`: choose the places and the vehicle, wait for a driver, follow the ride and read the receipt. No ride had an address of its own. The way back in the browser left the booking altogether, and a reload lost the places. The v2 design draws a screen for each step instead (R04 to R10 of the design). How should the steps of a ride be spread over pages, and how does the next page know the places?

## Decision Drivers

* The design has one screen for each step.
* A reload, the way back and a link from a list lead to the right step.
* The two places say where a person goes. They must not be in an address, which gets into histories and logs, and they must not stay on the device.
* The API decides in which step a ride is ([ADR-0004](0004-frontend-holds-no-business-rules.md)).

## Considered Options

* A page for each step, with the planned trip kept in the tab (chosen)
* One page that shows the step of the running ride, as before
* A page for each step, with the places in its address

## Decision Outcome

Chosen option: "a page for each step, with the planned trip kept in the tab", because each ride then has an address, and the places stay in one tab only.

* `/rider` takes the two places. `/rider/choose` shows the prices and books. `/rider/ride/{id}` follows one ride from the search for a driver to the receipt. `/rider/going-your-way` shows drivers who go the same way.
* `/rider/ride/{id}` knows its step only from the answer of the API (`ridePart` in `src/features/rider/logic.ts`). A shared ride is shown from the seat of this rider, not from the state of the vehicle.
* `src/features/rider/trip-plan.ts` keeps the two places and the distance in the `sessionStorage` of the tab. They are deleted when a driver has the ride, and at the logout. What is not a plan is ignored.
* A page that needs the places and finds none asks for them first.
* The SOS, the safety settings, deep water and the numbers of a rider have pages of their own as well.

### Consequences

* Good, because "My rides", an invite of a driver and a report can link to one ride.
* Good, because a reload keeps the places.
* Good, because the parts of the old page became small pages that a test can open one by one.
* Bad, because the places can be read by a script in this tab until a driver has the ride or the rider logs out.
* Bad, because Next.js keeps a page that was left, so what was sent there has to be put away ([ADR-0019](0019-put-away-what-was-sent-when-a-page-is-left.md)).

### Confirmation

`src/features/rider/__tests__/trip-plan.test.tsx` checks that every page has the same plan, also after a reload, and that the logout deletes it. `src/features/rider/__tests__/rider-booking.test.tsx` checks the way from the places to the ride, and `src/features/rider/__tests__/rider-ride.test.tsx` checks each step of a ride.

## Pros and Cons of the Options

### One page that shows the step of the running ride

* Good, because nothing has to travel between pages.
* Bad, because no ride has an address, and an old ride can be shown only in a list.
* Bad, because one page has to know every step.

### The places in the address

* Good, because a reload and a link work without any storage.
* Bad, because the places of a person get into the history of the browser and into the logs of the host.

## More Information

Evidence: `src/app/rider/`, `src/features/rider/`. First git evidence: `2b3e722` (2026-12-29) for the first page, `366e64c` (2026-12-30) for all of them with the API. The old parts of the page (`book-ride-workspace.tsx`, `book-confirm-flow.tsx`, `active-ride-panel.tsx` and `driver-card.tsx`) were deleted then. The flow is in [section 6 of arc42](../02-arc42/06-runtime-view.md#65-book-a-ride).
