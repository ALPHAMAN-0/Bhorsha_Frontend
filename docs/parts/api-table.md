# The API table: every address with its page, its action and its role

This page joins the API tables of all parts. It has all 137 addresses of the Bhorsha API. For each one it says which page uses it, what it does and who may call it. [What is missing](#what-is-missing) lists the calls that fail, the pages that wait for data, and the addresses that no page uses.

Every address starts with `/api/v1`. The fields of each call and answer are in the API's own description, [`/api/docs`](https://bhorsha-api.onrender.com/api/docs). The free server sleeps, so the first visit can take a minute.

| Table | Addresses | Belongs to the part |
|-------|-----------|---------------------|
| [For every role](#for-every-role) | 43 | All |
| [Rider](#rider) | 14 | `numman` (pages), `roshni` (table) |
| [Driver](#driver) | 33 | `roshni` |
| [Support Officer and Admin](#support-officer-and-admin) | 34 | `nasrin`, and `siam` for the live map, dispatch, payments, floods, zones and drivers |
| [Admin only](#admin-only) | 13 | `siam` |

## How to read it

- **Page:** a page of the web app. "Driver app:" stands before the pages of `driver-app/`.
- **Role:** who gets an answer. Everyone else gets 403, and a caller without a login gets 401. "Rider of the ride" means that the API also checks that the ride is yours.
- The support app (`support-app/`) has its own copy of `/ops/cases`, `/ops/strikes`, `/ops/appeals`, `/ops/audit-logs`, `/ops/sos` and `/ops/support`. It calls the same addresses as the web app. The two differences are in [What is missing](#what-is-missing).
- The browser of a web app user calls none of these addresses itself. `/api/v1/*` and `/api/session` of the web app pass the call on, with the token from the cookie ([ADR-0003](../04-adr/0003-backend-for-frontend-session-cookie.md)). Only the live connection goes straight to the API. The driver app calls the API directly.

How the table was made, on 2026-12-29, and again for the pages on 2026-12-30:

- The addresses come from the controllers of Bhorsha_Backend at commit `98387d6`. No address has changed since then (`0e51a23`).
- The roles were tried on a test API: every address was called without a login, and as a rider, a driver, a Support Officer and an Admin. The few that would log the tester out, send a message, delete something or cost money were read in the code instead.
- The pages come from the code. A script followed each page down to its API calls: the web app, the driver app and the support app, all at `9ffa37a`.

## For every role

| Address | Page | Action | Role |
|---------|------|--------|------|
| `GET /` | None. Render calls it. | Health check of the host. It says "Hello World!" | Everyone |
| `POST /auth/otp` | `/register`, `/reset-password`, `/register/driver`; driver app: `/reset`, `/signup` | Text a 6-digit code, for a sign-up or a new password | Everyone |
| `POST /auth/register` | `/register`, `/register/driver`; driver app: `/signup` | Make the account of a rider or a driver, with the code | Everyone |
| `POST /auth/login` | `/login`, `/login/staff`, after the sign-up; driver app: `/login`, `/signup` | Log in with phone and password | Everyone |
| `POST /auth/refresh` | every page, by itself; driver app: every page | Swap the refresh token for new tokens. It works once. | Everyone with a refresh token |
| `POST /auth/password/reset` | `/reset-password`; driver app: `/reset` | Set a new password, with the code | Everyone |
| `POST /auth/logout` | the button in every menu; driver app: `/account` | Log this device out | Everyone who is logged in |
| `POST /realtime/ticket` | `/rider/ride/{id}`, every ops page | Get a ticket for one live connection | Everyone who is logged in |
| `PATCH /users/{id}` | `/account`, `/ops/users/{id}` | Change your own name and email. An Admin also changes the role and the status. | The owner of the account, Admin |
| `GET /users/me/emergency-contact` | `/account`, `/rider/safety`, `/rider/sos`; driver app: `/account` | Your emergency contact | Everyone who is logged in |
| `PUT /users/me/emergency-contact` | `/account`, `/rider/safety`; driver app: `/account` | Save your emergency contact | Everyone who is logged in |
| `DELETE /users/me/emergency-contact` | `/account`, `/rider/safety`; driver app: `/account` | Remove your emergency contact | Everyone who is logged in |
| `GET /users/me/suspensions` | `/account`, `/account/strikes`; driver app: `/strikes` | Your own suspensions | Everyone who is logged in |
| `GET /strikes/my` | `/account/strikes`; driver app: `/strikes` | Your strikes, each with its appeal | Everyone who is logged in |
| `POST /strikes/{id}/appeals` | `/account/strikes`; driver app: `/strikes` | Appeal against your own strike | The user who has the strike |
| `GET /strikes/{id}` | **None** | One strike | The user who has the strike, Support Officer, Admin |
| `POST /cases` | `/report-problem`, `/account/cases` | Report a problem | Everyone who is logged in |
| `GET /cases/my` | `/account/cases` | The problems you have reported | Everyone who is logged in |
| `GET /cases/{id}` | `/account/cases/{id}`, `/ops/cases/{id}` | One case | Its reporter, Support Officer, Admin |
| `DELETE /cases/{id}` | `/account/cases/{id}` | Withdraw a case | Its reporter, Support Officer, Admin |
| `GET /cases/{id}/evidence` | `/account/cases/{id}`, `/ops/cases/{id}` | The files of a case | Its reporter, Support Officer, Admin |
| `POST /cases/{id}/evidence` | `/report-problem`, `/account/cases/{id}`, `/ops/cases/{id}` | Add a photo or a document to a case | Its reporter, Support Officer, Admin |
| `GET /cases/{id}/evidence/{evidenceId}/file` | `/account/cases/{id}`, `/ops/cases/{id}` | Open one file of a case | Its reporter, Support Officer, Admin |
| `POST /sos` | every rider page; driver app: every page | Send an SOS without a ride | Everyone who is logged in |
| `POST /rides/{id}/sos` | every rider page; driver app: every page | Send an SOS during a ride | Rider and driver of the ride |
| `GET /track/{token}` | None. The API makes the page itself, the link is in the SMS. | Where the person who sent an SOS is now | Everyone with the link |
| `GET /flood-reports/nearby` | `/rider`, `/rider/choose`, `/rider/ride/{id}`, `/rider/report-flood`, `/rider/share`; driver app: `/flood` | Deep water near a place | Everyone who is logged in |
| `POST /flood-reports` | `/rider/report-flood`, `/rider/ride/{id}`; driver app: `/flood` | Report deep water | Rider, Driver |
| `POST /flood-reports/{id}/votes` | `/rider/report-flood`, `/rider/ride/{id}`; driver app: `/flood` | Confirm or deny a report | Rider, Driver |
| `GET /zone-rules/active` | `/rider`, `/rider/choose`, `/rider/ride/{id}`, `/rider/share` | The zones that count now | Everyone |
| `GET /rides/my` | every rider page, `/report-problem`, `/account/cases`; driver app: every page | Your rides, as a rider or as a driver | Everyone who is logged in |
| `POST /rides/{id}/cancel` | `/rider/ride/{id}`; driver app: `/` | Cancel: a rider gives up the seat, a driver ends the whole ride | Rider and driver of the ride |
| `GET /rides/{id}/chat` | `/rider/ride/{id}`; driver app: every page | Read the chat of a ride | Rider and driver of the ride, Support Officer, Admin |
| `POST /rides/{id}/chat` | `/rider/ride/{id}`; driver app: every page | Write in the chat of a ride | Rider and driver of the ride |
| `GET /rides/{id}/handover` | `/rider/ride/{id}`; driver app: `/` | Where the handover of a broken-down ride stands | Riders and drivers of the ride, Support Officer, Admin |
| `GET /rides/{id}/share-prompt` | `/rider/ride/{id}`; driver app: `/share` | The question whether the ride may be shared | Rider and driver of the ride |
| `POST /ratings` | `/rider/ride/{id}`, `/rider/rides`; driver app: `/`, `/trips` | Give 1 to 5 stars after a ride | Rider and driver of the ride |
| `GET /join-requests/my` | `/rider`, `/rider/ride/{id}`, `/rider/going-your-way`, `/rider/share`; driver app: every page | Requests and invites, sent and received | Rider, Driver |
| `POST /join-requests/{id}/accept` | `/rider`, `/rider/ride/{id}`, `/rider/going-your-way`, `/rider/share`; driver app: every page | Say yes: a driver to a request, a rider to an invite | The one who was asked |
| `POST /join-requests/{id}/decline` | `/rider`, `/rider/ride/{id}`, `/rider/going-your-way`, `/rider/share`; driver app: every page | Say no to a request or an invite | The one who was asked |
| `GET /payments/my` | `/rider/ride/{id}`, `/payments/return`, `/rider/payments`; driver app: `/earnings`, `/payments/return` | Your payments and refunds | Everyone who is logged in |
| `POST /payments/{id}/confirm` | `/payments/return`; driver app: `/earnings`, `/payments/return` | Record a payment after the bKash page | The payer |
| `GET /payments/fake-checkout/{ref}` | None. The API makes the page itself. | The test page in place of bKash | Everyone with the link |

## Rider

| Address | Page | Action | Role |
|---------|------|--------|------|
| `GET /rides/quote` | `/rider/choose`, `/rider/going-your-way`, `/rider/share` | The price of a ride before it is booked | Everyone who is logged in |
| `POST /rides` | `/rider/choose` | Book a ride, alone or shared | Rider |
| `GET /rides/{id}` | `/rider/ride/{id}`, `/report-problem`, `/ops/rides/{id}` | One ride, with the PIN for its rider | Riders and driver of the ride, Support Officer, Admin |
| `GET /rides/{id}/cancel-fee` | `/rider/ride/{id}` | What it costs to cancel now | Rider of the ride |
| `POST /rides/{id}/dispatch/retry` | `/rider/ride/{id}` | Look for a driver again | The rider who booked |
| `GET /rides/{id}/driver-location` | `/rider/ride/{id}`, `/ops/rides/{id}` | Where the driver was last | Riders and driver of the ride, Support Officer, Admin |
| `POST /rides/{id}/payment` | `/rider/ride/{id}` | Pay the fare with bKash | Rider of the ride |
| `GET /riders/me/balance` | `/rider/payments` | Ride credit and unpaid fees | Rider |
| `GET /route-offers/nearby` | `/rider/going-your-way`, `/rider/share` | Shared rides and routes near a place, with free seats | Everyone who is logged in |
| `POST /join-requests` | `/rider/going-your-way`, `/rider/share` | Ask for a seat | Rider |
| `POST /share-prompts/{id}/accept` | `/rider/ride/{id}` | Yes, open my ride for others | Rider of the ride |
| `POST /share-prompts/{id}/decline` | `/rider/ride/{id}` | No, keep the ride for myself | Rider of the ride |
| `GET /users/me/gender` | `/account`, `/rider/choose`, `/rider/safety` | Your gender, and whether women-only sharing is on | Everyone who is logged in |
| `PUT /users/me/gender` | `/account` | Say your gender, for women-only sharing | Rider |

## Driver

| Address | Page | Action | Role |
|---------|------|--------|------|
| `GET /drivers/me` | driver app: every page | My profile: verification, status, trust score | Driver |
| `PATCH /drivers/me/status` | driver app: every page | Go online or offline | Driver |
| `PUT /drivers/me/location` | driver app: every page | Send where I am | Driver |
| `GET /drivers/me/heading-home` | driver app: `/` | Is "heading home" on, and how often can I still use it today | Driver |
| `POST /drivers/me/heading-home` | driver app: `/` | Turn "heading home" on | Driver |
| `DELETE /drivers/me/heading-home` | driver app: `/` | Turn "heading home" off | Driver |
| `GET /drivers/me/documents` | driver app: `/account`, `/papers`, `/strikes` | My papers, and which are missing | Driver |
| `POST /drivers/me/documents` | driver app: `/papers` | Upload a paper | Driver |
| `GET /driver-documents/{id}/file` | `/ops/drivers/{id}`; driver app: `/papers` | Open the file of a paper | Its driver, Support Officer, Admin |
| `GET /vehicles/my` | driver app: `/account`, `/papers`, `/share`, `/vehicles` | My vehicles | Driver |
| `POST /vehicles` | driver app: `/vehicles` | Add a vehicle | Driver |
| `GET /vehicles/{id}` | **None** | One of my vehicles | Driver |
| `PATCH /vehicles/{id}` | driver app: `/vehicles` | Change the registration number | Driver |
| `DELETE /vehicles/{id}` | driver app: `/vehicles` | Remove a vehicle | Driver |
| `GET /dispatch/offers/my` | **None** | The ride that is offered to me now | Driver |
| `POST /dispatch/offers/{id}/decline` | driver app: every page | Turn an offer down | Driver |
| `GET /rides/open` | driver app: every page | Rides that I can take | Driver |
| `POST /rides/{id}/accept` | driver app: every page | Take a ride | Driver |
| `POST /rides/{id}/arrive` | driver app: `/` | Say that I am at the pickup | Driver |
| `POST /rides/{id}/passengers/{pid}/pickup` | driver app: `/` | Pick a rider up, with the PIN | Driver |
| `POST /rides/{id}/passengers/{pid}/dropoff` | driver app: `/` | Drop a rider off | Driver |
| `POST /rides/{id}/passengers/{pid}/no-show` | driver app: `/` | Say that a rider did not come | Driver |
| `POST /rides/{id}/passengers/{pid}/change` | driver app: `/` | Record change that I could not give | Driver |
| `POST /rides/{id}/breakdown` | driver app: `/` | Say that my vehicle broke down | Driver |
| `GET /handovers/open` | driver app: `/` | Broken-down rides near me | Driver |
| `POST /rides/{id}/handover/accept` | driver app: `/` | Take a broken-down ride over | Driver |
| `POST /rides/{id}/share-prompt` | driver app: `/share` | Ask my rider to open the ride for others | Driver |
| `POST /rides/{id}/invites` | driver app: `/share` | Invite a waiting rider to my shared ride | Driver |
| `POST /route-offers` | driver app: `/share` | Offer free seats on my route | Driver |
| `GET /route-offers/my` | driver app: every page | My open route offer | Driver |
| `DELETE /route-offers/{id}` | driver app: `/share` | Take my route offer back | Driver |
| `GET /drivers/me/earnings` | `/driver/earnings`; driver app: `/`, `/earnings` | My earnings and what I owe | Driver |
| `POST /drivers/me/dues/settle` | `/driver/earnings`; driver app: `/earnings` | Pay what I owe with bKash | Driver |

## Support Officer and Admin

The dashboard `/ops` is for both roles. An Admin also sees there how many drivers are approved.

| Address | Page | Action | Role |
|---------|------|--------|------|
| `GET /ops/live` | `/ops`, `/ops/live` | Drivers online and active rides, for the live map and the dashboard | Support Officer, Admin |
| `GET /sos` | every ops page (the red bar), `/ops/sos`, `/ops/live` | All SOS alerts | Support Officer, Admin |
| `GET /cases` | `/ops`, `/ops/cases`, `/ops/support` | The queue of cases | Support Officer, Admin |
| `PATCH /cases/{id}` | `/ops/cases/{id}` | Take, review, uphold or dismiss a case | Support Officer, Admin |
| `GET /cases/{id}/logs` | `/ops/cases/{id}` | What happened in the app around a case | Support Officer, Admin |
| `GET /cases/{id}/evidence-pack` | `/ops/cases/{id}` | The whole case as one PDF | Support Officer, Admin |
| `GET /strikes` | `/ops/strikes`, `/ops/cases/{id}` | All strikes, or those of one user | Support Officer, Admin |
| `POST /strikes` | `/ops/cases/{id}` | Give a strike after a case was upheld | Support Officer, Admin |
| `PATCH /strikes/{id}` | `/ops/strikes` | Change the reason or the end of a strike | Support Officer, Admin |
| `DELETE /strikes/{id}` | `/ops/strikes` | Take a strike back | Support Officer, Admin |
| `GET /appeals` | `/ops`, `/ops/appeals` | All appeals | Support Officer, Admin |
| `PATCH /appeals/{id}` | `/ops/appeals` | Accept or reject an appeal. Not the officer who gave the strike. | Support Officer, Admin |
| `GET /users/{id}/suspensions` | `/ops/strikes`, `/ops/users/{id}` | The suspensions of one user | Support Officer, Admin |
| `GET /rides` | `/ops/live`, `/ops/rides` | All rides, with a filter by status | Support Officer, Admin |
| `GET /dispatch/attempts` | `/ops/dispatch` | Which drivers were offered a ride, and what they said | Support Officer, Admin |
| `GET /dispatch/rides/{rideId}` | `/ops/dispatch` | Every offer of one ride | Support Officer, Admin |
| `GET /payments` | `/ops/payments` | All payments | Support Officer, Admin |
| `GET /payments/{id}` | `/ops/payments/{id}` | One payment with its refunds | Its payer, Support Officer, Admin |
| `POST /payments/{id}/refund` | `/ops/payments/{id}` | Refund a payment, all or a part | Support Officer, Admin |
| `GET /payments/reconciliations` | `/ops/payments` | The results of the nightly checks | Support Officer, Admin |
| `GET /flood-reports` | `/ops/floods`, `/ops/live` | All flood reports | Support Officer, Admin |
| `GET /zone-rules` | `/ops/zones` | All zones | Support Officer, Admin |
| `GET /zone-rules/{id}` | **None** | One zone, also a removed one | Support Officer, Admin |
| `POST /zone-rules` | `/ops/zones/new` | Make a zone | Support Officer, Admin |
| `PATCH /zone-rules/{id}` | `/ops/zones` | Change a zone | Support Officer, Admin |
| `DELETE /zone-rules/{id}` | `/ops/zones` | Remove a zone | Support Officer, Admin |
| `GET /audit-logs` | `/ops/audit-logs` | Who changed what | Support Officer, Admin |
| `GET /audit-logs/{id}` | **None** | One change, with the old and the new values | Support Officer, Admin |
| `GET /request-logs` | **None** | Every call to the API | Support Officer, Admin |
| `GET /driver-documents` | `/ops/drivers` | Papers that wait for a decision | Support Officer, Admin |
| `GET /drivers/{id}/documents` | `/ops/drivers/{id}` | All papers of one driver | Support Officer, Admin |
| `GET /ledger/accounts` | **None** | The accounts of the platform and what users hold | Support Officer, Admin |
| `GET /ledger/check` | **None** | Do the books add up | Support Officer, Admin |
| `GET /ledger/transfers` | **None** | Every movement of money | Support Officer, Admin |

## Admin only

| Address | Page | Action | Role |
|---------|------|--------|------|
| `GET /drivers` | `/ops`, `/ops/drivers`, `/ops/drivers/{id}` | All drivers, with a filter by verification | Admin |
| `PATCH /drivers/{id}/verify` | `/ops/drivers/{id}` | Approve or reject a driver | Admin |
| `PATCH /driver-documents/{id}` | `/ops/drivers/{id}` | Accept a paper, or ask for a new photo | Admin |
| `GET /users` | `/ops/users` | All users, with filters by role and status | Admin |
| `POST /users` | `/ops/users/new` | Make the account of a Support Officer or an Admin | Admin |
| `GET /users/{id}` | `/ops/users/{id}` | One user | Admin |
| `DELETE /users/{id}` | **None** | Close an account | Admin |
| `GET /fare-rules` | `/ops/fare-rules` | The fare of each vehicle type | Admin |
| `GET /fare-rules/history` | `/ops/fare-rules` | All versions of the fares | Admin |
| `PATCH /fare-rules/{id}` | `/ops/fare-rules` | Change a fare: this makes a new version | Admin |
| `POST /payments/reconciliations` | `/ops/payments` | Check the payments of a day again | Admin |
| `POST /payments/refunds/{refundId}/resolve` | `/ops/payments/{id}` | Record the result of a refund that bKash left unclear | Admin |
| `DELETE /flood-reports/{id}` | `/ops/floods` | Remove a false flood report | Admin |

## What is missing

### Calls that fail today

| Page | Call | What happens | Part |
|------|------|--------------|------|
| Support app: `/ops/cases`, `/ops/strikes`, `/ops/audit-logs` | `GET /users?limit=100` | An Admin gets 400, because a page has at most 50 users. A Support Officer gets 403, because the list is for Admins only. So the names never load. | `nasrin` |
| Support app: `/ops/cases/{id}` | `GET /users/{id}` | A Support Officer gets 403, so the names of the reporter and the subject are missing. | `nasrin` |

The web app shows the number of a user instead of the name, with a link for an Admin (`src/features/ops/user-ref.tsx`). A real answer needs the API: names in the answers about cases, strikes and changes, or a small address that gives a Support Officer the name for a number.

### Pages that need more from the API

| Page | What is asked for | What the page does today | Part |
|------|-------------------|--------------------------|------|
| `/ops/users` | Search by name or phone | Filters by role and status, and opens a user by number | `siam` |
| `/ops/drivers` | Search. The vehicle and the number of papers of each driver. | Counts the papers of a driver in the first page of the queue. The list of papers has the number of the driver, not the name. | `siam` |
| `/ops/drivers/{id}` | Insurance, a photo with the vehicle, and a "valid until" date | The five kinds of papers that the API knows | `siam` |
| `/ops/floods` | The name of the road and the depth of the water | The position, and the note of the reporter | `siam` |
| `/ops` | Rides per hour, the time until a driver is found, matched and cancelled rides | Nothing yet. `GET /rides` has the times of every ride, but gives 50 rides at a time. An address with ready numbers is better. | `nasrin` |
| `/ops` | The number of approved drivers, for a Support Officer | Only an Admin sees it, because `GET /drivers` is for Admins | `siam` |
| `/ops/live` | Where riders wait, in `GET /ops/live` | Reads `GET /rides` as well, and shows them from there | `siam` |
| `/login/staff` | An Admin sets a new password for someone else | Staff use `/reset-password` and the code on their phone | `siam` |
| `/rider/ride/{id}` | The minutes until the driver is there, a call without showing the phone number, and a link for others to follow the trip | How far away the driver is, and a chat. A link to follow the trip comes only with an SOS. | `numman` |
| `/ops/rides` | All rides that are on in one list, and a search | A filter by one status. A ride opens by its number. | `numman` |
| `/register` | The gender, at the sign-up | It is asked on `/account`, while women-only sharing is on | `siam` |

### Addresses that no page uses

| Address | Is a page missing? |
|---------|--------------------|
| `GET /ledger/check`, `GET /ledger/accounts`, `GET /ledger/transfers` | Yes. Nobody sees in the console whether the books add up. A card on `/ops/payments` is enough for the check. |
| `GET /request-logs` | Yes, if officers need it. It has every call, and `/ops/audit-logs` has only the changes. |
| `GET /dispatch/offers/my` | No. `GET /rides/open` has the offer too, and the driver app reads that. |
| `GET /audit-logs/{id}`, `GET /strikes/{id}`, `GET /zone-rules/{id}`, `GET /vehicles/{id}` | No. The lists have the same fields. |
| `DELETE /users/{id}` | No. `/ops/users/{id}` closes and opens an account with `PATCH /users/{id}`. |
| `GET /`, `GET /track/{token}`, `GET /payments/fake-checkout/{ref}` | No. A host or a person opens them directly. |

### Differences between the two copies of the Support pages

- The PDF of a case (`GET /cases/{id}/evidence-pack`) is only in the web app.
- A page of its own for one appeal (`/ops/appeals/{id}`) is only in the support app.

## Keep it current

- A new call in a page, or a new address in the API: add it here in the same pull request.
- A row that says **None** is an address that nothing calls. Use it, or tell the API's side that it can go.

**Evidence:** the controllers of Bhorsha_Backend (`bhorsha/src/modules/`), `src/app/`, `src/features/`, `src/lib/api/client.ts`, `src/app/api/`, `driver-app/src/lib/api.ts`, `support-app/src/features/`
