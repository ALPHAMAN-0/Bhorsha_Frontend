# 6. Runtime view

Four scenarios show the main flows. The first one is the login. The login page is not built yet. The `useLogin` hook in `src/features/identity/hooks.ts` calls the same route, so the flow is the same when the page exists.

## 6.1 Log in

```mermaid
sequenceDiagram
    participant B as "Browser login form"
    participant S as "POST /api/session"
    participant A as "NestJS API"

    B->>S: phone and password as JSON
    S->>A: POST auth/login with phone and password only
    A-->>S: accessToken and user
    S->>S: check the returned user, set two cookies
    S-->>B: user and home path for the role
    Note over B,S: cookies last as long as the token
```

If the API cannot be reached, the route answers 502 with the code `BACKEND_UNREACHABLE`. If the API refuses the login, its status and error envelope are passed on. The cookie `bhorsha_token` is httpOnly. The cookie `bhorsha_user` holds the name and role for the header.

## 6.2 Call the API through the gateway

```mermaid
sequenceDiagram
    participant P as "Page using TanStack Query"
    participant C as "API client"
    participant G as "API gateway route"
    participant A as "NestJS API"

    P->>C: request a list
    C->>G: GET /api/v1/users with query, no store cache
    G->>G: read token from cookie and check its expiry
    G->>A: same path with Authorization Bearer header
    alt API answers 401
        A-->>G: 401 error envelope
        G->>G: delete both cookies
        G-->>C: 401 error envelope
        C-->>P: throw ApiError
        C->>C: send browser to the login page with reason expired
    else API answers 2xx
        A-->>G: success envelope
        G-->>C: same response
        C-->>P: data
    end
```

The gateway forwards the path and query only. The upstream host is always `BACKEND_URL`. The gateway blocks the path auth/login. A 204 response has no body. The client returns `null` for it.

## 6.3 Visitor opens a protected page

```mermaid
sequenceDiagram
    participant B as "Browser"
    participant G as "Page guard in src/proxy.ts"
    participant L as "Login page"

    B->>G: GET /ops/payments
    alt no valid token
        G-->>B: redirect to login with next set to the path
        opt a token existed but expired
            G-->>B: also set reason to expired and delete both cookies
        end
        B->>L: open login page
    else token valid but role not allowed for the area
        G-->>B: redirect to the home page of the role
    else role allowed
        G-->>B: page
    end
```

Today the login page does not exist, so the redirect ends in a 404. See [section 11](11-risks-and-technical-debt.md).

## 6.4 Plan a trip on the map check page

```mermaid
sequenceDiagram
    participant U as "User"
    participant P as "Place search"
    participant T as "Trip planner"
    participant R as "Route line"
    participant G as "Google Routes API"

    U->>P: choose a pickup suggestion
    P->>P: fetch name, address and location of the place
    P-->>T: pickup place
    U->>P: choose a drop-off suggestion
    P-->>T: drop-off place
    T->>R: origin and destination
    R->>G: compute driving route
    G-->>R: path, distance and duration
    R-->>T: distance in km and minutes
    Note over R,G: asks again only when a coordinate changes
```

If Google refuses the route, the card shows "No route found" and the error goes to the browser console. The straight-line distance is shown too, from `distanceKm` in `src/lib/geo.ts`.
