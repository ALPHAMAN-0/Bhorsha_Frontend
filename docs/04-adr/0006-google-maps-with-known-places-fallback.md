---
status: superseded by ADR-0008
date: 2026-11-21
decision-makers: project maintainers
---

# Use Google Maps for places and routes, with a known-places fallback

## Context and Problem Statement

Riders and drivers need to pick a pickup and a drop-off, and to see the road between them. The `src/lib/geo.ts` comment says that the course release has no maps or geocoding, and that Barikoi and OSRM are out of scope. The setup notes in [MapAPI.md](../../doc/MapAPI.md) describe the Google Maps key and the APIs to enable. Which map and place services should the app use, and what should work without them?

## Decision Drivers

* Riders and drivers need real road distance and driving time.
* Google requests are billed, so calls must be limited.
* The trip pickers must still work when no map key is set.

## Considered Options

* Google Maps for the map, the Places API (New) search box and the Routes API, with a known Dhaka places list as the fallback (chosen)
* Barikoi and OSRM
* OpenStreetMap with a map library such as Leaflet
* No map, known places only

## Decision Outcome

Chosen option: "Google Maps, with a known-places fallback", because it provides the place search (limited to Bangladesh) and the road route that the trip planner shows. The app also keeps a list of known Dhaka places and the device location, so the trip pickers still work without Google.

We load the map, the Places API (New) search box and the Routes API through Google, using the vis.gl React Google Maps library. The app also keeps a list of known Dhaka places and the device location, so the trip pickers still work without Google.

### Consequences

* Good, because the trip planner shows real road distance and driving time.
* Good, because place search is limited to Bangladesh (`includedRegionCodes: ['bd']`).
* Bad, because each Google request is billed. The route request runs only when a coordinate changes.
* Bad, because the key must be restricted in Google Cloud to the app's origin and to the three APIs. The restrictions are outside the repository.

### Confirmation

`src/features/geo/config.ts` reads the key from `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, and `src/features/geo/components/route-line.tsx` runs the route request only when a coordinate changes. `src/lib/geo.ts` holds the fallback list.

## Pros and Cons of the Options

### Barikoi and OSRM

* Good, because they are local services for Bangladesh.
* Bad, because they are out of scope for this release, as the code comment says.
* Neutral, because the code names them and says they are out of scope (see the comment in `src/lib/geo.ts`).

### OpenStreetMap with a map library such as Leaflet

* Good, because there is no billing and the data is open.
* Bad, because routing and place search need other services.
* Neutral, because the repository does not mention this option (inferred: this is why it was not chosen).

### No map, known places only

* Good, because there is no key and no billing.
* Bad, because there is no road distance and no map for the user.
* Neutral, because the fallback in `src/lib/geo.ts` covers this case. The Google path adds the road route.

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `src/features/geo/` (first added in `ecc0c2b`, 2026-11-21), `src/features/geo/config.ts`, `src/lib/geo.ts` (`fae7d1f`, 2026-11-21), `doc/MapAPI.md`, `.env.example`. The original reasoning was not recorded; points marked (inferred) are reconstructed. The maps work is still in progress. The Google key is public by design, because `NEXT_PUBLIC_` values are built into the browser code. Its risk is in [R-08 of section 11](../02-arc42/11-risks-and-technical-debt.md).
