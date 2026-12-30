# 9. Architecture decisions

Each decision has its own file in [docs/04-adr/](../04-adr/README.md). The table lists all of them, with the sections of this document that they affect.

| ADR | Title | Status | Date | Section |
|-----|-------|--------|------|---------|
| [0001](../04-adr/0001-use-markdown-architectural-decision-records.md) | Use Markdown Architectural Decision Records | accepted | 2026-12-05 | 9 |
| [0002](../04-adr/0002-use-nextjs-app-router.md) | Use Next.js 16 with the App Router, React 19 and TypeScript 5 | accepted | 2026-11-21 | 2, 4 |
| [0003](../04-adr/0003-backend-for-frontend-session-cookie.md) | Use a backend-for-frontend gateway with the token in an httpOnly cookie | superseded by ADR-0009 | 2026-11-21 | 4, 6, 8 |
| [0004](../04-adr/0004-frontend-holds-no-business-rules.md) | The frontend holds no business rules; the backend decides | accepted | 2026-11-21 | 4, 8 |
| [0005](../04-adr/0005-tanstack-query-for-server-state.md) | Use TanStack Query for server state | accepted | 2026-11-21 | 4, 8 |
| [0006](../04-adr/0006-google-maps-with-known-places-fallback.md) | Use Google Maps for places and routes, with a known-places fallback | superseded by ADR-0008 | 2026-11-21 | 4, 6 |
| [0007](../04-adr/0007-feature-folders-per-backend-module.md) | Organize feature code in one folder per backend module | superseded by ADR-0013 | 2026-11-21 | 2, 4, 5 |
| [0008](../04-adr/0008-openstreetmap-maps-without-a-google-key.md) | Use Leaflet and OpenStreetMap maps when no Google key is set | accepted | 2026-12-03 | 3, 4, 6 |
| [0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md) | Keep the access and the refresh token in httpOnly cookies, and renew the login from the browser | accepted | 2026-12-24 | 4, 6, 8 |
| [0010](../04-adr/0010-live-socket-with-one-time-tickets.md) | Connect the browser to the API's sockets with a one-time ticket | accepted | 2026-12-08 | 3, 6, 8 |
| [0011](../04-adr/0011-offline-page-only-in-the-service-worker.md) | The service worker keeps only an offline page | accepted | 2026-12-24 | 4, 8 |
| [0012](../04-adr/0012-idempotency-key-with-every-write.md) | Send an idempotency key with every write | accepted | 2026-12-23 | 8 |
| [0013](../04-adr/0013-feature-folders-by-subject.md) | Organize feature code in one folder per subject | accepted | 2026-12-08 | 2, 4, 5 |
| [0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md) | Read the data of a page on the server and stream it into a static frame | accepted | 2026-12-29 | 4, 6, 8, 10 |
| [0015](../04-adr/0015-check-forms-with-zod-mini.md) | Check forms with Zod Mini, and load the rules when a form is used | accepted | 2026-12-29 | 4, 8 |
| [0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md) | Let the browser wait for a sleeping API, and send again only what may wait | accepted | 2026-12-29 | 4, 6, 8 |
| [0017](../04-adr/0017-ship-the-web-app-as-a-container-image-too.md) | Ship the web app also as a container image, built and started by the workflow | accepted | 2026-12-30 | 4, 7 |
| [0018](../04-adr/0018-a-page-for-each-step-of-a-ride.md) | Give each step of a ride its own page, and keep the planned trip in the tab | accepted | 2026-12-30 | 4, 5, 6 |
| [0019](../04-adr/0019-put-away-what-was-sent-when-a-page-is-left.md) | Put away what was sent when a page is left | accepted | 2026-12-30 | 2, 4, 8 |

To add a decision, copy [template.md](../04-adr/template.md) to the next number, add a row to this table and to the ADR index. Never edit the content of an accepted ADR. Supersede it with a new one.

**Evidence:** `docs/04-adr/`
