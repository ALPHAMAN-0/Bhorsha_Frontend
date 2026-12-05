# 10. Quality requirements

This section shows the quality tree and the scenarios that test it. The requirement IDs point to the [requirements traceability matrix](../05-rtm/README.md). The app has no automated tests, so each measure is a value in the code or a check that a reviewer can make.

## Quality tree

```mermaid
flowchart LR
    quality["Quality"]
    security["Security"]
    reliability["Reliability"]
    performance["Performance efficiency"]
    usability["Usability"]
    maintainability["Maintainability"]
    qs01["QS-01 token out of page scripts"]
    qs02["QS-02 token rejected with 401"]
    qs03["QS-03 call to another host"]
    qs04["QS-04 API down during a query"]
    qs05["QS-05 API answers 4xx"]
    qs06["QS-06 list opened again in 15 s"]
    qs07["QS-07 billed route requests"]
    qs08["QS-08 no location or refused"]
    qs11["QS-11 phone layout"]
    qs09["QS-09 new backend module"]
    qs10["QS-10 change breaks lint or types"]

    quality --> security
    quality --> reliability
    quality --> performance
    quality --> usability
    quality --> maintainability
    security --> qs01
    security --> qs02
    security --> qs03
    reliability --> qs04
    reliability --> qs05
    performance --> qs06
    performance --> qs07
    usability --> qs08
    usability --> qs11
    maintainability --> qs09
    maintainability --> qs10
```

## Quality scenarios

Each scenario is written as source, stimulus and response. The measure is a value from the code, or "Target not defined" when the repository gives none.

| ID | Quality | Scenario | Measure | Related requirement |
|----|---------|----------|---------|---------------------|
| QS-01 | Security | A page script looks for the session token. The token cookie is httpOnly, so the script cannot read it. | Cookie flag `httpOnly: true` (`src/lib/auth/session.ts`). Implemented. | NFR-01 |
| QS-02 | Security | The API rejects the token with 401 during a call. The gateway deletes both cookies, and the client sends the user to the login page with reason `expired`. | Both cookies are deleted on 401 (`src/app/api/v1/[...path]/route.ts`). Implemented. The login page does not exist yet. | FR-06 |
| QS-03 | Security | A call tries to reach another host. The upstream host comes only from `BACKEND_URL`, and the path is checked. | A path with an empty, `.` or `..` segment gets a 400 (`src/app/api/v1/[...path]/route.ts`). Implemented. | NFR-02 |
| QS-04 | Reliability | The API is down during a query. The query is retried, then fails with an error the page can show. | Two retries after the first failure (`src/app/providers.tsx`). Implemented. | NFR-04 |
| QS-05 | Reliability | The API answers 4xx for a query. The query is not retried, because the answer will not change. | No retry for 4xx (`src/app/providers.tsx`). Implemented. | NFR-04 |
| QS-06 | Performance efficiency | The user opens the same list again within 15 seconds. The cached list is shown without a new request. | Stale time 15 000 ms (`src/app/providers.tsx`). Implemented. | NFR-04 |
| QS-07 | Performance efficiency (resource use) | The user moves the drop-off pin, but not the pickup. A new route request is made only when a coordinate changes. | The effect depends on the four coordinate numbers (`src/features/geo/components/route-line.tsx`). Implemented on the map check page. | NFR-09 |
| QS-08 | Usability | The browser has no location, or the user refuses it. The request ends and the SOS still goes, without coordinates. | Timeout 8 000 ms and cached position up to 30 000 ms (`src/lib/geo.ts`). Implemented in the SOS component, not on a page yet. | FR-09 |
| QS-09 | Maintainability | A new backend module is added. It gets a new folder under `src/features/`. | Convention in [ADR-0007](../04-adr/0007-feature-folders-per-backend-module.md). No automated check. | None (convention only) |
| QS-10 | Maintainability | A change breaks lint or types. The check reports the error. | `pnpm lint` and `pnpm typecheck` in `package.json`. No CI runs them in this repository. | NFR-06 |
| QS-11 | Usability (responsive layout) | A user opens a page on a phone. | Layouts switch at the `md` and `lg` breakpoints. Unverified: static reading cannot show the layout on a device. | NFR-07 |

No test covers these scenarios yet. See the [traceability matrix](../05-rtm/README.md) for the requirement rows and the [gaps](../05-rtm/README.md#gaps) list.

**Evidence:** `src/app/providers.tsx`, `src/lib/auth/session.ts`, `src/app/api/v1/[...path]/route.ts`, `src/features/geo/components/route-line.tsx`, `src/lib/geo.ts`, `src/components/layout/app-shell.tsx`, `package.json`
