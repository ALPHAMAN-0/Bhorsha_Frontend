# The `siam` part: shared design, sign-up, Admin pages and hosting

This page documents one part of the web app: the work of the branch `siam`. The list of pages comes from the team's work distribution of 2026-12-25. The look comes from the Penpot file "Bhorsha v2". Both are outside this repository. The code was read at commit `a1275ec`, and the design on 2026-12-28.

In short:

- Every page of this part is built. No page has the v2 design yet.
- The shared design comes first, because the pages of the other parts use it too.
- Three pages do less than the list asks. The dashboard shows links instead of numbers, the live map needs a Google key, and users cannot be searched by name or phone.
- The design shows some things that the API does not have, or leaves out things that the API needs. The table [What the v2 design changes](#what-the-v2-design-changes) lists them. Settle these points before the pages are restyled.
- The web app and the driver app are not online yet. The API is.

## What is in this part

"Built" means that the code is complete and CI passes. It says nothing about the design. The pages were not opened in a browser for this document.

| Screen | Item | Address | Who | State | Automated test |
|--------|------|---------|-----|-------|----------------|
| – | [Shared design](#the-shared-design) | All pages | Everyone | Partly: the components work, the v2 look is missing | `src/components/ui/dialog.test.tsx`, `src/features/ops/list.test.tsx` |
| – | [Ops menu and layout](#ops-menu-and-layout) | `/ops/*` | Support Officer, Admin | Built | `src/proxy.test.ts`, `src/features/ops/ops-tiles.test.ts` |
| R01 | [Welcome](#r01-welcome) | `/` | Visitor | Built | None |
| R02 | [Sign up](#r02-sign-up-and-r03-enter-code) | `/register` | Visitor | Built | `src/lib/phone.test.ts` (the phone rule only) |
| R03 | [Enter code](#r02-sign-up-and-r03-enter-code) | `/register`, second step | Visitor | Built | None |
| – | [Profile](#profile-and-password) | `/account` | Every role | Built | `src/features/account/account.test.tsx` (the emergency contact) |
| – | [Reset password](#profile-and-password) | `/reset-password` | Everyone | Built | None |
| O01 | [Ops sign in](#o01-ops-sign-in) | `/login` | Support Officer, Admin | Built, shared with riders and drivers | `src/app/api/session/session-routes.test.ts` (the routes, not the form) |
| O02 | [Dashboard](#o02-dashboard) | `/ops` | Support Officer, Admin | Partly: only the SOS tile has live data | `src/features/ops/ops-tiles.test.ts`, `src/features/sos/sos.test.ts` |
| O03 | [Live map](#o03-live-map) | `/ops/live` | Support Officer, Admin | Partly: the map needs a Google key | `src/features/realtime/live-state.test.ts`, `src/features/realtime/use-ops-live.test.tsx`, `src/features/realtime/ops-socket.test.tsx` |
| O12 | [Drivers](#o12-drivers-and-o13-review-a-driver) | `/ops/drivers` | Admin | Built | `src/features/fleet/documents.test.ts` (the order of papers and drivers) |
| O13 | [Review a driver](#o12-drivers-and-o13-review-a-driver) | `/ops/drivers/{id}` | Admin | Built | `src/features/fleet/documents.test.ts` |
| O14 | [Users](#o14-users-and-o15-add-staff-account) | `/ops/users`, `/ops/users/{id}` | Admin | Partly: no search by name or phone | `src/features/users/filters.test.ts` |
| O15 | [Add staff account](#o14-users-and-o15-add-staff-account) | Dialog on `/ops/users` | Admin | Built | None |
| O16 | [Fare rules](#o16-fare-rules) | `/ops/fare-rules` | Admin | Built | `src/features/fares/fares.test.ts` (what is sent) |
| O17 | [Flood reports](#o17-flood-reports-and-zones) | `/ops/zones`, `/ops/zones/new` | Support Officer, Admin | Built | `src/features/zones/zones.test.ts` (the rules of the form) |
| – | [Payments](#payments) | `/ops/payments`, `/ops/payments/{id}` | Support Officer, Admin | Built | `src/features/ledger/filters.test.ts` (the filters) |
| – | [Dispatch](#dispatch) | `/ops/dispatch` | Support Officer, Admin | Built | `src/features/dispatch/filters.test.ts` (filters, paging and grouping) |
| – | [Merging and hosting](#merging-and-hosting) | – | Maintainer | Partly: everything is merged, the two apps are not hosted | `.github/workflows/ci.yml` checks every pull request |

The requirements behind these pages are in the [traceability matrix](../05-rtm/README.md): FR-01 to FR-04, FR-08, FR-27, FR-41, FR-43, FR-45, FR-46, FR-51, FR-53, FR-54, FR-56 to FR-60 and NFR-22.

## The shared design

### What exists today

These components are ready for every page. Use them instead of new ones. Then a change of the look is made in one place.

| Need | Use | File |
|------|-----|------|
| A button, or a link that looks like one | `Button`, `ButtonLink`. Four variants: primary, secondary, danger, ghost. `loading` blocks a second press. | `src/components/ui/button.tsx` |
| A box with a title | `Card`, `CardHeader`, `CardBody`, `DetailList` | `src/components/ui/card.tsx` |
| A form field | `Field` around `Input`, `Select` or `Textarea`. It shows the label, and the hint or the error. `Segmented` for a choice between a few options. | `src/components/ui/field.tsx` |
| A table | `Table`, `THead`, `TBody`, `TH`, `TD`, `Pagination`. It scrolls sideways on a small screen. | `src/components/ui/table.tsx` |
| A status | `StatusBadge` picks the colour from the status word of the API. `Badge` is for everything else. | `src/components/ui/badge.tsx` |
| A message | `Alert`, and `ErrorAlert` for an error of the API, with the reference for support | `src/components/ui/alert.tsx` |
| A dialog | `Dialog` | `src/components/ui/dialog.tsx` |
| Loading, or nothing to show | `Spinner`, `Skeleton`, `PageSkeleton`, `EmptyState` | `src/components/ui/feedback.tsx` |
| A private photo or PDF | `FilePreview`, `DownloadButton` | `src/components/ui/file-preview.tsx`, `src/components/ui/download-button.tsx` |
| The frame of a page | `AppShell` after the login, `AuthFrame` before it, `PageHeader` for the title | `src/components/layout/` |
| A list in the ops console | `ListState`, `FilterBar`, `FilterSelect`, `FilterNumber`, `FilterDay`, `ConfirmDialog`, `ReasonDialog`, `UserRef`, `useUrlFilters` | `src/features/ops/` |

### The v2 values

The values were read from the ops console and the rider app in the Penpot file. The right column is what the web app has now.

| Use | v2 design | Web app today |
|-----|-----------|---------------|
| Font | Plus Jakarta Sans, and Hind Siliguri for Bangla | Geist |
| Brand: buttons, links, the active link of the menu | `#0b7266` | `teal-700`, `teal-800` |
| Sidebar of the ops console | `#0c3e3a`, with the user's box in `#0b4b45` | White |
| Background of the page | `#fafbfb` in the ops console, `#ffffff` in the rider app | `slate-50` |
| Text | `#131a1a`, and `#4d5757` for less important text | `slate-900`, and `slate-500` or `slate-600` |
| Lines | `#eaeeee` between rows, `#dce1e1` around fields and white buttons | `slate-100` to `slate-300` |
| Head of a table | `#f3f5f5`, normal letters | `slate-50`, capital letters |
| Good | `#146938` on `#eef9f1` | `emerald` |
| Information | `#1d4b9a` on `#eef5fe` | `sky` |
| Warning | `#a2500a` on `#fff7e8` | `amber` |
| Danger | `#a3231b` on `#fdf2f1` | `rose` |
| Buttons | Fully round, 44 or 56 px high | 8 px corners, 32, 40 or 48 px high |
| Fields | 12 px corners, 48 px high in the ops console and 55 px in the rider app | 8 px corners, 40 px high |
| Cards | 12 px corners in the ops console, 16 px in the rider app | 12 px corners |
| Filters | Round chips, 36 px high. The chosen one is `#eef8f6` with the line `#1a8c7c`. | Select boxes |
| Title of a page | 24 px, bold | Set in `src/components/layout/page-header.tsx` |

The rider screens are drawn for a phone (390 × 844), and the ops screens for a wide screen (1440 × 900). The web app has to work on both sizes, so the other size needs a choice of its own.

### What is missing

- There are no colour tokens. `src/app/globals.css` has only the two fonts. The colours are typed into the components as Tailwind names: 82 files under `src/` do this, and 15 of them are shared components ([R-35](../02-arc42/11-risks-and-technical-debt.md)).
- The maps have their own hex colours, in `src/features/geo/components/ride-map.tsx`, `src/features/geo/components/route-line.tsx`, `src/features/realtime/components/live-map.tsx`, `src/features/trips/components/dhaka-map.tsx` and `src/features/zones/components/zone-map.tsx`.
- The driver app already has the v2 fonts and its own tokens in `driver-app/src/app/globals.css`. The brand, text and line colours are the v2 values. Its page background and its danger and warning colours are not the ones in the table above.

A first step that changes no page (suggestion): put the v2 colours as `--color-…` variables into an `@theme` block of `src/app/globals.css`. Tailwind makes classes from them, for example `bg-brand` from `--color-brand` ([Tailwind docs](https://tailwindcss.com/docs/theme)). Then change the shared components, and the pages last.

## How each page works today

### Ops menu and layout

- `src/app/ops/layout.tsx` gives every ops page the same frame, one shared live connection and the SOS alerts.
- All links are in one list, `src/components/layout/nav-config.ts`. A Support Officer gets 11 links and an Admin 14. Users, Drivers and Fare rules are for Admins only.
- The menu is a sidebar on a wide screen, and a row in the header on a small one (`src/components/layout/app-shell.tsx`).
- The page guard sends a Support Officer away from an Admin page ([§6.4](../02-arc42/06-runtime-view.md#64-open-a-protected-page)). The API checks the role again on every call.

### R01 Welcome

- A visitor sees five promises of the platform and an example fare, with links to log in, to sign up as a rider or as a driver, and to the staff login.
- A user who is logged in goes straight to their own area.
- The example fare is typed in the page ([R-14](../02-arc42/11-risks-and-technical-debt.md)).
- Code: `src/app/page.tsx`. It calls no API.

### R02 Sign up and R03 Enter code

- Both screens are steps of one page, `/register`. The flow is in [§6.9](../02-arc42/06-runtime-view.md#69-sign-up-with-a-texted-code).
- The first step asks for rider or driver, full name, a Bangladeshi mobile number, an email (optional), the licence number (drivers only) and a password of 8 to 72 characters.
- The second step asks for the 6-digit code from the text message. It is valid for 5 minutes.
- API: `POST /auth/otp`, `POST /auth/register`, then the login through `/api/session`.
- Code: `src/features/identity/components/register-form.tsx`, `src/features/identity/components/code-sent-note.tsx`, `src/features/identity/components/fields.tsx`, `src/features/identity/use-texted-code.ts`.
- Limit: the code reaches no phone yet, because the API has no SMS gateway ([backend R21](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/02-arc42/11-risks-and-technical-debt.md)). In development it is in the API's log.

### Profile and password

- `/account` is for every role. It has the name and the email, the phone number (read only), the emergency contact, and a notice while the account is suspended. A rider also finds women-only sharing there, once the API switches it on.
- `/reset-password` is open to everyone. It texts a code to the phone and then takes a new password. After that, every device is logged out.
- API: `PATCH /users/{id}`, `/users/me/emergency-contact`, `/users/me/gender`, `GET /users/me/suspensions`, `POST /auth/otp`, `POST /auth/password/reset`.
- Code: `src/features/account/components/profile.tsx`, `src/features/identity/components/reset-password-form.tsx`.
- Limit: only the login page links to `/reset-password`. A user who is logged in finds no way to change the password on `/account`.
- Limit: the notice comes from the list of strike suspensions. An account that an Admin suspends by hand has no entry in that list, so its owner sees no notice on `/account`.

### O01 Ops sign in

- Staff use the same page as riders and drivers, `/login`, with phone and password. Both staff roles land on `/ops`. The flow is in [§6.1](../02-arc42/06-runtime-view.md#61-log-in).
- After a login, the page goes back to the address that the user wanted, but only inside this site.
- The page offers demo logins in development. A production build shows them only when `NEXT_PUBLIC_DEMO_ACCOUNTS` is `true` ([R-16](../02-arc42/11-risks-and-technical-debt.md)).
- Code: `src/features/identity/components/login-form.tsx`, `src/app/api/session/route.ts`, `src/lib/auth/roles.ts`.

### O02 Dashboard

- `/ops` shows a tile for each page of the menu: 10 for a Support Officer and 13 for an Admin. Each tile is a link with one fixed sentence.
- Only the SOS tile has live data: the number of alerts in the last 24 hours, and the newest one.
- The list asks for "what needs attention now". That is not there yet, so FR-45 is `Partial`.
- API: `GET /sos`. Code: `src/features/ops/ops-tiles.tsx`, `src/features/sos/sos.ts`.

### O03 Live map

- The page reads all online drivers and active rides once, and then follows them over the live connection. The flow is in [§6.11](../02-arc42/06-runtime-view.md#611-follow-the-city-on-the-ops-live-map).
- With a Google key, each driver is a pin: teal when free, violet on a ride, grey after 2 minutes without a position. Without a key there is no map, only the two tables ([R-20](../02-arc42/11-risks-and-technical-debt.md)).
- The tables show the online drivers, with a filter by vehicle type, and the active rides. A ride links to its timeline on the Dispatch page.
- The page says whether the connection is live, and has a Reload button.
- API: `GET /ops/live` and the socket namespace `/ops`.
- Code: `src/features/realtime/components/live-console.tsx`, `src/features/realtime/components/live-map.tsx`, `src/features/realtime/use-ops-live.ts`, `src/features/realtime/live-state.ts`.

### O12 Drivers and O13 Review a driver

- `/ops/drivers` has two lists. The first has the papers that wait for a decision, grouped by driver, the longest wait first. The second has all drivers, with a filter by verification.
- `/ops/drivers/{id}` shows the papers of one driver: driving licence and National ID, and for each vehicle the registration, the fitness certificate and the tax token. The flow is in [§6.10](../02-arc42/06-runtime-view.md#610-review-a-driver).
- The Admin approves or rejects each paper. A rejection needs a note, which the driver sees. The decision about a paper is final, but the driver can upload a new copy.
- Then the Admin verifies the driver, or rejects them with a reason. A verified driver can go online at once. The page warns when not every paper is approved, but it does not stop the Admin. A verification can be taken back.
- API: `GET /driver-documents`, `GET /drivers`, `GET /drivers/{id}/documents`, `GET /driver-documents/{id}/file`, `PATCH /driver-documents/{id}`, `PATCH /drivers/{id}/verify`.
- Code: `src/features/fleet/components/ops-drivers.tsx`, `src/features/fleet/components/ops-driver.tsx`, `src/features/fleet/components/driver-papers.tsx`, `src/features/fleet/documents.ts`.

### O14 Users and O15 Add staff account

- `/ops/users` lists all accounts, 20 on a page, with filters by role and by status. It can also open a user by number. There is no search by name or phone, because the API has none.
- `/ops/users/{id}` changes the name, the email and the role, suspends for 1, 3, 7 or 30 days, ends a suspension, and deactivates or reactivates the account. A deactivated user is logged out everywhere, and nothing is deleted.
- A driver stays a driver, and nobody changes their own role or status. The page warns before a rider joins the staff.
- The button "New staff account" on `/ops/users` opens a dialog: role (Support Officer or Admin), name, phone, email (optional) and a first password. Then the page of the new user opens.
- API: `GET /users`, `POST /users`, `GET /users/{id}`, `PATCH /users/{id}`, `GET /users/{id}/suspensions`.
- Code: `src/features/users/components/ops-users.tsx`, `src/features/users/components/ops-user.tsx`, `src/features/users/components/user-suspensions.tsx`, `src/features/users/filters.ts`.

### O16 Fare rules

- `/ops/fare-rules` shows the prices of each vehicle type next to the legal limit: the first kilometres, each kilometre after, each minute (0 turns it off) and the discount for a shared ride.
- The form does not accept a price above the legal limit. The API gives the limits.
- Each change makes a new version. New prices count for new bookings only. The page lists all versions.
- API: `GET /fare-rules`, `PATCH /fare-rules/{id}`, `GET /fare-rules/history`.
- Code: `src/features/fares/components/fare-rules.tsx`, `src/features/fares/fares.ts`, `src/features/fares/hooks.ts`.

### O17 Flood reports and zones

- `/ops/zones` has two tabs, each with a Leaflet map above the list: no-entry zones and flood reports.
- A zone is a circle or a polygon that some vehicle types may not enter, with a start, an end and a reason that riders see. Officers make a zone on `/ops/zones/new`. Later they can change the vehicle types, the times and the reason, or remove the zone.
- Flood reports come from riders and drivers. The API confirms them by votes, or at once when the reporter is a trusted driver. Officers cannot confirm or reject one. A report ends after 3 hours. Only an Admin can remove a false report, with a reason.
- API: `/zone-rules`, `GET /flood-reports`, `DELETE /flood-reports/{id}`.
- Code: `src/features/zones/components/ops-zones.tsx`, `src/features/zones/components/new-zone.tsx`, `src/features/zones/components/flood-rows.tsx`, `src/features/zones/components/zone-map.tsx`, `src/features/zones/zones.ts`.

### Payments

- `/ops/payments` lists the bKash payments with filters by status and purpose, and the results of the nightly checks.
- `/ops/payments/{id}` shows one payment. Officers can refund all or a part of it, with a reason and a case number (optional).
- Only an Admin can record the result of an unclear refund, or run the check of a day again.
- API: `GET /payments`, `GET /payments/{id}`, `POST /payments/{id}/refund`, `POST /payments/refunds/{id}/resolve`, `/payments/reconciliations`.
- Code: `src/features/ledger/components/ops-payments.tsx`, `src/features/ledger/components/ops-payment.tsx`, `src/features/ledger/components/refund-dialog.tsx`, `src/features/ledger/components/reconciliations.tsx`.
- Limit: nobody has tried this with the real bKash ([R-31](../02-arc42/11-risks-and-technical-debt.md)).

### Dispatch

- `/ops/dispatch` lists which drivers were offered a ride and what they answered, the newest first, with filters by ride, driver and status.
- With `?rideId=` in the address, it shows the timeline of one ride, round by round.
- API: `GET /dispatch/attempts`, `GET /dispatch/rides/{rideId}`.
- Code: `src/features/dispatch/components/dispatch-inspector.tsx`, `src/features/dispatch/filters.ts`.

### Merging and hosting

- **Merging.** `main` is protected. A change needs a pull request, and only the owner of the repository can merge it. On 2026-12-28 all six pull requests were merged, and no other branch had work that was not in `main`.
- CI checks the web app and the driver app on every push and pull request. GitHub does not ask for a green CI before a merge ([R-36](../02-arc42/11-risks-and-technical-debt.md)), so look at the result before you merge.
- **Hosting.** The API is online. The web app and the driver app are not ([R-24](../02-arc42/11-risks-and-technical-debt.md)). What each of them needs is in [§7 Hosting](../02-arc42/07-deployment-view.md#hosting).
- The driver app is in this repository and in Bhorsha_Backend. The two copies are not the same ([R-37](../02-arc42/11-risks-and-technical-debt.md)). Decide which one goes online.

## What the v2 design changes

This table compares the screens in Penpot with the code. The last column says what each point needs:

- **Page:** it can be built in this repository now.
- **API:** the API has to give or accept the data first.
- **Decision:** the design does not fit the app or the API. The team has to choose.

| Screen | The design shows | The app today | Needs |
|--------|------------------|---------------|-------|
| Menu | A dark green sidebar from top to bottom, with the user at its foot and a group "Admin only" | A white menu below a header | Page |
| Menu | 7 links for a Support Officer and 11 for an Admin. None for Payments and Dispatch. Strikes and appeals are one link. | 11 and 14 links | Decision: where Payments and Dispatch go |
| Menu, O17 | Flood reports are in the group "Admin only". No screen shows the no-entry zones. | A Support Officer can open both, and can make a zone | Decision: who sees them, and where the zones go |
| R01 | A map with a route, one sentence, "Create account" and "I already have an account" | Promises, an example fare, and links for drivers and staff | Decision: where drivers and staff start |
| R02 | Full name, phone with +880 in front, gender (optional). No password, no email, and no choice between rider and driver. | A password, because the API needs one. No gender. | Decision: where the password goes. The work distribution asks for one. |
| R02 | The gender question | It is on `/account`, and only while women-only sharing is on | API: it takes the gender only from a rider who is logged in, and refuses it while women-only sharing is off |
| R02 | A line about the Terms and the Privacy Policy | These pages do not exist | Decision: who writes the texts |
| R03 | A screen of its own, with six boxes for the digits | One field, on the same page | Page |
| O01 | A login page only for staff, with "Lost your password? Ask an Admin to reset it." | One login for everyone. Staff reset a password with a texted code. An Admin cannot set a password for someone else. | Decision: change the sentence, or add this to the API |
| O02 | A red SOS bar, rides now, drivers online, open cases, appeals waiting, and a table of cases | Tiles with links | Page: `GET /sos`, `GET /ops/live`, `GET /cases` and `GET /appeals` have the data. Cases and appeals stop at 100 rows ([R-30](../02-arc42/11-risks-and-technical-debt.md)). |
| O02 | Rides per hour, the time to find a driver, requests matched, rides cancelled, and the number of verified drivers for a Support Officer | Nothing | API: it does not give these numbers |
| O03 | A map over the whole page, filters for free drivers, rides, SOS and flooded roads, and a card for a new SOS | A map above two tables, with a filter by vehicle type | Page: `GET /sos` and `GET /flood-reports` have the positions |
| O03 | Riders who wait for a driver | Not shown | API: the rides in `GET /ops/live` have no position |
| O12 | Search by name, phone or licence. The vehicle, the number of papers and the wait of each driver. | No search. One entry for each paper that waits. | API: `GET /drivers` has no search, no vehicle and no number of papers |
| O13 | Insurance and a photo with the vehicle. A "valid until" date. No fitness certificate. | Five kinds of papers, with the fitness certificate. No date. | Decision: change the drawing, or add the papers and the date to the API |
| O14 | Search by name or phone. One tab for all staff. | Filters by role and status | API: `GET /users` has no search, and filters by one role at a time |
| O15 | A page of its own, with a list of what a Support Officer can do | A dialog with the same fields | Page |
| O16 | The form on the page, and the cost of a 10 km ride as an example | The form in a dialog, no example | Page. For the example, the API has to work out the fare, because the web app holds no fare formula ([ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md)). |
| O17 | The name of the road and the depth of the water | The position and the note of the reporter | API: a report has no road name and no depth |
| O17 | The status "Looks false" | "Not confirmed", with the votes | Page: the votes are there |
| No screen | Nothing for the rider's login, `/reset-password`, `/account`, Payments, Dispatch and the no-entry zones | These pages exist | Decision: draw them, or build them from the shared components |

## Order of work

This order is a suggestion. Only the first step comes from the work distribution.

1. **Shared design.** Put the v2 colours and fonts into `src/app/globals.css` and `src/app/layout.tsx`. Then change the shared components, the ops menu and `AuthFrame`. Tell the other parts when it is on `main`.
2. **Open points.** Settle the rows marked "Decision", and ask early for the rows marked "API".
3. **Hosting.** Put the web app and the driver app online. This does not need the new design, and problems with cookies, addresses and payments show up early.
4. **Pages.** R01 to R03 and the login first, then the dashboard, the live map and the Admin pages.
5. **Tests.** Add tests for the login, sign-up, reset and staff forms, which have none ([R-21](../02-arc42/11-risks-and-technical-debt.md)).
6. **Merging.** Check and merge the pull requests of all parts, during the whole time.

**Evidence:** `src/app/`, `src/app/globals.css`, `src/components/ui/`, `src/components/layout/`, `src/features/ops/`, `src/features/identity/`, `src/features/account/`, `src/features/realtime/`, `src/features/fleet/`, `src/features/users/`, `src/features/fares/`, `src/features/zones/`, `src/features/ledger/`, `src/features/dispatch/`, `src/features/sos/`, `src/proxy.ts`, `src/lib/auth/roles.ts`, `driver-app/src/app/globals.css`, `.github/workflows/ci.yml`, `README.md`, the controllers of Bhorsha_Backend, and the Penpot file "Bhorsha v2"
