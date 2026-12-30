# Architecture Decision Records

This folder records the significant technical decisions of Bhorsha_Frontend in the [MADR](https://adr.github.io/madr/) format: one file per decision, numbered, never deleted.

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| [0001](0001-use-markdown-architectural-decision-records.md) | Use Markdown Architectural Decision Records | accepted | 2026-12-05 |
| [0002](0002-use-nextjs-app-router.md) | Use Next.js 16 with the App Router, React 19 and TypeScript 5 | accepted | 2026-11-21 |
| [0003](0003-backend-for-frontend-session-cookie.md) | Use a backend-for-frontend gateway with the token in an httpOnly cookie | superseded by ADR-0009 | 2026-11-21 |
| [0004](0004-frontend-holds-no-business-rules.md) | The frontend holds no business rules; the backend decides | accepted | 2026-11-21 |
| [0005](0005-tanstack-query-for-server-state.md) | Use TanStack Query for server state | accepted | 2026-11-21 |
| [0006](0006-google-maps-with-known-places-fallback.md) | Use Google Maps for places and routes, with a known-places fallback | superseded by ADR-0008 | 2026-11-21 |
| [0007](0007-feature-folders-per-backend-module.md) | Organize feature code in one folder per backend module | superseded by ADR-0013 | 2026-11-21 |
| [0008](0008-openstreetmap-maps-without-a-google-key.md) | Use Leaflet and OpenStreetMap maps when no Google key is set | accepted | 2026-12-03 |
| [0009](0009-refresh-token-cookies-renewed-by-the-browser.md) | Keep the access and the refresh token in httpOnly cookies, and renew the login from the browser | accepted | 2026-12-24 |
| [0010](0010-live-socket-with-one-time-tickets.md) | Connect the browser to the API's sockets with a one-time ticket | accepted | 2026-12-08 |
| [0011](0011-offline-page-only-in-the-service-worker.md) | The service worker keeps only an offline page | accepted | 2026-12-24 |
| [0012](0012-idempotency-key-with-every-write.md) | Send an idempotency key with every write | accepted | 2026-12-23 |
| [0013](0013-feature-folders-by-subject.md) | Organize feature code in one folder per subject | accepted | 2026-12-08 |
| [0014](0014-read-on-the-server-and-stream-into-a-static-frame.md) | Read the data of a page on the server and stream it into a static frame | accepted | 2026-12-29 |
| [0015](0015-check-forms-with-zod-mini.md) | Check forms with Zod Mini, and load the rules when a form is used | accepted | 2026-12-29 |
| [0016](0016-the-browser-waits-for-a-sleeping-api.md) | Let the browser wait for a sleeping API, and send again only what may wait | accepted | 2026-12-29 |
| [0017](0017-ship-the-web-app-as-a-container-image-too.md) | Ship the web app also as a container image, built and started by the workflow | accepted | 2026-12-30 |
| [0018](0018-a-page-for-each-step-of-a-ride.md) | Give each step of a ride its own page, and keep the planned trip in the tab | accepted | 2026-12-30 |
| [0019](0019-put-away-what-was-sent-when-a-page-is-left.md) | Put away what was sent when a page is left | accepted | 2026-12-30 |

The dates are the first git evidence of each decision. ADRs 0002 to 0007 were backfilled from the code on 2026-12-05 and converted to MADR on 2026-12-06. The original reasoning was not recorded, so points marked (inferred) in them are reconstructed. ADRs 0008 to 0013 were written on 2026-12-24 from the code. ADRs 0014 to 0016 were written on 2026-12-29, together with the code. ADRs 0017 to 0019 were written on 2026-12-30, when the work of the team was merged.

Older records describe the app at their date. ADR-0002, ADR-0004, ADR-0005 and ADR-0008 still hold, but some details have changed since. ADR-0002 talks about placeholder payment pages, for example, and ADR-0004 about a planned fare quote. Both are built now. ADR-0008 says that the ops live map uses only Google. Since 2026-12-29 it uses Leaflet, like the zone maps, so an officer sees the city without a key.

[template.md](template.md) is the blank MADR template.

## Adding a decision

1. Copy [template.md](template.md) to the next free number: `NNNN-short-title.md`.
2. Fill it in with `status: proposed` and commit it with the code change (or in the same pull request).
3. Set `status: accepted` when the change lands, and add a row to this table and to [arc42 §9](../02-arc42/09-architecture-decisions.md).
4. To change an accepted decision, write a new ADR and set the old one to `superseded by ADR-NNNN`. Do not edit the old ADR's content.
