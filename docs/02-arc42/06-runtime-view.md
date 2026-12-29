# 6. Runtime view

This section shows the scenarios that matter most. The participants are the parts in [C4 Level 3](../03-c4-model/03-component.md).

## 6.1 Log in

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant S as "Login Routes"
    participant A as "Bhorsha API"

    B->>S: POST /api/session with phone and password as JSON
    S->>S: refuse the call if it comes from another site
    S->>A: POST auth/login with phone and password only
    A-->>S: access token, refresh token and user
    S->>S: check the returned user, set the three cookies
    S-->>B: user, home path of the role, seconds until the token ends
    B->>B: remember the end time of the token
```

Notable points:

- The route sends only `phone` and `password` to the API. Other fields are dropped (`src/app/api/session/route.ts`).
- No token is in the answer to the browser. `bhorsha_token` and `bhorsha_refresh` are httpOnly cookies. `bhorsha_user` holds the name, phone, email and role. It is httpOnly too, but not signed (`src/lib/auth/session.ts`).
- If the API cannot be reached, the route answers 502 with the code `BACKEND_UNREACHABLE`. If the API sleeps, the browser waits and sends the login again ([6.13](#613-open-a-page-while-the-api-sleeps)). If the API refuses the login, its status and its message are passed on.
- After the login the page opens the address that the user wanted, or the home of their role. Only a page of this site counts (`src/lib/auth/wanted-page.ts`), so a link to the login cannot lead to a copy of it on another site.
- A logout (`DELETE /api/session`) ends the session at the API, then deletes the cookies. The cookies are deleted even if the API does not answer.

## 6.2 Call the API through the gateway

```mermaid
sequenceDiagram
    participant P as "Browser App"
    participant C as "API Client"
    participant G as "API Gateway"
    participant A as "Bhorsha API"

    P->>C: book a ride
    C->>C: renew the login if the token ends within 30 seconds
    C->>G: POST /api/v1/rides with an Idempotency-Key
    G->>G: check that the call comes from this app, read the token from the cookie
    G->>A: same path with an Authorization Bearer header
    alt API answers 2xx
        A-->>G: success envelope
        G-->>C: same answer
        C-->>P: data
    else API answers 401
        A-->>G: 401 error envelope
        G->>G: delete the access token only
        G-->>C: 401 error envelope
        C->>C: renew the login once and send the call again
    else API refuses with another 4xx
        A-->>G: error envelope
        G-->>C: same answer
        C-->>P: ApiError with the message and the request reference
    end
```

Notable points:

- The upstream host is always `BACKEND_URL`. Only the path and the query come from the request (`src/app/api/v1/[...path]/route.ts`).
- The gateway blocks `auth/login`, `auth/refresh` and `auth/logout` with a 404, because these go through `/api/session`.
- A path segment that is empty, `.` or `..` gets a 400. A write from another site gets a 403.
- A 204 answer has no body. The client returns `null` for it.
- A PATCH of the user's own profile also refreshes the `bhorsha_user` cookie, so the header shows the new name.

## 6.3 Renew the login

The access token lasts 15 minutes. A refresh token works once, so two tabs must not send the same one.

```mermaid
sequenceDiagram
    participant T1 as "Browser App, tab 1"
    participant T2 as "Browser App, tab 2"
    participant R as "Login Routes"
    participant A as "Bhorsha API"

    Note over T1,T2: both tabs see that the token ends soon
    T1->>T1: take the Web Lock
    T2->>T2: wait for the Web Lock
    T1->>R: POST /api/session/refresh
    R->>A: ask whether the API is awake
    R->>A: POST auth/refresh with the refresh token from the cookie
    alt API gives a new pair
        A-->>R: new access token and refresh token
        R-->>T1: new cookies, seconds until the token ends
        T1->>T1: save the new end time, release the lock
        T2->>T2: see the new end time, ask nothing
    else API answers 401
        A-->>R: 401 with a reason
        R-->>T1: 401, all cookies deleted
        T1->>T1: open the login page and show the reason
    else any other failure
        R-->>T1: 502, cookies kept
        T1->>T1: show an error, the user stays logged in
    end
```

The route sends the refresh token only when the API is awake. Otherwise it answers 503 with `SERVER_STARTING`, and the token stays unused ([6.13](#613-open-a-page-while-the-api-sleeps)).

The end time is in `localStorage`, so all tabs see it. It is a time, not a token (`src/lib/api/keep-alive.ts`). See [ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md).

## 6.4 Open a protected page

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant G as "Page Guard"

    B->>G: GET /ops/payments
    G->>G: role from the access token, or from the user cookie when the token has ended
    alt no role
        G-->>B: redirect to /login with next set to the path and the query
    else role not allowed for the area
        G-->>B: redirect to the home page of the role
    else role allowed
        G-->>B: the page
        B->>B: renew the login if needed, then load the data
    end
```

