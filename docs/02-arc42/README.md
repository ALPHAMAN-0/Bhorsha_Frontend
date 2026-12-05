# arc42 architecture

Bhorsha Frontend is a Next.js 16 web app for riders, drivers and the ops console of the Bhorsha ride-hailing platform. It holds no business rules. It renders the pages, keeps the login token in an httpOnly cookie on the server, and forwards API calls to the Bhorsha API, which is a separate NestJS repository. The browser keeps the server data in a TanStack Query cache. Google Maps gives places and routes, with a list of known Dhaka places as the fallback. The sections below follow the [arc42](https://arc42.org) template, one file per section.

| § | Section | Summary for this project |
|---|---------|--------------------------|
| 1 | [Introduction and goals](01-introduction-and-goals.md) | What the app is for, its status, the four quality goals and the stakeholders |
| 2 | [Architecture constraints](02-architecture-constraints.md) | Versions, the fixed API path, the `NEXT_PUBLIC_` build rule and the folder conventions |
| 3 | [Context and scope](03-context-and-scope.md) | The four user roles, the Bhorsha API, Google Maps and what is out of scope |
| 4 | [Solution strategy](04-solution-strategy.md) | The main technology choices and how each quality goal is met, with links to the ADRs |
| 5 | [Building block view](05-building-block-view.md) | The app's folders and modules, the routes and the placeholder pages |
| 6 | [Runtime view](06-runtime-view.md) | Login, an API call through the gateway, a guarded page and a trip plan on the map |
| 7 | [Deployment view](07-deployment-view.md) | How the app runs locally, the environment variable names and the production notes |
| 8 | [Crosscutting concepts](08-crosscutting-concepts.md) | Sessions, roles in the UI, errors, caching, formatting and testing |
| 9 | [Architecture decisions](09-architecture-decisions.md) | The index of all ADRs with their sections |
| 10 | [Quality requirements](10-quality-requirements.md) | The quality tree and the quality scenarios, with their measures |
| 11 | [Risks and technical debt](11-risks-and-technical-debt.md) | Gaps seen in the code, with their impact and a suggested mitigation |
| 12 | [Glossary](12-glossary.md) | Domain and technical terms, in alphabetical order |

## Quick tour

For a ten-minute overview, read §1 (what the app is), §3 (the context), §4 (the strategy) and §5 (the building blocks). The C4 pages in [../03-c4-model/](../03-c4-model/README.md) show the same parts as diagrams.

**Evidence:** `README.md`, `package.json`, `src/app/`, `src/proxy.ts`, `src/features/`, `src/lib/`, `src/components/`
