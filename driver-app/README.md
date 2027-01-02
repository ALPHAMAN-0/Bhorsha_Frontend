# Bhorsha Ride Driver App

The driver's screens for Bhorsha Ride (README §10, FR-DR). A Next.js app built as a
static export (ADR-003). Capacitor wraps the same `out/` folder as an Android app
(ADR-004).

The API decides everything: who may go online, who may join, what a ride costs.
The app asks, shows the answer, and says a refusal in plain words
(`lib/messages.ts` rewords the technical ones).

## Screens

Five tabs at the bottom. **SOS** is on every page, and a new ride or a rider
who wants to join comes up on any page, with the seconds left to answer.

| Screen                      | What a driver does there                                                                                                                                                                                                 | API                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `/login` `/signup` `/reset` | Log in. Sign up, or set a new password, with a code sent by text. Riders and staff are turned away.                                                                                                                      | `POST /auth/login`, `/auth/otp`, `/auth/register`, `/auth/password/reset`                                                               |
| **Drive** `/`               | A map with the driver on it, today's cash and what is owed. Go online or offline. The location goes out every 10 s, and every 4 s on a ride.                                                                             | `PATCH /drivers/me/status`, `PUT /drivers/me/location`                                                                                  |
| ↳ ride offer                | Fare, trip, time to the pickup, rough destination, 12 s to **Accept** or **Decline**. With dispatch off in the API, a list of the open rides nearby instead.                                                             | `GET /rides/open`, `POST /rides/:id/accept`, `POST /dispatch/offers/:id/decline`                                                        |
| ↳ on a ride                 | **I have arrived**, pick up with the rider's 4-digit PIN, drop off, no-show after 5 minutes, cancel before anyone is on board, a chat with each rider on its own page, map links.                                        | `GET /rides/my`, `POST /rides/:id/arrive`, `…/passengers/:pid/pickup`, `…/dropoff`, `…/no-show`, `/rides/:id/cancel`, `/rides/:id/chat` |
| ↳ after a drop-off          | The cash to take, change that could not be given, stars for the rider.                                                                                                                                                   | `POST …/passengers/:pid/change`, `POST /ratings`                                                                                        |
| ↳ breakdown                 | **Breakdown** opens **Report a problem**: the driver picks what happened, and drivers nearby are asked. Then it shows who took over. They see the riders who are stuck and can take them on.                             | `POST /rides/:id/breakdown`, `GET /rides/:id/handover`, `GET /handovers/open`, `POST /rides/:id/handover/accept`                        |
| ↳ going home                | Only rides towards home, for 2 hours, twice a day.                                                                                                                                                                       | `/drivers/me/heading-home`                                                                                                              |
| **Share** `/share`          | Offer empty seats on a route, or stop the offer. On a ride: ask a rider who is alone to share (60 s to answer), invite a rider who waits nearby.                                                                         | `/route-offers`, `/rides/:id/share-prompt`, `/rides/:id/invites`, `/join-requests`                                                      |
| **Floods** `/flood`         | Floods within 5 km: report one, confirm or deny others.                                                                                                                                                                  | `/flood-reports`                                                                                                                        |
| **Earnings** `/earnings`    | Cash kept today, in 7 or 30 days, a bar for each of the last 7 days, the times of day that bring rides, the last trips, commission, what is owed, and paying it by bKash. The checkout comes back to `/payments/return`. | `GET /drivers/me/earnings`, `GET /rides/my`, `POST /drivers/me/dues/settle`, `/payments`                                                |
| **Account** `/account`      | Name, phone and whether the driver is verified, documents, vehicles, emergency contact, log out, and the pages below.                                                                                                    | `/users/me/emergency-contact`, `POST /auth/logout`                                                                                      |
| ↳ `/papers`                 | What is needed, sent, approved or rejected (and why). Photos are made smaller before they are sent.                                                                                                                      | `/drivers/me/documents`                                                                                                                 |
| ↳ `/vehicles`               | Add, change the plate, remove.                                                                                                                                                                                           | `/vehicles`                                                                                                                             |
| ↳ `/trips`                  | Past rides, and rating a rider later.                                                                                                                                                                                    | `GET /rides/my`                                                                                                                         |
| ↳ `/strikes`                | Trust: how many strikes count, an appeal and what came of it, suspensions, and how many papers are approved.                                                                                                             | `GET /strikes/my`, `POST /strikes/:id/appeals`, `GET /users/me/suspensions`                                                             |

