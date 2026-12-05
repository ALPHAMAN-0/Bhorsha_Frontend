# 9. Architecture decisions

Each decision has its own file in [docs/04-adr/](../04-adr/README.md). The table lists all of them, with the sections of this document that they affect.

| ADR | Title | Status | Date | Section |
|-----|-------|--------|------|---------|
| [0001](../04-adr/0001-use-markdown-architectural-decision-records.md) | Use Markdown Architectural Decision Records | accepted | 2026-12-05 | 9 |
| [0002](../04-adr/0002-use-nextjs-app-router.md) | Use Next.js 16 with the App Router, React 19 and TypeScript 5 | accepted | 2026-11-21 | 2, 4 |
| [0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | Use a backend-for-frontend gateway with the token in an httpOnly cookie | accepted | 2026-11-21 | 4, 6, 8 |
| [0004](../04-adr/0004-frontend-holds-no-business-rules.md) | The frontend holds no business rules; the backend decides | accepted | 2026-11-21 | 4, 8 |
| [0005](../04-adr/0005-tanstack-query-for-server-state.md) | Use TanStack Query for server state | accepted | 2026-11-21 | 4, 8 |
| [0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | Use Google Maps for places and routes, with a known-places fallback | accepted | 2026-11-21 | 4, 6 |
| [0007](../04-adr/0007-feature-folders-per-backend-module.md) | Organize feature code in one folder per backend module | accepted | 2026-11-21 | 2, 4, 5 |

To add a decision, copy [template.md](../04-adr/template.md) to the next number, add a row to this table and to the ADR index. Never edit the content of an accepted ADR. Supersede it with a new one.

**Evidence:** `docs/04-adr/`
