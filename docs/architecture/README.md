# Architecture (arc42)

This folder follows the [arc42](https://arc42.org) template, one file per section.

Bhorsha_Frontend is a Next.js 16 web app for riders, drivers and the ops console of the Bhorsha ride-hailing platform. The app holds no business logic. It serves the pages, keeps the login cookie on the server, and forwards API calls to the Bhorsha_Backend NestJS API, which is a separate repository. The app's own state is small. Server data is cached in the browser with TanStack Query. The session lives in two httpOnly cookies. Google Maps is used for places and routes, with a list of known Dhaka places as the fallback.

| Section | File | Content |
|---------|------|---------|
| 1 | [01-introduction-and-goals.md](01-introduction-and-goals.md) | Purpose, features, quality goals, stakeholders |
| 2 | [02-architecture-constraints.md](02-architecture-constraints.md) | Technical, organisational and convention constraints |
| 3 | [03-context-and-scope.md](03-context-and-scope.md) | Business and technical context, context diagram |
| 4 | [04-solution-strategy.md](04-solution-strategy.md) | Main technology and structure choices, with ADRs |
| 5 | [05-building-block-view.md](05-building-block-view.md) | Building blocks at levels 1 and 2 |
| 6 | [06-runtime-view.md](06-runtime-view.md) | Important scenarios as sequence diagrams |
| 7 | [07-deployment-view.md](07-deployment-view.md) | Build, run and environment variables |
| 8 | [08-crosscutting-concepts.md](08-crosscutting-concepts.md) | Authentication, errors, validation, caching and more |
| 9 | [09-architecture-decisions.md](09-architecture-decisions.md) | Index of all ADRs |
| 10 | [10-quality-requirements.md](10-quality-requirements.md) | Quality tree and quality scenarios |
| 11 | [11-risks-and-technical-debt.md](11-risks-and-technical-debt.md) | Risks and debt seen in the code, with mitigations |
| 12 | [12-glossary.md](12-glossary.md) | Domain and technical terms |

The repository also has a [design notes folder](../../doc/MapAPI.md) with Google Maps setup notes. It is not part of this docs set.