The guard does not renew the login itself, because it could use a refresh token twice. It does not check the signature of the token. The API checks it on each call (`src/lib/auth/token.ts`).

## 6.5 Book a ride

```mermaid
sequenceDiagram
    participant R as "Rider Pages"
    participant M as "Map services"
    participant G as "API Gateway"

    R->>M: /rider: search a pickup and a drop-off
    M-->>R: places with coordinates
    R->>M: ask for the road between them
    alt road found
        M-->>R: line, distance and driving time
    else no answer
        R->>R: use the straight line and call it an estimate
    end
    R->>R: keep the planned trip in this tab
    loop /rider/choose: every 30 seconds
        R->>G: GET rides/quote for each vehicle type
        G-->>R: fare, legal ceiling, and vehicles that may not take this route
    end
    R->>R: choose a vehicle, alone or shared
    R->>G: POST rides with both ends and the distance
    G-->>R: the ride with its locked fare
    R->>R: open /rider/ride/{id}
```

Each step has its own page ([ADR-0018](../04-adr/0018-a-page-for-each-step-of-a-ride.md)). A price is shown only when it belongs to the chosen vehicle and places. While it is asked, the button cannot be pressed. When the API refuses the booking, the page stays and says why.

The map services are Google with a key, and Photon, Nominatim and OSRM without one ([ADR-0008](../04-adr/0008-openstreetmap-maps-without-a-google-key.md)). The API raises a distance that is shorter than the straight line, but it does not measure the road ([R-26](11-risks-and-technical-debt.md)).

## 6.6 Follow a ride live

```mermaid
sequenceDiagram
    participant R as "Rider Pages"
    participant T as "Ticket Route"
    participant A as "Bhorsha API"

    R->>T: POST /api/realtime/ticket
    T->>A: POST realtime/ticket with the access token
    A-->>T: ticket for 60 seconds
    T-->>R: ticket and its lifetime
    R->>A: open the socket /rider with the ticket
    R->>A: ride:join with the ride number
    R->>R: read the ride again
    loop while the ride runs
        A-->>R: ride:updated
        R->>R: read the ride again through the gateway
        A-->>R: driver:location or chat:message
        R->>R: show it at once
    end
    Note over R,A: when the socket is down, the page asks every 4 seconds and connects again with a new ticket
```

The page is `/rider/ride/{id}`. It takes the step of the ride from the answer of the API: the search, the driver on the way, the driver at the pickup, the trip, a breakdown, or the end (`ridePart` in `src/features/rider/logic.ts`). When a driver has the ride, the planned trip is deleted from the tab.

The page uses `ride:updated` only as a sign. It always reads the ride itself from the API, so a lost event cannot leave a wrong price (`src/features/trips/use-ride-live.ts`). The first try to connect again comes after 1 second, and the wait doubles up to 30 seconds (`src/features/realtime/live-state.ts`).

## 6.7 An SOS reaches the officers

```mermaid
sequenceDiagram
    participant R as "Rider Pages"
    participant G as "API Gateway"
    participant A as "Bhorsha API"
    participant O as "Ops Pages"

    R->>R: read the position when the dialog opens, wait 3 seconds at most
    R->>G: POST rides/{id}/sos, or POST sos without a ride
    G->>A: same call with the token
    A->>A: store the alert, send the email, hand over the text message
    A-->>R: result of each message, and a tracking link
    A-->>O: sos:alert on the socket /ops
    O->>G: GET sos
    G-->>O: the newest alerts
    O->>O: show the alert on every ops page
```

The rider sends it from the red button that is on every rider page, or from the page `/rider/sos`, where the button has to be held for one second. The page reads the position when it opens, and uses the ride that is on.

The page says when nobody was texted, and offers a call to 999 and the tracking link to share. No text message reaches a phone yet, because the API has no SMS gateway ([backend R21](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/02-arc42/11-risks-and-technical-debt.md)). The answer 429 means that the limit for repeats is reached. The page then says that help has already been told, not that the SOS failed (`src/features/safety/components/sos-button.tsx`).

## 6.8 Pay a ride with bKash

