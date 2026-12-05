---
status: accepted
date: 2026-11-21
decision-makers: project maintainers
---

# Use Next.js 16 with the App Router and React 19

## Context and Problem Statement

One app serves four roles: riders, drivers, Support Officers and Admins. The app needs pages, a server-side page guard that runs before a page renders, and route handlers that hold the login cookie. Which framework and rendering model should it use?

## Decision Drivers

* The login cookie must be httpOnly and set by a server (see [ADR-0003](0003-backend-for-frontend-session-cookie.md)).
* A page guard must run before a protected page renders.
* One deployable app for pages and server routes.

## Considered Options

* Next.js 16 with the App Router, React 19 and TypeScript 5
* Single-page app with a separate API proxy
* Next.js Pages Router

## Decision Outcome

Chosen option: "Next.js 16 with the App Router, React 19 and TypeScript 5", because it gives server-rendered pages, route handlers for the cookie and the gateway, and the page guard in one app. The code pins `next` at 16.4.6 and `react` at 19.3.0 in `package.json`. It uses `src/app/` routes, `src/proxy.ts` (the Next.js 16 replacement for middleware) and `cacheComponents: true` in `next.config.ts`.

### Consequences

* Good, because pages, route handlers and the page guard are in one deployable app.
* Good, because the server can set httpOnly cookies (see [ADR-0003](0003-backend-for-frontend-session-cookie.md)).
* Bad, because Next.js 16 has breaking changes from earlier versions. `AGENTS.md` warns about this and asks contributors to read the Next.js docs that ship with the package.
* Bad, because with `cacheComponents`, route params are runtime data and must be read inside `<Suspense>`. The placeholder payment pages note this as a to-do.

### Confirmation

`package.json` pins `next` and `react`, and `next.config.ts` sets `cacheComponents: true`. Route handlers live under `src/app/api/`, and the page guard is `src/proxy.ts`. A build (`pnpm build`) confirms the setup. The build was not run for these docs.

## Pros and Cons of the Options

### Single-page app with a separate API proxy

* Good, because a static build is simple.
* Bad, because a second server is needed for the login cookie and the gateway.
* Bad, because the page guard would run only in the browser.
* Neutral, because the login cookie must be httpOnly and set by the server. A static build cannot do that alone (inferred).

### Next.js Pages Router

* Good, because it is older and widely used.
* Bad, because it does not use the `src/proxy.ts` and `cacheComponents` setup that this code uses (inferred).
* Neutral, because the repository follows the App Router conventions and the Next.js 16 features listed above (inferred).

## More Information

Backfilled on 2026-12-05 from the code and converted to MADR on 2026-12-06. Evidence: `package.json`, `next.config.ts`, `src/proxy.ts`, `src/app/`, `AGENTS.md`. The first git evidence is the commit that added these files (`fae7d1f`, 2026-11-21). The original reasoning was not recorded; points marked (inferred) are reconstructed. The Next.js 16 features used here are listed in [section 2 of arc42](../02-arc42/02-architecture-constraints.md).
