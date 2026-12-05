# Architecture Decision Records

This folder records the significant technical decisions of Bhorsha_Frontend in the [MADR](https://adr.github.io/madr/) format: one file per decision, numbered, never deleted.

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [0001](0001-use-markdown-architectural-decision-records.md) | Use Markdown Architectural Decision Records | accepted | 2026-12-05 |
| [0002](0002-use-nextjs-app-router.md) | Use Next.js 16 with the App Router, React 19 and TypeScript 5 | accepted | 2026-11-21 |
| [0003](0003-backend-for-frontend-session-cookie.md) | Use a backend-for-frontend gateway with the token in an httpOnly cookie | accepted | 2026-11-21 |
| [0004](0004-frontend-holds-no-business-rules.md) | The frontend holds no business rules; the backend decides | accepted | 2026-11-21 |
| [0005](0005-tanstack-query-for-server-state.md) | Use TanStack Query for server state | accepted | 2026-11-21 |
| [0006](0006-google-maps-with-known-places-fallback.md) | Use Google Maps for places and routes, with a known-places fallback | accepted | 2026-11-21 |
| [0007](0007-feature-folders-per-backend-module.md) | Organize feature code in one folder per backend module | accepted | 2026-11-21 |

The dates are the first git evidence of each decision. ADRs 0002 to 0007 were backfilled from the code on 2026-12-05 and converted to MADR on 2026-12-06. The original reasoning was not recorded, so points marked (inferred) in them are reconstructed.

[template.md](template.md) is the blank MADR template.

## Adding a decision

1. Copy [template.md](template.md) to the next free number: `NNNN-short-title.md`.
2. Fill it in with `status: proposed` and commit it with the code change (or in the same pull request).
3. Set `status: accepted` when the change lands, and add a row to this table and to [arc42 §9](../02-arc42/09-architecture-decisions.md).
4. To change an accepted decision, write a new ADR and set the old one to `superseded by ADR-NNNN`. Do not edit the old ADR's content.
