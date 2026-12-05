# 10. Quality requirements

## Quality tree

- **Security**
  - Session token stays out of page scripts (httpOnly cookie)
  - Upstream host is fixed (gateway)
  - Expired or rejected tokens clear the session
- **Reliability**
  - Network and 5xx errors are retried; 4xx errors are not
  - Errors show the API's message and request ID
- **Performance**
  - Query results are reused for 15 seconds
  - Session data is reused for 5 minutes
- **Cost efficiency**
  - Route requests run only when a coordinate changes
  - The map check page is hidden in production
- **Usability**
  - Location is requested only when needed, with a timeout of 8 seconds and a cached value up to 30 seconds old
  - SOS is sent without a location when the browser has none
- **Maintainability**
  - One folder per backend module
  - Lint and type checks are scripts in `package.json`

## Quality scenarios

| ID | Quality | Scenario | Measure in code | Status |
|----|---------|----------|-----------------|--------|
| QS-01 | Security | A page script looks for the session token | The cookie is httpOnly, so the script cannot read it | Implemented |
| QS-02 | Security | The API rejects the token with 401 during a call | The gateway deletes both cookies, the client sends the user to the login page with reason expired | Implemented (the login page does not exist yet) |
| QS-03 | Security | A call tries to reach another host | The upstream host comes only from `BACKEND_URL`, and the path is validated (no empty, single-dot or double-dot segments) | Implemented |
| QS-04 | Reliability | The API is down during a query | The query is retried twice, then fails with an error the page can show | Implemented |
| QS-05 | Reliability | The API answers 4xx for a query | No retry, because the answer will not change | Implemented |
| QS-06 | Performance | The user opens the same list again within 15 seconds | The cached list is shown without a new request | Implemented |
| QS-07 | Cost | The user moves the drop-off pin but not the pickup | A new route request is made only when a coordinate changes | Implemented on the map check page |
| QS-08 | Usability | The browser has no location, or the user refuses it | The location request ends after 8 seconds or on refusal. The SOS still goes, without coordinates. | Implemented in the SOS component (not on a page yet) |
| QS-09 | Maintainability | A new backend module is added | A new folder under `src/features/` with api.ts, hooks.ts and types.ts files | Convention (README) |
| QS-10 | Maintainability | A change breaks lint or types | `pnpm lint` and `pnpm typecheck` report the error | Available as scripts. No CI runs them in this repository. |
| QS-11 | Usability (responsive layout) | A user opens a page on a phone | Layouts switch at the `md` and `lg` breakpoints | Unverified: cannot be checked from the code alone |

No test covers these scenarios yet. See the [traceability matrix](../requirements/traceability-matrix.md) for the requirement rows.
