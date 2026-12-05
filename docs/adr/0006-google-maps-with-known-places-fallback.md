# ADR-0006: Use Google Maps for places and routes, with a known-places fallback

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown. The maps work is still in progress.

## Context
Riders and drivers need to pick a pickup and a drop-off, and to see the road between them. The `src/lib/geo.ts` comment says that the course release has no maps or geocoding, and that Barikoi and OSRM are out of scope. The setup notes in [MapAPI.md](../../doc/MapAPI.md) describe the Google Maps key and the APIs to enable. The map code only runs behind a browser key. The Google key is public by design, because `NEXT_PUBLIC_` values are built into the browser code.

## Decision
We load the map, the Places API (New) search box and the Routes API through Google, using the vis.gl React Google Maps library. The app also keeps a list of known Dhaka places and the device location, so the trip pickers still work without Google.

## Alternatives Considered
### Alternative 1: Barikoi and OSRM
- **Pros**: Local services for Bangladesh. The code names them.
- **Cons**: Out of scope for this release, as the code says.
- **Why not**: Stated in the comment in `src/lib/geo.ts`.

### Alternative 2: OpenStreetMap with a map library such as Leaflet
- **Pros**: No billing. Open data.
- **Cons**: Routing and place search need other services.
- **Why not**: (inferred) Not mentioned in the repository.

### Alternative 3: No map, known places only
- **Pros**: No key and no billing.
- **Cons**: No road distance and no map for the user.
- **Why not**: The fallback in `src/lib/geo.ts` covers this case. The Google path adds the road route.

## Consequences
### Positive
- Real road distance and driving time in the trip planner.
- Place search is limited to Bangladesh (`includedRegionCodes: ['bd']`).

### Negative
- Each Google request is billed. The route request runs only when a coordinate changes.
- The key must be restricted in Google Cloud to the app's origin and to the three APIs. The restrictions are outside the repository.

### Risks
- If Places API (New) or Routes API is not enabled, the request fails. The code logs the error and shows "No route found" in the trip card.
- The map check page is visible on a dev server. It answers 404 in production.
