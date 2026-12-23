---
status: accepted
date: 2026-12-08
decision-makers: project maintainers
---

# Organize feature code in one folder per subject

## Context and Problem Statement

[ADR-0007](0007-feature-folders-per-backend-module.md) asked for one folder per backend module, with the same names. The ops console does not fit that rule. The backend module `trust` holds cases, strikes, appeals and suspensions. Its module `identity` holds logins, users and driver checks. The SOS list of an officer and the SOS button of a rider use the same backend module, but they share no component. How should the feature folders be cut now?

## Decision Drivers

* A contributor should find the code of a page by the name of its subject.
* Several people work on the app at the same time, each in their own folders.
* `src/app/` should still hold routes only.

## Considered Options

* One folder per subject that a user sees (chosen)
* One folder per backend module (ADR-0007)
* One folder per role: rider, driver and ops

## Decision Outcome

Chosen option: "One folder per subject that a user sees", because the pages are built and changed by subject. The rest of ADR-0007 stays: `src/app/` holds routes, `src/lib/` holds shared helpers, `src/components/` holds parts without a subject, and a feature has `api.ts`, `hooks.ts`, `types.ts` and `components/` where it needs them.

The API paths in each `api.ts` show the way to the backend. The table in [section 5 of arc42](../02-arc42/05-building-block-view.md) lists the backend module for each folder.

This record supersedes ADR-0007.

### Consequences

* Good, because a page and its folder have the same name in most cases, for example `/ops/cases` and `src/features/cases/`.
* Good, because the folders stay small.
* Bad, because the name no longer says which backend module answers.
* Bad, because features import from each other. `safety`, `account` and `flood` use code from `trips`, for example. No check limits this.

### Confirmation

The folders under `src/features/` follow the rule. Reviewers check that a new page has only a few lines in `src/app/` and that its code is in a feature folder. No automated check exists.

## Pros and Cons of the Options

### One folder per backend module

* Good, because the API contract and the folder have the same name.
* Bad, because one folder would hold pages that have nothing to do with each other.

### One folder per role

* Good, because each page has one clear place.
* Bad, because rides, payments and cases are used by more than one role.

## More Information

Evidence: `src/features/`, and the README section "Project Structure", which says "one folder per subject". The first folder with a name that differs from its backend module is `src/features/cases/` (`83aacf8`, 2026-12-08), apart from `src/features/geo/`, which has no backend module. Written on 2026-12-24 from the code. The original reasoning was not recorded, so the drivers and the reasons are (inferred).
