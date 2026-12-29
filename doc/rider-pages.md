# Rider Pages

This document describes the rider-facing pages and the two operations pages
for rides. It is a guide for developers who need to maintain these screens or
connect them to the backend.

## Page map

| Page | Route | Purpose |
| --- | --- | --- |
| Home | `/rider` | Choose pickup and drop-off, search places, and see saved places and flood alerts. |
| Choose ride | `/rider/choose` | Compare Solo, Shared, and Women only options and confirm the fare. |
| Finding driver | `/rider/ride/[id]` | Show the request while nearby checked drivers are being asked. |
| Driver on the way | `/rider/ride/[id]` | Show arrival time, meeting point, trip PIN, driver, and vehicle plate. |
| On trip | `/rider/ride/[id]` | Show progress, live trip sharing state, and the SOS action. |
| Trip complete | `/rider/ride/[id]` | Show the cash fare, collect a star rating, and offer problem reporting. |
| Rides going your way | `/rider/going-your-way` | Show shared rides that can reduce the rider fare without changing the drop-off. |
| SOS hold | `/rider/sos` | Send an SOS after the rider keeps holding the button. |
| Report flood | `/rider/report-flood` | Report a flooded road and how deep the water is. |
| Safety | `/rider/safety` | Show emergency contact and safety preferences. |
| Rider dashboard | `/rider/dashboard` | Show ride totals, spending, and monthly charts from ride history. |
| Ops rides | `/ops/rides` | Search and filter rides for the support team. |
| Ops ride details | `/ops/rides/[id]` | Show trip steps, fare, people, and problem state for one ride. |

The ride page is state-driven. The same route shows Finding driver, Driver on
the way, On trip, or Trip complete according to the ride status returned by
the backend. This keeps one stable address for a ride while its state changes.

## Booking flow

1. The rider chooses pickup and drop-off on Home.
2. Pickup and drop-off can be selected by searching for a place, tapping the
   map, dragging a pin, swapping the two places, or using current location.
3. Choose ride shows the route distance, estimated time, and the Solo, Shared,
   and Women only fares.
4. The fare shown before booking is the fare locked for the trip. The design
   does not add surge pricing.
5. Booking creates the ride through the backend. The frontend must not show a
   driver, PIN, or completed state unless the backend returns that state.
6. The rider checks the vehicle plate before giving the trip PIN to the
   driver.
7. Trip complete shows the amount to pay the driver and then asks for a
   rating.

## Shared rides

Rides going your way lists shared rides travelling in a similar direction.
Joining another rider can reduce the fare, but it must not change the rider's
own drop-off. If a seat is taken before the join request is accepted, the
backend conflict response must be shown to the rider instead of a false
success message.

## Safety behaviour

- The trip PIN helps the rider confirm that the correct car has arrived.
- Share trip lets a trusted person follow the ride.
- SOS requires a deliberate press and hold. Letting go before the hold
  finishes cancels the action.
- Report flood asks where the water is and whether it is ankle deep, knee
  deep, or the road is closed.
- A flood report is shown on the map for two hours in the design. The backend
  remains responsible for expiry, so old reports do not stay on Home forever.
- The rider name is not shown with a flood report.

## Forms and validation

Rider forms use Zod schemas from `src/features/rider/schemas.ts`.

- Booking validation rejects the same pickup and drop-off, trips that are too
  short or too long, and shared bike rides.
- Flood validation requires a road name and one of the three water levels.
- Emergency contact validation requires a Bangladeshi mobile number in
  international format, for example `+8801712345678`.
- Rating validation accepts only whole star scores from 1 to 5.
- Appeal validation requires a positive strike number and a clear reason.

Validation errors belong beside the field that needs attention. Submit buttons
stay disabled while a request is being sent so the same form is not submitted
twice. Backend field errors and conflict responses must be shown as real
errors; the frontend must not replace them with a success state.

## Dashboard data

The Rider dashboard reads the rider's own ride history. It does not use sample
numbers.

- Total rides counts every ride returned for the rider.
- Completed rides counts finished rides.
- Total spending adds locked fares from completed rides only.
- Average fare divides total spending by completed rides.
- Rides per month and Spending per month cover the last six months.
- Cancelled rides do not add spending.

The aggregation rules live in `src/features/rider/logic.ts` so they can be
tested without rendering the page.

## Ops rides

Ops rides is for the support team. It lists rides with route, rider, driver,
fare, and status. Search matches the loaded rides by ride number, route,
rider, driver, status, vehicle, and shared or solo type. Filters separate live,
completed, cancelled, and case-related work.

Ops ride details shows:

- the trip timeline from booking to drop-off;
- the fare breakdown and legal limit;
- rider and driver information;
- whether a case has already been opened.

The fare shown in Ops must match the fare locked at booking.

## Backend connection notes

Most ride data comes through the existing trips API. A small number of rider
routes are isolated in `src/features/rider/api.ts` so the backend team can
confirm or rename them in one place:

- flood reports;
- emergency contact;
- safety summary;
- problem reports;
- strike appeals;
- ride payment.

Until those routes are confirmed against the running backend, their forms must
surface the real API response. A failed request is shown as a failure, never
as a saved report or saved contact.

## Responsive layout

The design boards are phone-shaped, but Bhorsha Ride is a website.

- On laptop and desktop, pages use the full display width with a consistent
  header, side padding, cards, buttons, and map-plus-panel layout where a map
  is needed.
- On mobile, content becomes one column and the rider bottom navigation is
  shown on the pages where the design includes it.
- Button position, heading style, card radius, and spacing stay consistent
  from page to page so no screen looks unrelated to the others.
