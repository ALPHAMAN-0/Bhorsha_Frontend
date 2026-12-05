# ADR-0001: Record architecture decisions

**Date**: 2026-12-05
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown; the date above is the day this record was written.

## Context
The app has several decisions that shape the code: the framework, the session design, the way state is fetched and the maps provider. Most of them are visible only in the code and in comments. A new contributor cannot see why they were made or what was rejected. The repository has no decision log before this one. The existing `doc/` folder holds design notes and a setup guide, not decisions.

## Decision
We record architecture decisions as ADRs in `docs/adr/`, one file per decision, in the Nygard format of [template.md](template.md). An accepted ADR is never rewritten. A change of direction gets a new ADR that supersedes the old one.

## Alternatives Considered
### Alternative 1: Keep decisions in the README only
- **Pros**: One file to read. Nothing new to maintain.
- **Cons**: The README describes the current state. It does not keep the reasons or the rejected options.
- **Why not**: The README already holds the feature list and the setup steps. It has no room for each decision's history (inferred).

### Alternative 2: Use a wiki or an issue tracker
- **Pros**: Easy to edit. Discussion threads are kept.
- **Cons**: Lives outside the repository. Does not change in the same pull request as the code.
- **Why not**: The docs-as-code rules require the docs to change with the code (inferred).

## Consequences
### Positive
- Reviewers can check a decision in the same pull request that changes the code.
- The reasons for the main choices are kept in one place.

### Negative
- Each new decision needs a short written record.

### Risks
- Records can go stale if contributors skip them. The rules in [docs/README.md](../README.md) ask for a new ADR with each new decision.
