# ADR-0002: Use Next.js 16 with the App Router and React 19

**Date**: unknown
**Status**: accepted
**Deciders**: repository maintainers
**Backfilled**: yes, reconstructed from the code on 2026-12-05. The original decision date is unknown.

## Context
One app serves four roles: riders, drivers, Support Officers and Admins. The app needs pages, a server-side page guard that runs before a page renders, and route handlers that hold the login cookie. The `next` package is pinned at 16.4.6 and `react` at 19.3.0 in `package.json`. The code uses `src/app/` routes, `src/proxy.ts` (the Next.js 16 replacement for middleware) and `cacheComponents: true` in `next.config.ts`.

## Decision
We use Next.js 16 with the App Router, React 19 and TypeScript 5. One Next.js server renders the pages and runs the route handlers.

## Alternatives Considered
### Alternative 1: Single-page app with a separate API proxy
- **Pros**: Simple static build. Familiar tooling.
- **Cons**: A second server is needed for the login cookie and the gateway. The page guard would run only in the browser.
- **Why not**: (inferred) The login cookie must be httpOnly and set by the server. A static build cannot do that alone.

### Alternative 2: Next.js Pages Router
- **Pros**: Older and widely used.
- **Cons**: Does not use the `src/proxy.ts` and `cacheComponents` setup that this code uses (inferred).
- **Why not**: (inferred) The repository uses the App Router conventions and the Next.js 16 features listed above.

## Consequences
### Positive
- Pages, route handlers and the page guard are in one deployable app.
- The server can set httpOnly cookies. See [ADR-0003](0003-backend-for-frontend-session-cookie.md).

### Negative
- Next.js 16 has breaking changes from earlier versions. `AGENTS.md` warns about this and asks contributors to read the Next.js docs that ship with the package.
- With `cacheComponents`, route params are runtime data and must be read inside `<Suspense>`. The placeholder payment pages note this as a TODO.

### Risks
- Upgrades may need code changes, because the features used are new.
- The build reads Google Fonts through next/font/google (inferred from the imports in `src/app/layout.tsx`).
