---
status: superseded by ADR-0013
date: 2026-11-21
decision-makers: project maintainers
---

# Organize feature code in one folder per backend module

## Context and Problem Statement

The app has several areas (identity, safety, fleet, ledger, geo) and one backend API that is split into modules. Each area has API calls, hooks, types and components. Where should that code live, so that a reader can find it and so that it follows the API?

## Decision Drivers

* A contributor should find the code for one backend module in one place.
* The frontend module names should match the backend modules, so that the API contract is easy to follow.
* `src/app/` should hold routes only.

## Considered Options

* One folder per backend module under `src/features/`, with `api.ts`, `hooks.ts` and `types.ts` where needed (chosen)
* Layer folders for the whole app, such as one top-level `api/`, one `hooks/` and one `components/`
* One flat `components/` folder with no feature grouping

## Decision Outcome

Chosen option: "one folder per backend module under `src/features/`", because a reader can find everything for one backend module in one place, and the names match the backend's modules. The README states the convention. `src/app/` holds only routes. Feature code lives in `src/features/`, and shared helpers live in `src/lib/`. Components that are not tied to a feature live in `src/components/`.

### Consequences

* Good, because a new backend module is added as a new folder, with the same file names as the others.
* Good, because the file headers say which backend module each file mirrors (for example `src/features/ledger/api.ts`).
* Bad, because the folder names must be kept in step with the backend's modules by hand. No check does this.
* Bad, because the folder files are not all the same. The safety module has no `types.ts`, and the fleet module has only `types.ts`. The convention says "where needed".

### Confirmation

The folders under `src/features/` (`identity`, `safety`, `fleet`, `ledger`, `geo`) follow the convention. The quality scenario QS-09 in [section 10](../02-arc42/10-quality-requirements.md) describes the check. No automated check exists.

## Pros and Cons of the Options

### Layer folders for the whole app

* Good, because each layer is in one place.
* Bad, because one backend module is spread across several top-level folders (inferred).

### One flat `components/` folder

* Good, because there is no folder structure to learn.
* Bad, because the components of one area are mixed with the others, and the link to the backend module is lost (inferred).

## More Information

Added on 2026-12-06 as a new record, not part of the 2026-12-05 docs set. The layout is a structural decision that the code and the README both show, so it was recorded from the code. Evidence: `src/features/` (first added in `fae7d1f`, 2026-11-21), `src/features/identity/api.ts`, `src/features/ledger/api.ts`, `src/features/fleet/types.ts`, the README section "Project Structure". The original reasoning was not recorded; points marked (inferred) are reconstructed.
