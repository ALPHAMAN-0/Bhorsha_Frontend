# Bhorsha_Frontend documentation

This folder holds the architecture and requirements documentation for the Bhorsha web app. The docs describe the code as it is on 2026-12-05.

## What is where

| Folder or file | Holds |
|----------------|-------|
| [architecture/](architecture/README.md) | arc42 architecture documentation, one file per section (12 sections) |
| [adr/](adr/README.md) | Architecture Decision Records: why the key choices were made |
| [adr/template.md](adr/template.md) | Blank template for a new ADR |
| [requirements/traceability-matrix.md](requirements/traceability-matrix.md) | Requirements traceability matrix: each requirement, its design, code and test status |
| The repository `doc` folder | Existing design notes: [MapAPI.md](../doc/MapAPI.md) (Google Maps setup) and the design files. Not part of this docs set |

## Docs as code

These rules apply to every change in this repository.

- The docs live in the repository next to the code. They are Markdown files with Mermaid diagrams. Mermaid renders on GitHub.
- A change to the code that changes the architecture also changes the docs in the same pull request.
- A new architectural decision gets a new ADR in [adr/](adr/README.md). Never rewrite an accepted ADR. To change a decision, write a new ADR that supersedes the old one, and mark the old one as superseded.
- Every new requirement gets a row in the [traceability matrix](requirements/traceability-matrix.md). Every new requirement also names its design section or ADR, its code path and its tests (or says there are none).
- Repo-relative paths in the docs must exist. Check them before you open a pull request.
- Keep the docs short. A section that has nothing to say gets one line that says why it is not applicable.