If the location stops for 2 minutes, the API sets the driver offline
(`DRIVER_OFFLINE_AFTER_SECONDS`), and the app says so.

## Run it

The API must be running first. Its `.env` needs this app's address in two
places; `bhorsha/.env.example` in Bhorsha_Backend has both:

```bash
CORS_ORIGINS=http://localhost:3001,http://localhost:3003
DRIVER_PAYMENT_RETURN_URL=http://localhost:3003/payments/return
```

```bash
cd driver-app
pnpm install
cp .env.example .env.local     # NEXT_PUBLIC_API_URL = the API's /api/v1 address
pnpm dev                       # http://localhost:3003
```

Demo driver (seed data): Karim, `+8801911000005`, password `Bhorsha@123`.
Go online, open **No GPS?** and choose a place near the rider's pickup, then
book a ride there as a rider.

Locally no text is really sent and no money moves: the codes are in the API's
log (`SMS_PROVIDER=console`), and the test checkout pays as soon as it opens
(`PAYMENT_PROVIDER=fake`).

## With Docker

No Node needed, only Docker. The API runs as above, or in its own container.

```bash
cd driver-app
docker build -t bhorsha-driver-app .
docker run --rm -p 3003:8080 bhorsha-driver-app      # http://localhost:3003
```

- **Two stages build, the last one serves:** Node installs and builds the pages,
  and the final image has only those pages and nginx (`nginx.conf`).
- **Not root:** nginx runs as its own user and listens on 8080.
- **No secrets:** `.dockerignore` lets in only what the build needs, never an
  `.env` file. The API's address is not a secret and is built into the pages. For
  another one: `--build-arg NEXT_PUBLIC_API_URL=https://…/api/v1`.

## The Android app

`android/` is the Android project. It needs Node 24, a JDK and the Android SDK
(Android Studio brings both).

```bash
pnpm android:sync     # builds the pages and copies them into android/
pnpm android:open     # opens it in Android Studio: Run puts it on a phone
```

- **The API address** is built in: `NEXT_PUBLIC_API_URL` in `.env.local`. A phone
  cannot reach `localhost` on your laptop, so use the laptop's address on the same
  Wi-Fi, such as `http://192.168.0.10:3000/api/v1`. Only the debug build may use
  `http`; a release needs `https`.
- **`CORS_ORIGINS` of the API** needs the app's own address: `http://localhost` with
  an `http` API, `https://localhost` with an `https` one.
- **While the driver is online** a notification stays up, and the location goes out
  with the phone locked (`lib/position.ts`, `lib/phoneFetch.ts`). A ride offer comes
  as a notification when the app is not on screen (`lib/alerts.ts`).
- **`PagesClient.java`** opens each page at its own address. Without it Capacitor
  answers `/login/` and every other page with the first one.

## Check it

```bash
pnpm typecheck
pnpm lint
pnpm test      # unit tests for the logic in lib/
pnpm build     # static site in out/
```

## From a push to the live app

`.github/workflows/ci.yml` does this on every push and pull request:

1. Install, types, lint, tests and build.
2. Only when that is green: build the Docker image, start it, and check that it is
   healthy, answers its pages and is not root.

On `main` it goes on: it publishes the image as
`ghcr.io/alphaman-0/bhorsha-driver-app` and deploys the app to Vercel. A red check
stops both, and the live app stays as it was.

**Once, by the owner of the Vercel team:** the deploy job is skipped until Vercel
trusts the workflow with this project too, and the repository knows its number. No
key is stored on GitHub.

```bash
vercel oidc-policies list --scope <team>          # the id of bhorsha-web-from-main
vercel oidc-policies update <id> --project bhorsha-frontend,bhorsha-driver-app --scope <team>
gh variable set VERCEL_DRIVER_PROJECT_ID --body <id of the project bhorsha-driver-app>
```

Change the policy that is there instead of adding one: when two policies fit the
same workflow, Vercel refuses both deployments.

## How it stays up to date

The API is the truth. The `/driver` socket only says that something changed, or
brings an offer or a message sooner; the app also asks the API at a steady
pace, so it works without the socket too, a few seconds later.

| Asked again every                                          | With the socket | Without it |
| ---------------------------------------------------------- | --------------- | ---------- |
| The driver and the ride                                    | 15 s            | 5 s        |
| Ride offers, or the open list                              | 4 s             | 3 s        |
| Chats                                                      | 20 s            | 5 s        |
| Riders who want to join, while someone may ask (else 10 s) | 6 s             | 3 s        |