```mermaid
sequenceDiagram
    participant R as "Rider Pages"
    participant G as "API Gateway"
    participant K as "bKash"

    R->>G: start a payment for the ride, with an Idempotency-Key
    G-->>R: address of the bKash page
    R->>K: open that address
    K-->>R: back to /payments/return with the payment number and a status
    R->>G: GET payments/my, find the payment by its number
    loop while it is pending, every 4 seconds
        R->>G: ask the API to confirm the payment
        G-->>R: pending, paid, failed or expired
    end
    R->>R: show the result
```

The status in the address is only a hint. The API asks bKash for the real one. A payer who is not logged in sees what to do and a login link that keeps the address (`src/features/ledger/components/payment-result.tsx`).

## 6.9 Sign up with a texted code

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant G as "API Gateway"
    participant S as "Login Routes"
    participant A as "Bhorsha API"

    B->>B: check every field with the rules of the form
    B->>G: POST auth/otp with the phone, for a sign-up
    G->>A: same call
    A-->>B: masked phone, and the wait before a new code
    B->>B: ask for the 6-digit code
    B->>G: POST auth/register with the details and the code
    G->>A: same call
    alt code is right
        A-->>B: the new user
        B->>S: POST /api/session with phone and password
        S-->>B: cookies, and the home page of the role
    else code is wrong or too old
        A-->>B: error OTP_INVALID
        B->>B: show the error at the code field
    else phone or email is taken, or a field is wrong
        A-->>B: 409 or VALIDATION_FAILED
        B->>B: go back to the details
    end
```

Notable points:

- The account is made only with the right code. If only the login after it fails, the page sends the new user to `/login` (`src/features/identity/components/register-form.tsx`).
- The API gives the wait before a new code. The button counts it down for this phone number. Another number does not have to wait (`src/features/identity/use-texted-code.ts`).
- The API gives the same answer whether or not the phone has an account, so nobody can look up phone numbers.
- A password reset works the same way: `POST auth/otp` for a reset, then `POST auth/password/reset` with the code and the new password. The API then logs every device out. "Log in" deletes the cookies of this browser too, and opens the login page (`src/features/identity/components/reset-password-form.tsx`).
- The code reaches no phone yet, because the API has no SMS gateway ([backend R21](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/02-arc42/11-risks-and-technical-debt.md)).

## 6.10 Review a driver

```mermaid
sequenceDiagram
    participant O as "Ops Pages"
    participant P as "Server Rendering"
    participant G as "API Gateway"
    participant A as "Bhorsha API"

    O->>P: open the list of drivers
    P->>A: GET drivers and GET driver-documents
    A-->>P: drivers and papers that wait, the longest wait first
    P-->>O: the page with both lists
    O->>P: open one driver
    P->>A: GET drivers, page by page, until the driver is found
    P->>A: GET drivers/{id}/documents
    A-->>P: the driver, the papers that are needed, and every upload
    P-->>O: the page with the driver
    loop for each paper that waits
        O->>G: GET driver-documents/{id}/file
        G-->>O: the photo or the PDF
        O->>G: PATCH driver-documents/{id}, approve, or reject with a note
        G-->>O: the decided paper
    end
    O->>G: PATCH drivers/{id}/verify, verify, or reject with a reason
    G-->>O: the driver with the new state
```

Notable points:

- Only an Admin can do this. The Bhorsha API checks the role on every call, from the server and from the gateway.
- The server reads only the first data of each page. After that the browser reads again through the gateway ([6.12](#612-open-a-page-with-its-first-data)).
- The API has no route for one driver. So the page looks through the waiting drivers first, and then through all of them ([R-30](11-risks-and-technical-debt.md)).
- A decision about a paper is final. When the driver uploads a new copy, the approved one still counts until an Admin decides about the new one (`src/features/fleet/documents.ts`).
- The page warns when not every paper is approved. It does not stop the Admin from verifying (`src/features/fleet/components/ops-driver.tsx`).

## 6.11 Follow the city on the ops live map

```mermaid
sequenceDiagram
    participant O as "Ops Pages"
    participant P as "Server Rendering"
    participant G as "API Gateway"
    participant A as "Bhorsha API"

    O->>P: open the live map
    P->>A: GET ops/live and GET flood-reports
    A-->>P: online drivers, active rides and deep water
    P-->>O: the page with the numbers
    O->>O: load the map, and set the pins
    O->>A: open the socket /ops with a ticket
    O->>G: GET ops/live again, because earlier events are lost
    G-->>O: online drivers and active rides
    loop while the page is open
        A-->>O: driver:location or ride:updated
        O->>O: show it, or drop it if it is older than what the page knows
        O->>G: GET ops/live every 30 seconds, or every 10 seconds without the socket
        G-->>O: online drivers and active rides
    end
