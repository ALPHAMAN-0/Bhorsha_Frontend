---
status: accepted
date: 2026-12-03
decision-makers: project maintainers
---

# Use Leaflet and OpenStreetMap maps when no Google key is set

## Context and Problem Statement

[ADR-0006](0006-google-maps-with-known-places-fallback.md) chose Google Maps, with a list of known Dhaka places when no key is set. That list has no map, no road distance and only 24 places. A Google key needs a billing account, so most copies of the app run without one (inferred). The fare depends on the distance that the app sends, so booking needs a real road distance. What should the rider see when no Google key is set?

## Decision Drivers

* Booking must work without a Google key and without a bill.
* The distance should follow the road, not a straight line.
* A rider must be able to choose a place that is not on a short list.

## Considered Options

* Google Maps with a key, and Leaflet with free public map servers without one (chosen)
* Google Maps with a key, and the list of known places without one (ADR-0006)
* Only OpenStreetMap maps

## Decision Outcome

Chosen option: "Google Maps with a key, and Leaflet with free public map servers without one", because booking then works fully without a key, and the Google code that existed stays in use.

`LocationPicker` checks `GOOGLE_MAPS_API_KEY`:

* **With a key:** Google place search (Bangladesh only), Google map and Google Routes, as in ADR-0006.
* **Without a key:** a Leaflet map with tiles from OpenStreetMap, CARTO or Esri, place search with Photon and Nominatim, place names for a pin from Nominatim, and the road from OSRM. The list of known Dhaka places is mixed into the search results and is what stays when the search servers do not answer. When OSRM does not answer, the app uses the straight line and calls the distance an estimate.

The maps for zones (`/ops/zones`) always use Leaflet. The ops live map uses Google only, and shows tables without a key.

This record supersedes ADR-0006.

### Consequences

* Good, because a rider can book without a Google key.
* Good, because there is no bill for the free servers.
* Bad, because the browser sends the places that a rider looks up, and the position of the device, to public servers that the project does not run. See [R-18 in section 11](../02-arc42/11-risks-and-technical-debt.md).
* Bad, because these servers promise no service level and have rules for their use, and the app has two map paths to maintain.
* Bad, because the two paths do not show the same things. Zones and deep water are drawn only on the Leaflet map. See [R-19](../02-arc42/11-risks-and-technical-debt.md).
* Neutral, because the choice is made from the key alone. When a key is set but Google refuses it, the app does not change to Leaflet.

### Confirmation

`src/features/trips/__tests__/trips-api-and-types.test.ts` checks the search and its fallback. `src/features/trips/__tests__/rider-flows.test.tsx` books a ride on the path without a key. The Google path has no test and was not tried with a real key.

## Pros and Cons of the Options

### Google Maps with a key, and the list of known places without one

* Good, because nothing is sent to other servers without a key.
* Bad, because there is no map and no road distance without a key.
* Bad, because only the places on the list can be chosen.

### Only OpenStreetMap maps

* Good, because there is one path to maintain and no key.
* Bad, because the public servers are not made for the load of a real service (inferred).

## More Information

Evidence: `src/features/trips/components/location-picker.tsx`, `src/features/trips/components/dhaka-map.tsx`, `src/features/trips/geocoding.ts`, `src/features/zones/components/zone-map.tsx`, `src/features/realtime/components/live-console.tsx`. First git evidence: `936c41b`, `e94bfed` and `161c5cb` (2026-12-03). Written on 2026-12-24 from the code. The original reasoning was not recorded; points marked (inferred) are reconstructed.