`DriverProvider` keeps all this going on every page, so the location, offers
and messages do not stop when the driver looks at their earnings.

**The login.** An access token lasts 15 minutes. When the API refuses it, the
app swaps its refresh token for a new pair and sends the call once more, with
the same `Idempotency-Key`. A refresh token works once, so all calls and all
open tabs share one refresh. An account has one login: logging in on another
phone ends this one, and the login page says why.

**Sending twice.** Every call that changes something carries an
`Idempotency-Key`. When an answer gets lost, trying again uses the same key, so
a ride is not accepted twice and dues are not paid twice.

## Layout

```
src/
  app/(auth)/     /login, /signup, /reset
  app/(driver)/   every page that needs a login; layout.tsx holds the provider and the tabs
  components/     one file for each page or card; DriverProvider, Shell (top bar, tabs, notices),
                  AskSheet (offers and join requests), ui (small shared parts)
  hooks/          the heartbeat, offers, join requests, chats, the socket, and small helpers
  lib/            no React: api.ts (every API call), refresh.ts, socket.ts, keyring.ts
                  (Idempotency-Key), rides.ts, offers.ts, sharing.ts, money.ts, types.ts …
```

## Forms

Every form is checked in the app before it is sent, and again by the API.

- `lib/schemas.ts` holds one Zod schema for each form, with the same limits as the
  API's DTOs, and the types of what is sent.
- `hooks/useForm.ts` runs the schema. Nothing is sent until every field passes. Each
  problem shows under its field, and the first wrong field gets the focus.
- `lib/refusals.ts` puts what the API refuses beside the field it is about: a 400 that
  names fields, a wrong code, or a 409 for a phone, email, licence or plate that is
  taken. Any other refusal shows above the button.
- The button is off while the form is being sent, so nothing goes twice.

When a limit changes in a DTO, change it in `lib/schemas.ts` too.

## Speed

A page fetches only what it shows. `pnpm size`, after `pnpm build`, lists the scripts and
styles each page asks for, gzipped.

| Page     | Scripts before | Scripts after | Styles before | Styles after |
| -------- | -------------- | ------------- | ------------- | ------------ |
| Account  | 207.6 kB       | 175.6 kB      | 10.0 kB       | 7.4 kB       |
| Earnings | 209.0 kB       | 177.0 kB      | 10.0 kB       | 7.4 kB       |
| Trust    | 207.5 kB       | 175.5 kB      | 10.0 kB       | 7.4 kB       |
| Trips    | 206.9 kB       | 174.7 kB      | 10.0 kB       | 7.4 kB       |
| Drive    | 216.2 kB       | 216.6 kB      | 10.0 kB       | 7.4 kB       |
| Login    | 181.0 kB       | 184.0 kB      | 7.4 kB        | 7.4 kB       |

- `next/dynamic` fetches the map only where it shows, and the contact, dues, appeal and
  past-ride rating forms when they are opened: Zod comes with a form. The pages whose form
  is always there (login, vehicles, floods, chat, documents) still start with Zod.
- When such a part cannot be fetched, the page goes on: an SOS shows without its map.
- `next/image` shows the photo of a paper in its real size, so nothing jumps. It does not
  make the file smaller: a static site has no image server, and the photo is private. The
  app shrinks a big photo before it sends it.
- `next/font` puts the fonts in the build, so no other site is asked for them.

## Limits that come from the API

- With dispatch on (the default) the API lists only the driver's own offers, so
  there are no waiting riders to invite.
- The jam protection paid for a slow trip comes only with the answer to the
  drop-off. If that answer is lost, the app reads the cash to take from the ride,
  and the jam protection shows only on the earnings page.
- Most refusals have no code of their own, so the rewording and the links next to
  them (**See why**, **Pay what you owe**) match the API's English text. If that
  text changes, the driver sees the API's sentence as it is.

## Not in this version

- In a browser the page must stay open: only the Android app goes on in the
  background.
- In the Android app: push messages (when Android has closed the app, no offer comes
  in), the login in the phone's secure storage (now `localStorage`), opening a paper
  that is a PDF, and coming back from the bKash checkout by itself.
- The route on the map: it shows the driver and the next stop, and the way there
  opens in OpenStreetMap. The map uses OpenStreetMap's own free tiles, which are for
  light use only: a real launch needs a paid map or our own tile server.
- Address search: places come from a list of known areas in Dhaka, or a typed
  latitude and longitude.
- Bangla: the app is in English only.
