# arc42 architecture

Bhorsha Frontend is a Next.js 16 web app for riders, drivers and the ops console of the Bhorsha ride-hailing platform. It holds no business rules. It renders the pages, keeps the tokens of the login in httpOnly cookies, and forwards API calls to the Bhorsha API, which is a separate NestJS repository. The browser keeps the server data in a TanStack Query cache and gets live changes over a Socket.IO connection to the API. Maps come from Google when a key is set, and from Leaflet with OpenStreetMap when not. The sections below follow the [arc42](https://arc42.org) template, one file per section.

| § | Section | Summary for this project |
|---|---------|--------------------------|
| 1 | [Introduction and goals](01-introduction-and-goals.md) | What the app is for, its status, the four quality goals and the stakeholders |
| 2 | [Architecture constraints](02-architecture-constraints.md) | Versions, the API path, the `NEXT_PUBLIC_` build rule and the folder conventions |
| 3 | [Context and scope](03-context-and-scope.md) | The user roles, the Bhorsha API, the map services, bKash and what is out of scope |
| 4 | [Solution strategy](04-solution-strategy.md) | The main technology choices and how each quality goal is met, with links to the ADRs |
| 5 | [Building block view](05-building-block-view.md) | The app's folders and modules, all pages and the server routes |
| 6 | [Runtime view](06-runtime-view.md) | Login, an API call, the renewal of the login, a guarded page, a booking, a live ride, an SOS, a bKash payment, a sign-up, the review of a driver and the ops live map |
| 7 | [Deployment view](07-deployment-view.md) | How the app runs locally and in a container, the environment variable names, the hosting, and the way from `main` to the live site |
| 8 | [Crosscutting concepts](08-crosscutting-concepts.md) | Sessions, roles in the UI, errors, live updates, caching, the installed app, formatting and testing |
| 9 | [Architecture decisions](09-architecture-decisions.md) | The index of all ADRs with their sections |
| 10 | [Quality requirements](10-quality-requirements.md) | The quality tree and the quality scenarios, with their measures |
| 11 | [Risks and technical debt](11-risks-and-technical-debt.md) | Open and closed risks, with their evidence and a suggested mitigation |
| 12 | [Glossary](12-glossary.md) | Domain and technical terms, in alphabetical order |

## Quick tour

For a ten-minute overview, read §1 (what the app is), §3 (the context), §4 (the strategy) and §5 (the building blocks). The C4 pages in [../03-c4-model/](../03-c4-model/README.md) show the same parts as diagrams.

**Evidence:** `README.md`, `package.json`, `src/app/`, `src/proxy.ts`, `src/features/`, `src/lib/`, `src/components/`
