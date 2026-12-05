---
status: accepted
date: 2026-12-05
decision-makers: project maintainers
---

# Use Markdown Architectural Decision Records

## Context and Problem Statement

Architectural decisions in this project were not written down, so the reasons behind the current design are hard to recover. The app has several decisions that shape the code: the framework, the session design, the way server data is fetched and cached, and the maps provider. Most of them are visible only in the code and in comments. How should decisions be recorded so they stay next to the code and are easy to review?

## Decision Drivers

* A new contributor must be able to see why a choice was made and what was rejected.
* The record must change in the same commit as the code it describes.
* The format must be plain Markdown that renders on GitHub.

## Considered Options

* MADR (Markdown Architectural Decision Records) in `docs/04-adr/`
* Nygard-style ADRs
* Keep decisions in the README only
* A wiki page outside the repository
* No written records

## Decision Outcome

Chosen option: "MADR in `docs/04-adr/`", because it is plain Markdown that lives in the repository, is reviewed with the code, and has a known structure that records options and trade-offs, not only the result.

### Consequences

* Good, because every significant decision has a dated, reviewable record.
* Good, because new contributors can read why the design is the way it is.
* Bad, because each significant change needs a short extra document.

### Confirmation

A change to the architecture comes with a new ADR in the same commit (or pull request) as the code change. The [ADR index](README.md) lists every record. Reviewers check the index when they review an architecture change.

## Pros and Cons of the Options

### Keep decisions in the README only

* Good, because there is one file to read.
* Bad, because the README describes the current state. It does not keep the reasons or the rejected options.
* Bad, because the README already holds the feature list and the setup steps (inferred).

### Use a wiki or an issue tracker

* Good, because it is easy to edit and keeps discussion threads.
* Bad, because it lives outside the repository and does not change in the same commit as the code.
* Bad, because the docs-as-code rules in [docs/README.md](../README.md) ask for the docs to change with the code (inferred).

## More Information

This record replaces the 2026-12-05 Nygard-format record `0001-record-architecture-decisions.md`. The decision is the same. Its format changed to MADR on 2026-12-06. The first git evidence of the decision is the commit that added the docs set (`c643a60`, 2026-12-05). The other ADRs were backfilled from the code. See the [ADR index](README.md). MADR: https://adr.github.io/madr/
