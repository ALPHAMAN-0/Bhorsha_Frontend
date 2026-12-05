# 4. Solution strategy

| Goal | Strategy | Where it lives | Decision record |
|------|----------|----------------|-----------------|
| One app for four roles, with server-side pages and cookies | Next.js 16 App Router with React 19 and TypeScript | `src/app/`, `next.config.ts` | [ADR-0002](../adr/0002-use-nextjs-app-router.md) |
| Token never reaches page scripts | Browser calls only its own origin. The server keeps the token in an httpOnly cookie and adds it to each API call. | `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/auth/` | [ADR-0003](../adr/0003-backend-for-frontend-session-cookie.md) |
| Rules are enforced once, by the backend | The frontend shows data and checks roles only to choose pages and menus | `src/proxy.ts`, `src/lib/auth/roles.ts` | [ADR-0004](../adr/0004-frontend-holds-no-business-rules.md) |
| Server data is cached and refreshed predictably | TanStack Query hooks per feature, 15-second stale time | `src/app/providers.tsx`, the hooks files in `src/features/` | [ADR-0005](../adr/0005-tanstack-query-for-server-state.md) |
| Real places and road routes | Google Maps with the Places API (New) and the Routes API. Known Dhaka places as the fallback. | `src/features/geo/`, `src/lib/geo.ts` | [ADR-0006](../adr/0006-google-maps-with-known-places-fallback.md) |
| Consistent screens | A small UI kit (buttons, cards, alerts, dialog, table) on Tailwind CSS 4 and `lucide-react` icons | `src/components/ui/` | Not an ADR: a styling choice visible in the code |
| Code follows the API | One feature folder per backend module | `src/features/` | Not an ADR: a convention stated in the README |

## Structure choices
- `src/app/` holds only routes. Feature code lives in `src/features/`, and shared helpers live in `src/lib/`.
- Components that are not tied to a feature live in `src/components/`.
- The path alias (an at-sign prefix) removes long relative paths.

## Open strategy questions
- Payments need the gateway to forward the `Idempotency-Key` header. The code comments name this as a step before the payments work. See [section 11](11-risks-and-technical-debt.md).
- The map check page is a development page. The docs say to remove it when the rider's booking page shows the map.
