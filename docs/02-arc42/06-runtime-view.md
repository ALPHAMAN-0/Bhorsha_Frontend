# 6. Runtime view

This section shows four scenarios that matter most: logging in, calling the API through the gateway, opening a protected page, and planning a trip on the map. The participants are the parts in [C4 Level 3](../03-c4-model/03-component.md).

## 6.1 Log in

The login page is not built yet. The `useLogin` hook in `src/features/identity/hooks.ts` calls the same route, so the flow stays the same when the page exists.

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant S as "Session Route"
    participant A as "Bhorsha API"

    B->>S: POST /api/session with phone and password as JSON
    S->>A: POST auth/login with phone and password only
    A-->>S: accessToken and user
    S->>S: check the returned user, set the two cookies
    S-->>B: user and home path for the role
    Note over B,S: cookies last as long as the token
```

Notable points:

- The route sends only `phone` and `password` to the API. Other fields are dropped (`src/app/api/session/route.ts`).
- If the API cannot be reached, the route answers 502 with the code `BACKEND_UNREACHABLE`.
- If the API refuses the login, its status and error envelope are passed on.
- The cookie `bhorsha_token` is httpOnly. The cookie `bhorsha_user` holds the name, phone, email and role for the header. It is not signed and is used for display only (`src/lib/auth/session.ts`).

## 6.2 Call the API through the gateway

```mermaid
sequenceDiagram
    participant P as "Browser App"
    participant C as "API Client"
    participant G as "API Gateway"
    participant A as "Bhorsha API"

    P->>C: request a list
    C->>G: GET /api/v1/users with the query, no store cache
    G->>G: read the token from the cookie and check its expiry
    G->>A: same path with an Authorization Bearer header
    alt API answers 401
        A-->>G: 401 error envelope
        G->>G: delete both cookies
        G-->>C: 401 error envelope
        C-->>P: throw ApiError
        C->>C: send the browser to the login page with reason expired
    else API answers 2xx
        A-->>G: success envelope
        G-->>C: same response
        C-->>P: data
    end
```

Notable points:

- The gateway forwards the path and the query only, and the upstream host is always `BACKEND_URL` (`src/app/api/v1/[...path]/route.ts`).
- The gateway blocks the path `auth/login` with a 404 and the message to log in through `/api/session`.
- A path segment that is empty, `.` or `..` is refused with a 400.
- A 204 response has no body. The client returns `null` for it.
- A PATCH to the signed-in user's own profile also refreshes the `bhorsha_user` cookie, so the header shows the new name.

## 6.3 Visitor opens a protected page

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant G as "Page Guard"
    participant L as "Login Page"

    B->>G: GET /ops/payments
    alt no valid token
        G-->>B: redirect to the login page with next set to the path
        opt a token existed but expired
            G-->>B: also set reason to expired and delete both cookies
        end
        B->>L: open the login page
    else token valid but role not allowed for the area
        G-->>B: redirect to the home page of the role
    else role allowed
        G-->>B: the page
    end
```

Today the login page does not exist, so the redirect ends in a 404 (see [R-01](11-risks-and-technical-debt.md)). The guard checks the token expiry, but not its signature. The backend checks the signature on each API call (`src/lib/auth/token.ts`).

## 6.4 Plan a trip on the map check page

```mermaid
sequenceDiagram
    participant U as "Browser App"
    participant M as "Maps Components"
    participant G as "Google Maps Platform"

    U->>M: choose a pickup suggestion in place search
    M->>G: place suggestion and details (name, address, location)
    G-->>M: the place
    U->>M: choose a drop-off suggestion in place search
    M->>G: place suggestion and details
    G-->>M: the place
    M->>G: compute the driving route from pickup to drop-off
    G-->>M: path, distance and duration
    M-->>U: route line, distance in km and minutes on the trip card
    Note over M,G: asks again only when a coordinate changes
```

Notable points:

- Place search is limited to Bangladesh (`includedRegionCodes: ['bd']`). It fetches only the name and the location of the chosen place (`src/features/geo/components/place-search.tsx`).
- If Google refuses the route, the card shows "No route found" and the error goes to the browser console (`src/features/geo/components/route-line.tsx`).
- The straight-line distance is shown as well, from `distanceKm` in `src/lib/geo.ts`.

**Evidence:** `src/app/api/session/route.ts`, `src/app/api/v1/[...path]/route.ts`, `src/lib/api/client.ts`, `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/auth/token.ts`, `src/features/identity/hooks.ts`, `src/features/geo/components/place-search.tsx`, `src/features/geo/components/route-line.tsx`, `src/features/geo/components/trip-planner.tsx`, `src/lib/geo.ts`
