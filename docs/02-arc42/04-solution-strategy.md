# 4. Solution strategy

This section gives the main choices that answer the quality goals in section 1. Each choice links to the decision record when there is one.

| Goal or problem | Approach | Where it lives | Decision |
|-----------------|----------|----------------|----------|
| One app for four kinds of user, with server-side pages and cookies | Next.js 16 App Router with React 19 and TypeScript 5 | `src/app/`, `next.config.ts` | [ADR-0002](../04-adr/0002-use-nextjs-app-router.md) |
| The token never reaches page scripts (security goal) | The browser calls only its own origin. The server keeps the token in an httpOnly cookie and adds it to each API call. | `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/` | [ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md) |
| Rules are enforced once, by the backend (maintainability goal) | The frontend shows data and checks roles only to choose pages and menus | `src/proxy.ts`, `src/lib/auth/roles.ts` | [ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md) |
| Server data is cached and refreshed predictably (performance goal) | TanStack Query hooks per feature, 15-second stale time | `src/app/providers.tsx`, the hooks files in `src/features/` | [ADR-0005](../04-adr/0005-tanstack-query-for-server-state.md) |
| Real places and road routes, with a fallback that needs no billing | Google Maps with the Places API (New) and the Routes API. Known Dhaka places and the device location as the fallback. | `src/features/geo/`, `src/lib/geo.ts` | [ADR-0006](../04-adr/0006-google-maps-with-known-places-fallback.md) |
| Code follows the backend (maintainability goal) | One feature folder per backend module | `src/features/` | [ADR-0007](../04-adr/0007-feature-folders-per-backend-module.md) |
| Consistent screens | A small UI kit (buttons, cards, alerts, dialog, table) on Tailwind CSS 4 and `lucide-react` icons | `src/components/ui/` | Not an ADR: a styling choice visible in the code |
| Errors the user can act on (reliability goal) | The API's message and request ID are shown. A 401 sends the user to the login page. 4xx errors are not retried. | `src/lib/api/`, `src/components/ui/alert.tsx`, `src/app/providers.tsx` | Not an ADR: a handling pattern, described in [section 8](08-crosscutting-concepts.md) |

## Structure choices

- `src/app/` holds routes only. Feature code lives in `src/features/`, and shared helpers live in `src/lib/`.
- Components that are not tied to a feature live in `src/components/`.
- The path alias `@/` removes long relative paths.

## Open strategy questions

- Payments need the gateway to forward the `Idempotency-Key` header. The code comments name this as a step before the payments work. See [R-04 in section 11](11-risks-and-technical-debt.md).
- The map check page is a development page. Its own comment says to remove it when the rider's booking page shows the map. See [R-09](11-risks-and-technical-debt.md).

**Evidence:** `next.config.ts`, `src/proxy.ts`, `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/roles.ts`, `src/app/providers.tsx`, `src/features/geo/`, `src/lib/geo.ts`, `src/components/ui/`, `src/app/map-check/page.tsx`
