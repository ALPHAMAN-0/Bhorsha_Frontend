# 9. Architecture decisions

Each decision has its own file in [docs/adr/](../adr/README.md). The ADRs were reconstructed from the code on 2026-12-05. Their dates are `unknown` unless the repository shows one.

| ADR | Title | Status | Date | Section |
|-----|-------|--------|------|---------|
| [0001](../adr/0001-record-architecture-decisions.md) | Record architecture decisions | accepted | 2026-12-05 | 9 |
| [0002](../adr/0002-use-nextjs-app-router.md) | Use Next.js 16 with the App Router and React 19 | accepted | unknown | 4 |
| [0003](../adr/0003-backend-for-frontend-session-cookie.md) | Use a backend-for-frontend gateway with the token in an httpOnly cookie | accepted | unknown | 4, 6, 8 |
| [0004](../adr/0004-frontend-holds-no-business-rules.md) | The frontend holds no business rules; the backend decides | accepted | unknown | 4, 8 |
| [0005](../adr/0005-tanstack-query-for-server-state.md) | Use TanStack Query for server state | accepted | unknown | 4, 8 |
| [0006](../adr/0006-google-maps-with-known-places-fallback.md) | Use Google Maps for places and routes, with a known-places fallback | accepted | unknown | 4, 6 |

To add a decision, copy [template.md](../adr/template.md) to the next number, add a row here and a row in the ADR index. Never edit an accepted ADR. Supersede it with a new one.
