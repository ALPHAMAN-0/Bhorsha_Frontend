# Bhorsha_Frontend: documentation

Bhorsha_Frontend is the Next.js 16 web app of the Bhorsha ride-hailing platform for Dhaka. Riders, drivers, Support Officers and Admins use it. It is built with React 19, TypeScript 5, Tailwind CSS 4 and TanStack Query, and it calls the Bhorsha NestJS API. The API has [its own docs](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/README.md), in the same five pillars.

## The five pillars

| # | Pillar | What it answers | Start here |
|---|--------|-----------------|------------|
| 1 | Docs as Code | How these docs are written, reviewed and kept current | [01-docs-as-code](01-docs-as-code/README.md) |
| 2 | arc42 | The whole architecture, in 12 standard sections | [02-arc42](02-arc42/README.md) |
| 3 | C4 model | Architecture diagrams: context, containers, components, code | [03-c4-model](03-c4-model/README.md) |
| 4 | ADR (MADR) | Why each significant technical decision was made | [04-adr](04-adr/README.md) |
| 5 | RTM | Requirement, design, code and test, and the gaps | [05-rtm](05-rtm/README.md) |

The folder `parts/` has three pages. [The `siam` part](parts/siam-branch.md) describes the work of one branch, and links to the pillars for the details. The other two came out of it and are for everybody: [how each page is made and how fast it is](parts/rendering-and-speed.md), and [every address of the API with its page, action and role](parts/api-table.md).

## Where to start

| You are... | Read |
|------------|------|
| New to the project | [arc42 §1 Introduction](02-arc42/01-introduction-and-goals.md), then [C4 Level 1](03-c4-model/01-system-context.md) and [Level 2](03-c4-model/02-container.md) |
| About to change the code | [Docs as Code guide](01-docs-as-code/README.md) and [ADR index](04-adr/README.md) |
| Reviewing or testing | [Traceability matrix](05-rtm/README.md) |
| Running or deploying it | [arc42 §7 Deployment view](02-arc42/07-deployment-view.md) |
| Building a page or a form with the shared components | [The `siam` part](parts/siam-branch.md#the-shared-design), with [an example of a form](parts/siam-branch.md#a-form) |
| Working on the sign-up or the Admin pages | [The `siam` part](parts/siam-branch.md#how-each-page-works-today) |
| Choosing how a page is made (static, on the server or in the browser), or measuring it | [Rendering and speed](parts/rendering-and-speed.md) |
| Looking for an address of the API, or for what it does not have | [API table](parts/api-table.md) |

## Other documentation

These files are the project's own. They are not part of this docs set, and they were not changed by it.

- [rider-pages.md](../doc/rider-pages.md) and [rider-testing.md](../doc/rider-testing.md): notes for people who change the rider pages, about each page and about what its tests check.
- [MapAPI.md](../doc/MapAPI.md): the commands that added the Google Maps packages and the first files of `src/features/geo/`. The key and the APIs to enable are described in `.env.example` and in the [project README](../README.md).
- [Bhorsha.pen](../doc/Bhorsha.pen): the design file for the screens (a pen.dev file).
- [Google Map API.png](../doc/Google%20Map%20API.png) and [Map API Selected.png](../doc/Map%20API%20Selected.png): screenshots for the Google Maps setup notes.

## Status

| Generated | Commit | Scope |
|-----------|--------|-------|
| 2026-12-30 | `9ffa37a` | The merged work of the whole team: the rider pages, the container image, the support app and the new driver app. All three apps are online and connected to the API. Added ADR-0017 to ADR-0019, FR-63 to FR-66, NFR-26, NFR-27, QS-21, R-42 and R-43. Traced the rider rows, the pages (arc42 §5), the hosting (arc42 §7, C4) and the API table again. The screens inside the driver app and the support app are not described here. |
| 2026-12-29 | `bb49a00` | Two changes only. The web app waits for a sleeping API: ADR-0016, a flow (arc42 §6.13), NFR-25 and QS-20. And a merge into `main` puts the web app online (arc42 §7, C4, NFR-24). |
| 2026-12-29 | `30178c4` | The finished work of the branch `siam`. Rewrote the page of this part. Added the pages about rendering and speed and about the API, ADR-0014, ADR-0015, the hosting with its deployment after a merge (arc42 §7, C4), a flow (arc42 §6.12), FR-61, FR-62, NFR-23, NFR-24, QS-19 and R-39 to R-41. Closed R-14 and R-24. The rider, support and driver parts were not checked again. |
| 2026-12-28 | `401b192` | The shared design of the v2 file: colours, fonts, components, the ops menu and the frame of the login pages. Updated the page of the `siam` part, R-35, FR-18, FR-60 and NFR-07. |
| 2026-12-28 | `a1275ec` | The work of the branch `siam` only: shared design, sign-up, profile, ops menu, dashboard, live map, Admin pages, payments, dispatch and hosting. Added the page of this part, three flows (arc42 §6.9 to §6.11), the hosting table, FR-60, NFR-22 and R-35 to R-38. Corrected FR-45 and FR-54. |
| 2026-12-24 | `2551d0c` | Whole repository, after the rider app, the account pages, the ops console, renewed logins, live updates, maps without a Google key, the installable app, tests and CI. Added ADR-0008 to ADR-0013, 46 requirements and risks R-18 to R-34. Closed 13 risks. |
| 2026-12-06 | `c643a60` | Whole repository. Migrated from the older layout (docs/architecture, docs/adr, docs/requirements) to the five pillars. Added the C4 model and ADR-0007. Code as at `c643a60`. |
| 2026-12-05 | `c643a60` | Whole repository. First docs set in the older layout: arc42, ADRs and the traceability matrix. |