```

Notable points:

- A driver who goes offline sends no event. That is why the page reads everything again on a timer (`src/features/realtime/use-ops-live.ts`).
- The place of a waiting rider is not in `GET ops/live`. The page reads it from the list of rides, each time another ride waits (`src/features/realtime/reads.ts`).
- The map is made in the browser, because Leaflet needs one. It is loaded after the page (`src/features/realtime/components/live-map.tsx`).
- A driver without a position for 2 minutes turns grey and does not count as online (`src/features/realtime/live-state.ts`).
- All ops pages share one socket, because the API gives a login only a few tickets a minute (`src/features/realtime/ops-socket.tsx`). The ticket works as in [6.6](#66-follow-a-ride-live).

## 6.12 Open a page with its first data

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant P as "Server Rendering"
    participant A as "Bhorsha API"
    participant G as "API Gateway"

    B->>P: open a page of the ops console
    P-->>B: at once: the static frame with menu, heading and skeletons
    P->>P: read the token and the user from the cookies
    P->>A: GET what this page shows first, all at the same time
    alt the API answers within 8 seconds
        A-->>P: data
        P-->>B: the finished rows, streamed into the frame, with their data
        B->>B: put the data into the cache of TanStack Query
    else it does not answer, or the token has ended
        P-->>B: the page without data
        B->>G: renew the login if needed, and ask again
        G->>A: same call
        A-->>G: data
        G-->>B: data
    end
    Note over B,G: from now on the browser reads by itself, through the gateway
```

Notable points:

- Server and browser use the same description of a read (`Read` in `src/lib/api/read.ts`). So the browser finds what the server has read, and does not ask a second time.
- The server cannot renew a login, because a refresh token works only once and belongs to the browser. Then the browser does everything, as before.
- A link that Next.js loads ahead is a static file. It asks the API for nothing (`src/lib/api/prefetch.tsx`).
- Not every page works this way. [Rendering and speed](../parts/rendering-and-speed.md#every-page-and-the-reason) has the list, with the reasons and the measurements. The decision is in [ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md).

## 6.13 Open a page while the API sleeps

The API sleeps after 15 minutes without a call. Until it is awake, its host answers in its place: it refuses a call, or holds it.

```mermaid
sequenceDiagram
    participant B as "Browser App"
    participant S as "Next.js Server"
    participant H as "Host of the API"
    participant A as "Bhorsha API"

    B->>S: read the rides
    S->>H: same call
    H->>A: wake up, which takes about a minute
    H-->>S: 503 or 429 without JSON
    S-->>B: 503 SERVER_STARTING
    B->>B: show that the server is starting
    B->>H: one call without data, from the visitor's own address
    loop until the API is awake, for 3 minutes at most
        B->>S: GET /api/awake
        S->>H: ask the API, wait 30 seconds at most
        H-->>S: a refusal, or the answer of the API
        S-->>B: 503 SERVER_STARTING, or 204 when it is awake
    end
    B->>S: read the rides again
    S->>A: same call
    A-->>S: data
    S-->>B: data
```

Notable points:

- `SERVER_STARTING` means that the API has not seen the call. So it can be sent again without a risk.
- Reads, downloads, the login, the sign-up, the codes by SMS, the new password and the check of a payment wait like this (`whenAwake` in `src/lib/api/wake.ts`). Every other write is tried at once. When the host refuses it, the user reads why.
- When a call has no answer after a second, the browser asks `/api/awake` as well, because the host may be holding the call. The message comes when that question takes longer than 3 seconds.
- All calls of a page share one question, at most one every 5 seconds.
- The one call from the visitor's own address is for a host that refuses the server of the web app with 429. That server shares its address with other apps, and the host does not wake the API up for a caller that asks too often.
- When the API is down and not asleep, `/api/awake` answers 502. Nobody waits then, and the page shows the error.
- The welcome page and the pages before the login wake the API up as soon as they open. So a part of the minute is over before the visitor has typed a password.
- The decision and the other options are in [ADR-0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md).

**Evidence:** `src/app/api/`, `src/lib/api/client.ts`, `src/lib/api/prefetch.tsx`, `src/lib/api/keep-alive.ts`, `src/lib/api/wake.ts`, `src/proxy.ts`, `src/lib/auth/`, `src/features/rider/`, `src/features/trips/`, `src/features/realtime/`, `src/features/safety/`, `src/features/sos/`, `src/features/ledger/`, `src/features/identity/`, `src/features/fleet/`
