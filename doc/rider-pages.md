# Rider Pages

This document describes the pages for riders and the two pages for the office that show rides. It is for developers who maintain them.

Every number, name and time on these pages comes from the API. What the API does not send is not shown: there is no made-up driver, no guess of minutes and no phone number.

## Page map

| Page | Route | Code | What it does |
| --- | --- | --- | --- |
| Home | `/rider` | `rider-home.tsx` | Choose the pickup and where to go. It shows the places of the last trips, reports of deep water near the pickup, and invites of drivers. While a ride is on, it shows that ride instead. |
| Choose a ride | `/rider/choose` | `choose-ride.tsx` | The vehicle, and solo, shared or women only. Each has its price from the API. |
| The ride | `/rider/ride/[id]` | `rider-ride-flow.tsx` | One address for the whole ride, see [below](#the-page-of-a-ride). |
| Rides going your way | `/rider/going-your-way` | `going-your-way.tsx` | Drivers within 5 km with a free seat in the same direction. |
| SOS | `/rider/sos` | `rider-sos.tsx` | Hold the button for 1 second to send an SOS. |
| Deep water | `/rider/report-flood` | `report-flood.tsx` | Report deep water, and confirm or deny a report. |
| Safety | `/rider/safety` | `rider-safety.tsx` | The emergency contact, the permission for the location, and what protects every ride. |
| Dashboard | `/rider/dashboard` | `rider-dashboard.tsx` | Rides and spending, counted from the ride history. |
| All rides (office) | `/ops/rides` | `ops-rides-view.tsx` | Every ride, by status, 20 on a page. |
| One ride (office) | `/ops/rides/[id]` | `ops-ride.tsx` | The map, the steps with their times, the people, and what each rider paid. |

The pages of riders are in `src/features/rider/components/`, those of the office in `src/features/trips/components/`. The calls to the API are in `src/features/trips/`, `src/features/flood/` and `src/features/safety/`.

## Booking

1. The rider chooses both places on Home: by a search, a tap on the map, by dragging a pin, from the last trips, or with the location of the phone.
2. The plan is kept in the browser tab (`trip-plan.ts`), so the next page and a reload still know it. It is deleted when a driver takes the ride and when the rider logs out.
3. The map finds the road between the places. Until then the distance is a straight line. The API takes rides of 0.5 to 100 km.
4. `/rider/choose` asks the API for the price of every choice. A price is shown only when it belongs to these places and this vehicle. A vehicle that may not go there now is off, with the reason of the API.
5. "Women only" is there only when the API offers it to this rider. It costs the same as a shared ride.
6. While the page is open, it asks for the prices again every 30 seconds. "Book" sends the ride, and the API locks the price of that moment.

## The page of a ride

`logic.ts` decides which part of the ride it is. On a shared ride the rider's own seat decides, not the ride: the vehicle can be on its way to this rider while another one is already in it.

| Part | The rider sees |
| --- | --- |
| Finding a driver | Where the search stands, "Ask drivers again" when nobody took it, and "Cancel this request" |
| The driver is coming | First name, rating, number plate, the position on the map, the distance in a straight line, the pickup PIN, a chat |
| The driver is here | The same, and how long the driver still waits |
| On the trip | The way to the drop-off and the SOS. No cancel and no PIN any more |
| Another driver is wanted | After a breakdown: what happens now, and until when |
| Arrived | What to pay in cash, and stars for the driver and the co-riders. After a breakdown without another driver: that the trip ended early, and the lower price for the part they rode |
| Not driven | Why: cancelled, or the rider did not come. This also shows when a shared ride went on with others |

Changes come over the live connection. While it is down, the page asks the API every few seconds.

While the rider waits, a driver may invite them to another ride. An invite lives for seconds, so `DriverInvites` shows it on Home, on the page of the ride, on "Rides going your way" and on "Share a ride".

## Safety

- The rider checks the number plate, gets in, and only then tells the PIN. The trip cannot start without it.
- An SOS needs a press of 1 second. Letting go earlier sends nothing. It waits at most 3 seconds for the location, then it goes out without one.
- An SOS from a ride names that ride. If the API says that it is not theirs, the SOS goes out without the ride: a wrong number must not stop a call for help.
- The page says who was told and who was not, for example when there is no emergency contact.
- When the rider comes back to the page, the button is ready again. An old answer must not look like help in a new emergency.
- Somebody who cannot hold a button uses SOS at the top of every page. It asks once, and then sends.
- A report of deep water uses the location of the phone and lives 3 hours. The name of the reporter is not shown. Three people confirm it (the reporter is the first), then bikes are no longer sent through it.

## Forms

Each form has its rules in a `forms.ts` file, written with Zod Mini and loaded when somebody uses the form. `src/lib/forms/use-form.ts` does the rest: a problem is shown beside its field, the button is off while the form is sent, and a refusal of the API is shown as it is.

Next keeps the last pages in memory with everything in them. So a form that was sent, or an SOS, is put back to its start when the page is left (`src/lib/use-on-leave.ts`). What was only typed stays.

| Form | Rules | File |
| --- | --- | --- |
| Booking | Two different places, 0.5 to 100 km, a bike only for one person | `src/features/rider/forms.ts` |
| Deep water | One of three depths. The depth and the place together have at most 120 letters | `src/features/flood/forms.ts` |
| Rating | 1 to 5 stars, a comment of at most 500 letters | `src/features/trips/forms.ts` |
| Emergency contact | A name and a phone number of Bangladesh | `src/features/identity/forms.ts` |

## Dashboard

`aggregateRiderDashboard()` in `logic.ts` counts everything from `GET /rides/my`: at most the newest 500 rides, 50 in a call.

- **Rides** counts every ride. A cancelled one counts too, but costs nothing.
- **Spent** adds the locked fares of finished rides. **Average fare** divides that by their number.
- Both charts show the last 6 months in the time of Dhaka. The same numbers are there as a table.

## What the API cannot do yet

- `GET /rides` filters by one status only. So the office has no search by name or place and no list "with a case". A ride is opened by its number.
- There is no call to the driver and no shared link of a trip without an SOS.
- One seat per booking: the booking takes no number of seats.
