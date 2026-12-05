# Architecture Decision Records

An ADR records one architecture decision, why it was made and what it costs. The format is Nygard style (see [adr.github.io](https://adr.github.io)). Use [template.md](template.md) for a new ADR.

Rules: never rewrite an accepted ADR. To change a decision, write a new ADR and mark the old one as superseded.

The ADRs below were reconstructed from the code on 2026-12-05. Their dates are `unknown` unless the repository shows one.

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | accepted | 2026-12-05 |
| [0002](0002-use-nextjs-app-router.md) | Use Next.js 16 with the App Router and React 19 | accepted | unknown |
| [0003](0003-backend-for-frontend-session-cookie.md) | Use a backend-for-frontend gateway with the token in an httpOnly cookie | accepted | unknown |
| [0004](0004-frontend-holds-no-business-rules.md) | The frontend holds no business rules; the backend decides | accepted | unknown |
| [0005](0005-tanstack-query-for-server-state.md) | Use TanStack Query for server state | accepted | unknown |
| [0006](0006-google-maps-with-known-places-fallback.md) | Use Google Maps for places and routes, with a known-places fallback | accepted | unknown |
