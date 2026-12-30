# The `siam` part: shared design, sign-up, Admin pages and hosting

This page documents one part of the web app: the work of the branch `siam`. The list of tasks comes from the team's work distribution of 2026-12-25. The look comes from the Penpot file "Bhorsha v2". Both are outside this repository. The state is that of 2026-12-30.

In short:

- Every page of this part has the look of its v2 screen and works with the real API.
- The shared design, the shared way for forms and the shared way to read on the server are ready for the other parts.
- Three points of the work distribution have a page of their own: [how each page is made, and how fast it is](rendering-and-speed.md), and [every address of the API with its page, action and role](api-table.md).
- The web app, the API and the database are online over HTTPS. A merge into `main` puts a new version online, after all checks have passed.
- Some things in the design need data that the API does not have. They are in [What differs from the design](#what-differs-from-the-design).

## What is in this part

| Screen | Item | Address | Who | Automated test |
|--------|------|---------|-----|----------------|
| – | [Shared design](#the-shared-design) | All pages | Everyone | `src/components/ui/dialog.test.tsx`, `src/features/ops/list.test.tsx` |
| – | [Shared way for forms](#a-form) | Every form of this part | Everyone | `src/lib/forms/use-form.test.tsx`, `src/lib/forms/fields.test.ts`, `src/lib/forms/refused-fields.test.ts` |
| – | [Ops menu and layout](#ops-menu-and-layout) | `/ops/*` | Support Officer, Admin | `src/components/layout/area-nav.test.tsx`, `src/proxy.test.ts` |
| R01 | [Welcome](#r01-welcome) | `/` | Visitor | None |
| R02 | [Sign up](#r02-sign-up-and-r03-enter-code) | `/register`, `/register/driver` | Visitor | `src/features/identity/forms.test.ts`, `src/features/identity/identity-forms.test.tsx` |
| R03 | [Enter code](#r02-sign-up-and-r03-enter-code) | The same, second step | Visitor | `src/features/identity/identity-forms.test.tsx` |
| – | [Log in](#log-in-and-o01-ops-sign-in) | `/login` | Rider, driver | `src/features/identity/identity-forms.test.tsx`, `src/lib/auth/wanted-page.test.ts`, `src/app/api/session/session-routes.test.ts` |
| – | [Profile](#profile-and-password) | `/account` | Every role | `src/features/account/account.test.tsx` |
| – | [Reset password](#profile-and-password) | `/reset-password` | Everyone | `src/features/identity/identity-forms.test.tsx` |
| O01 | [Ops sign in](#log-in-and-o01-ops-sign-in) | `/login/staff` | Support Officer, Admin | The same as for the login |
| O02 | [Dashboard](#o02-dashboard) | `/ops` | Support Officer, Admin | `src/features/dashboard/dashboard.test.ts`, `src/features/sos/sos-alerts.test.tsx` |
| O03 | [Live map](#o03-live-map) | `/ops/live` | Support Officer, Admin | `src/features/realtime/live-view.test.ts`, `src/features/realtime/live-state.test.ts`, `src/features/realtime/use-ops-live.test.tsx`, `src/features/realtime/ops-socket.test.tsx` |
| O12 | [Drivers](#o12-drivers-and-o13-review-a-driver) | `/ops/drivers` | Admin | `src/features/fleet/fleet.test.ts`, `src/features/fleet/documents.test.ts` |
| O13 | [Review a driver](#o12-drivers-and-o13-review-a-driver) | `/ops/drivers/{id}` | Admin | `src/features/fleet/documents.test.ts` |
| O14 | [Users](#o14-users-and-o15-add-staff-account) | `/ops/users`, `/ops/users/{id}` | Admin | `src/features/users/filters.test.ts` |
| O15 | [Add staff account](#o14-users-and-o15-add-staff-account) | `/ops/users/new` | Admin | `src/features/identity/forms.test.ts` (the rules of the form), `src/features/users/new-staff.test.tsx` |
| O16 | [Fare rules](#o16-fare-rules) | `/ops/fare-rules` | Admin | `src/features/fares/fares.test.ts`, `src/features/fares/fare-rules.test.tsx` |
| O17 | [Flood reports](#o17-flood-reports-and-zones) | `/ops/floods` | Support Officer, Admin | `src/features/zones/zones.test.ts` |
| – | [Zones](#o17-flood-reports-and-zones) | `/ops/zones`, `/ops/zones/new` | Support Officer, Admin | `src/features/zones/zones.test.ts` |
| – | [Payments](#payments) | `/ops/payments`, `/ops/payments/{id}` | Support Officer, Admin | `src/features/ledger/filters.test.ts` |
| – | [Dispatch](#dispatch) | `/ops/dispatch` | Support Officer, Admin | `src/features/dispatch/filters.test.ts`, `src/features/dispatch/reads.test.ts` |
| – | [Docker, hosting and deployment](#docker-hosting-and-deployment) | – | Maintainer | `.github/workflows/ci.yml` |

On 2026-12-29 the pages were also used in a real browser against the real API: with every role, on a phone and on a wide screen, with wrong input, and with an API that refuses or does not answer. These checks are not in the repository.

The requirements behind these pages are in the [traceability matrix](../05-rtm/README.md): FR-01 to FR-04, FR-08, FR-16, FR-18, FR-27, FR-41, FR-43, FR-45, FR-46, FR-51, FR-53, FR-54, FR-56 to FR-62 and NFR-22 to NFR-25.

## The shared design

### What exists today

These components are ready for every page. Use them instead of new ones. Then a change of the look is made in one place.

| Need | Use | File |
|------|-----|------|
| A button, or a link that looks like one | `Button`, `ButtonLink`. Five variants: primary, secondary, soft, danger, ghost. Three sizes: 36, 44 and 56 px high. `loading` blocks a second press. | `src/components/ui/button.tsx` |
| A link in a text or a table | `TextLink` | `src/components/ui/text-link.tsx` |
| A box with a title | `Card`, `CardHeader`, `CardBody`, `DetailList` | `src/components/ui/card.tsx` |
| A form field | `Field` around `Input`, `Select` or `Textarea`. It shows the label, and the hint or the problem. `FieldSet` around `Segmented` or `ChoiceCards` for a choice between a few options. | `src/components/ui/field.tsx` |
| A phone number, a password, the code of a text message | `PhoneField`, `PasswordField`, `CodeField` | `src/features/identity/components/fields.tsx` |
| A table | `Table`, `THead`, `TBody`, `TH`, `TD`, `Pagination`. It scrolls sideways on a small screen. | `src/components/ui/table.tsx` |
| A status | `StatusBadge` picks the colour from the status word of the API: blue waits, teal is going on, green ended well, amber needs a look, red is a problem, grey is over. `Badge` is for everything else. | `src/components/ui/badge.tsx` |
| A message | `Alert`, and `ErrorAlert` for an error of the API, with the reference for support | `src/components/ui/alert.tsx` |
| A dialog | `Dialog` | `src/components/ui/dialog.tsx` |
| Loading, or nothing to show | `Skeleton`, `PageSkeleton`, `Spinner`, `EmptyState`, and for a list `ListSkeleton`, `MapListSkeleton`, `RowsSkeleton` | `src/components/ui/feedback.tsx`, `src/features/ops/list-skeleton.tsx` |
| A private photo or PDF | `FilePreview`, `DownloadButton` | `src/components/ui/file-preview.tsx`, `src/components/ui/download-button.tsx` |
| The frame of a page | `OpsShell` for the ops console, `AppShell` for riders, drivers and the account, `AuthFrame` before the login. `PageHeader` for the title. `PageError` in an `error.tsx`. | `src/components/layout/` |
| The logo | `Logo`, with `dark` on a dark background | `src/components/layout/logo.tsx` |
| A list in the ops console | `ListState`, `Toolbar`, `FilterChips`, `FilterSelect`, `FilterNumber`, `FilterDay`, `ConfirmDialog`, `ReasonDialog`, `UserRef`, `useUrlFilters` | `src/features/ops/` |
| "5 minutes ago" | `useNow` for the time, `formatWait` for the words | `src/features/ops/use-now.ts`, `src/lib/format.ts` |

### The v2 values

The values come from the ops console and the rider app in the Penpot file. They are in the `@theme` block of `src/app/globals.css`, and Tailwind makes classes from them: `--color-brand` gives `bg-brand`, `text-brand` and `border-brand` ([Tailwind docs](https://tailwindcss.com/docs/theme)). Use the names in the right column, not the values.

| Use | v2 design | In the web app |
|-----|-----------|----------------|
| Font | Plus Jakarta Sans, and Hind Siliguri for Bangla | The same, as `font-sans` |
| Brand: buttons and links | `#0b7266` | `brand`, and `brand-dark` for text on a pale box |
| The chosen one of some options | `#eef8f6` with the line `#1a8c7c` | `brand-pale` and `focus` |
| Sidebar of the ops console | `#0c3e3a`, with the user's box in `#0b4b45` | `menu`, `menu-box`, `menu-text`, `menu-icon`, `menu-label` |
| Background of the page | `#fafbfb` in the ops console, `#ffffff` in the rider app | `page` (`#fafbfb`) after the login |
| Text | `#131a1a`, and `#4d5757` for less important text | `ink` and `muted`. `faint` is for icons and for the example text in a field. |
| Lines | `#eaeeee` between rows, `#dce1e1` around fields and white buttons | `line` and `edge`. Fields have their own `field`, see below. |
| Head of a table | `#f3f5f5`, normal letters | `subtle` |
| Good | `#146938` on `#eef9f1` | `good` on `good-pale` |
| Information | `#1d4b9a` on `#eef5fe` | `info` on `info-pale` |
| Warning | `#a2500a` on `#fff7e8` | `warn` on `warn-pale` |
| Danger | `#a3231b` on `#fdf2f1` | `danger` on `danger-pale`, and `danger-solid` for buttons |
| Buttons | Fully round, 44 or 56 px high | The same, and a small one of 36 px |
| Fields | 12 px corners, 48 px high in the ops console and 56 px in the rider app | 12 px corners, 48 px high in every area |
| Cards | 16 px corners | The same |
| Filters | Round chips, 36 px high | The same (`FilterChips`) |
| Title of a page | 24 px, bold | The same (`PageHeader`) |
| Other sizes of text | 13, 15, 17 and 28 px | `text-note`, `text-body`, `text-card`, `text-figure` |

The rider screens are drawn for a phone (390 × 844), and the ops screens for a wide screen (1440 × 900). The web app has to work on both sizes, so the other size has a look of its own.

In three places the web app leaves the design on purpose:

- **The line of a field** is `#8a9595`, as in the driver app. The design has `#dce1e1`. Its contrast on white is only 1.3:1, and a field needs 3:1 to be easy to find ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).
- **The text in a field** is 16 px on a phone, because an iPhone zooms in on a field with smaller text.
- **The ops menu** has a link to every page, and a button to log out. The design leaves out some pages and has no such button.

### Rules for using it

- Use the new names in new code. `slate-500`, `teal-700` and the other old names show the v2 colours too, but only so that a page looks right until it is restyled.
- `cn()` only joins class names. When two classes set the same thing, the order in the stylesheet decides, not the order in the code. So do not change the height or the text size of a button or a field with a class. Use the `size` of the button, or put the class on a box around it. The padding of a `CardBody` can be changed, for example `p-0` around a table.
- A new colour goes into the `@theme` block first, and gets a name for its use.
- The app is called **Bhorsha Ride**, in Bangla ভরসা রাইড. Repositories, folders and the database keep the name Bhorsha.

### A form

Every form of this part works the same way: the rules of the API, the problem beside its field, the button off while it is sent, and what the API refuses (400 and 409) beside the field too. Why it is made like this is in [ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md).

**1. Write the rules** in the `forms.ts` of the feature, with Zod Mini. `src/lib/forms/fields.ts` has the common ones: `phone`, `newPassword`, `otp`, `email`, `needed`, `optional`, `reason`, `decimal`, `recordNumber`.

```ts
export const staffForm = z.object({
  role: z.enum(['SUPPORT', 'ADMIN']),
  fullName: needed(MAX.fullName, 'Type their full name'),
  phone,
  email: optional(email),
  password: newPassword,
});
```

**2. Use them in the component.** `useForm` loads the rules when somebody goes into the first field.

```tsx
const form = useForm(() => import('@/features/identity/forms').then((rules) => rules.staffForm), {
  role: 'SUPPORT', fullName: '', phone: '', email: '', password: '',
});

<form {...form.sendTo((input) => create.mutateAsync(input))}>
  <ErrorAlert error={form.error} title="The account was not created" />
  <Field label="Full name" error={form.problem('fullName')}>
    <Input {...form.text('fullName')} maxLength={MAX.fullName} />
  </Field>
  <Button type="submit" loading={form.busy}>Create account</Button>
</form>
```

- `form.error` is only what no field can show, such as "The API does not answer".
- The second argument is what the form starts with. It may be what the API has now, as in `src/features/users/components/ops-user.tsx`: when that changes, the fields that nobody has typed in follow it.
- Next.js keeps the last pages in memory, with their forms. When a form leads to another page, call `form.reset()` first, as in `src/features/users/components/new-staff.tsx`.
- A schema of the full Zod works as well.
- The rules are about the shape of the input. What needs data, such as "this phone has an account", is the job of the API.

### What is missing

- 34 files under `src/` still use the old colour names of Tailwind. They belong to the other parts ([R-35](../02-arc42/11-risks-and-technical-debt.md)). When the last one is changed, delete the second `@theme` block.
- The maps have their own hex colours, in `src/features/geo/components/ride-map.tsx`, `src/features/geo/components/route-line.tsx`, `src/features/sos/components/sos-map-panel.tsx`, `src/features/trips/components/dhaka-map.tsx` and `src/features/zones/components/zone-map-canvas.tsx`. Leaflet and Google Maps take no class names.
- The menu at the bottom of the rider's screens came with the part `numman` (`src/components/layout/rider-bottom-nav.tsx`). On a phone the header has only the SOS and the way out.
- The driver app has the v2 fonts and its own tokens in `driver-app/src/app/globals.css`.

## How each page works today

What the server reads, and why, is in [Rendering and speed](rendering-and-speed.md#every-page-and-the-reason).

### Ops menu and layout

- `src/app/ops/layout.tsx` gives every ops page the same frame (`OpsShell`), one shared live connection and the SOS alerts.
- A new SOS comes as a red bar above every ops page. It says who needs help, on which ride and where, with a button to the alert, the phone number to call and a link to the map. "Seen" takes it away for this officer only. It stays for 30 minutes at most.
- All links are in one list, `src/components/layout/nav-config.ts`. A Support Officer gets 12 links and an Admin 15. Drivers, Users and Fare rules are for Admins only, and have a group of their own.
- From 1024 px the menu is a dark sidebar, with the user and the button to log out at its foot. On a smaller screen it is a bar at the top, with the links in one row. Both bring the link of the current page into sight (`src/components/layout/ops-shell.tsx`, `src/components/layout/area-nav.tsx`).
- The page guard sends a Support Officer away from an Admin page ([§6.4](../02-arc42/06-runtime-view.md#64-open-a-protected-page)). The API checks the role again on every call.
- When a page has a fault, the menu and the SOS bar stay, and the page offers to try again (`src/app/ops/error.tsx`).

### R01 Welcome

- On a phone the first screen is the one of the design: the map with a route, one sentence, "Create account" and "I already have an account". Below it are five promises, and at the foot the ways for drivers and staff.
- A user who is logged in goes straight to their own area.
- The map is a picture, made from the design. The page shows nothing from the API. It only wakes it up, because the login is the next step.
- Code: `src/app/page.tsx`.

### R02 Sign up and R03 Enter code

- Riders sign up on `/register`, drivers on `/register/driver`. Both screens are steps of one page. The flow is in [§6.9](../02-arc42/06-runtime-view.md#69-sign-up-with-a-texted-code).
- The first step asks for the full name, a Bangladeshi mobile number, a password of 8 to 72 characters, and from a driver the licence number.
- The second step has six boxes for the code from the text message. A phone can fill them in by itself, and a code can be pasted. After a minute a new code can be sent. "Wrong number? Change it" goes back without losing the rest, and the right number gets its code at once.
- After a wrong code, the page says how many tries are left. The code is valid for 5 minutes.
- API: `POST /auth/otp`, `POST /auth/register`, then the login through `/api/session`.
- Code: `src/features/identity/components/register-form.tsx`, `src/features/identity/components/code-sent-note.tsx`, `src/features/identity/components/fields.tsx`, `src/features/identity/use-texted-code.ts`.
- Limit: the code reaches no phone yet, because the API has no SMS gateway ([backend R21](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/02-arc42/11-risks-and-technical-debt.md)). It is in the API's log, and locally also in Mailpit.

### Log in and O01 Ops sign in

- `/login` is for riders and drivers, `/login/staff` for Support Officers and Admins. Both take every account, because the account decides where it leads: `/rider`, `/driver` or `/ops`. The flow is in [§6.1](../02-arc42/06-runtime-view.md#61-log-in).
- After a login, the page goes back to the address that the user wanted, but only inside this site.
- When a login was ended by the API, the page says why, for example because a driver logged in on another phone.
- When the API sleeps, the page says that the server is starting. The login is sent by itself as soon as the API is awake ([§6.13](../02-arc42/06-runtime-view.md#613-open-a-page-while-the-api-sleeps)).
- In development both pages offer the demo accounts of their roles. A production build shows them only when `NEXT_PUBLIC_DEMO_ACCOUNTS` is `true` ([R-16](../02-arc42/11-risks-and-technical-debt.md)).
- Code: `src/features/identity/components/login-form.tsx`, `src/app/api/session/route.ts`, `src/lib/auth/roles.ts`.

### Profile and password

- `/account` is for every role. It has the name and the email, the phone number (read only), the way to a new password, the emergency contact, and a notice while the account is paused for strikes. A rider also finds women-only sharing there, once the API switches it on.
- `/reset-password` is open to everyone. It texts a code to the phone and then takes a new password. After that, every device is logged out.
- API: `PATCH /users/{id}`, `/users/me/emergency-contact`, `/users/me/gender`, `GET /users/me/suspensions`, `POST /auth/otp`, `POST /auth/password/reset`.
- Code: `src/features/account/components/profile.tsx`, `src/features/identity/components/reset-password-form.tsx`.
- Limit: the notice comes from the list of pauses for strikes. An account that an Admin pauses by hand has no entry in that list, so its owner sees no notice.

### O02 Dashboard

- `/ops` greets the user and shows four numbers: rides now, drivers online, open cases and appeals waiting. Each one says what matters about it, for example how many rides are shared, or that a case is older than a day. A press opens the page behind the number.
- Below are the five newest cases that wait for this officer: their own ones and those that nobody has taken.
- A new SOS is the red bar above the page.
- The numbers are read again every 30 to 60 seconds while the page is open.
- API: `GET /ops/live`, `GET /cases`, `GET /appeals`, `GET /sos`, and for an Admin `GET /drivers` (how many are approved).
- Code: `src/features/dashboard/`, `src/app/ops/page.tsx`. The comment in the page marks the place for the two charts of the part `nasrin`.
- Limit: the API gives at most 100 cases and 100 appeals. Then the number is "100+", and the page says that older cases are not counted ([R-30](../02-arc42/11-risks-and-technical-debt.md)).

### O03 Live map

- The map covers the whole page. It needs no key: it is Leaflet with the map of OpenStreetMap. Each kind has its own pin: a free driver, a driver on a ride, a waiting rider, a flooded road and an SOS.
- The chips show one kind only. A press on a pin opens a card with the details and the link to the ride, the driver or the alert. "List" shows the same drivers and rides as two tables, for the keyboard and for people who hear the page.
- The page reads all online drivers and active rides once, and then follows them over the live connection. It says whether the connection is live. The flow is in [§6.11](../02-arc42/06-runtime-view.md#611-follow-the-city-on-the-ops-live-map).
- The positions of the waiting riders come from the list of rides, because the live connection does not send them.
- API: `GET /ops/live` and the socket namespace `/ops`, `GET /rides`, `GET /sos`, `GET /flood-reports`.
- Code: `src/features/realtime/components/live-console.tsx`, `src/features/realtime/components/live-map.tsx`, `src/features/realtime/components/live-tables.tsx`, `src/features/realtime/use-ops-live.ts`, `src/features/realtime/live-view.ts`.

### O12 Drivers and O13 Review a driver

- `/ops/drivers` has four lists: drivers who wait, papers to check, approved and rejected drivers. The longest wait is first.
- `/ops/drivers/{id}` shows a tile for each paper that a driver must have: driving licence and National ID, and for each vehicle the registration, the fitness certificate and the tax token. The chosen paper is shown large. The flow is in [§6.10](../02-arc42/06-runtime-view.md#610-review-a-driver).
- The Admin says "This paper is right", or asks for a new photo with a note that the driver sees. The decision about a paper is final, but the driver can upload a new copy.
- Then the Admin approves the driver, or rejects them with a reason. An approved driver can go online at once. The page warns when not every paper is right, but it does not stop the Admin. An approval can be taken back, with a reason.
- API: `GET /driver-documents`, `GET /drivers`, `GET /drivers/{id}/documents`, `GET /driver-documents/{id}/file`, `PATCH /driver-documents/{id}`, `PATCH /drivers/{id}/verify`, `GET /users/{id}`.
- Code: `src/features/fleet/components/ops-drivers.tsx`, `src/features/fleet/components/ops-driver.tsx`, `src/features/fleet/components/driver-papers.tsx`, `src/features/fleet/documents.ts`.

### O14 Users and O15 Add staff account

- `/ops/users` lists all accounts, 20 on a page, with filters by role and by status. It can also open a user by number. There is no search by name or phone, because the API has none.
- `/ops/users/{id}` changes the name, the email and the role, pauses the account for 1, 3, 7 or 30 days, ends a pause, and closes or opens the account again. The user of a closed account is logged out everywhere, and nothing is deleted.
- A driver stays a driver, and nobody changes their own role or status. The page warns before a rider joins the staff.
- `/ops/users/new` makes an account for a Support Officer or an Admin: name, phone, email (optional), role and a first password. Beside the form is what the chosen role may do. Then the page of the new user opens.
- API: `GET /users`, `POST /users`, `GET /users/{id}`, `PATCH /users/{id}`, `GET /users/{id}/suspensions`.
- Code: `src/features/users/components/ops-users.tsx`, `src/features/users/components/ops-user.tsx`, `src/features/users/components/new-staff.tsx`, `src/features/users/components/user-suspensions.tsx`, `src/features/users/filters.ts`.

### O16 Fare rules

- `/ops/fare-rules` shows the prices of each vehicle type next to the legal limit: the first kilometres, each kilometre after, each minute and the discount for a shared ride. "Change" opens a form below the prices.
- The form does not accept a price above the legal limit. The API gives the limits.
- Beside the form is what a ride of 10 km costs with the typed prices, alone and shared. Nobody pays this number: the API works out every real fare, with the minutes and the busy hours ([ADR-0004](../04-adr/0004-frontend-holds-no-business-rules.md)).
- Each change makes a new version. New prices count for new bookings only. The page lists all versions, with a filter by vehicle type.
- When another Admin has saved new prices in the meantime, the form cannot be saved any more. It says so, and "Show the new prices" starts it again with them. The API refuses a change to old prices as well.
- API: `GET /fare-rules`, `PATCH /fare-rules/{id}`, `GET /fare-rules/history`.
- Code: `src/features/fares/components/fare-rules.tsx`, `src/features/fares/components/change-fare.tsx`, `src/features/fares/components/fare-history.tsx`, `src/features/fares/fares.ts`.

### O17 Flood reports and zones

- `/ops/floods` shows the reports of riders and drivers, on a map and in a list: what they wrote, the votes, and when the report ends. The API confirms a report by votes, or at once when the reporter is a trusted driver. Officers cannot confirm one. Only an Admin can remove a report, with a reason.
- The status is worked out from the votes: new, confirmed, or "Looks false" when more people disagree than agree.
- `/ops/zones` shows the zones, on a map and in a list. A zone is a circle or a polygon that some vehicle types may not enter, with a start, an end and a reason that riders see.
- `/ops/zones/new` makes a zone. The centre or the corners are chosen on the map, or typed. Later an officer can change the vehicle types, the times and the reason, or remove the zone.
- API: `GET /flood-reports`, `DELETE /flood-reports/{id}`, `/zone-rules`.
- Code: `src/features/zones/components/ops-floods.tsx`, `src/features/zones/components/ops-zones.tsx`, `src/features/zones/components/new-zone.tsx`, `src/features/zones/components/zone-map.tsx`, `src/features/zones/zones.ts`.

### Payments

- `/ops/payments` lists the bKash payments with filters by purpose and status, and the results of the nightly checks.
- `/ops/payments/{id}` shows one payment. Officers can refund all or a part of it, with a reason and a case number (optional).
- Only an Admin can record the result of an unclear refund, or run the check of a day again.
- API: `GET /payments`, `GET /payments/{id}`, `POST /payments/{id}/refund`, `POST /payments/refunds/{id}/resolve`, `/payments/reconciliations`.
- Code: `src/features/ledger/components/ops-payments.tsx`, `src/features/ledger/components/ops-payment.tsx`, `src/features/ledger/components/refund-dialog.tsx`, `src/features/ledger/components/refunds.tsx`, `src/features/ledger/components/reconciliations.tsx`.
- Limit: nobody has tried this with the real bKash ([R-31](../02-arc42/11-risks-and-technical-debt.md)).

### Dispatch

- `/ops/dispatch` lists which drivers were offered a ride and what they answered, the newest first, with filters by ride, driver and answer.
- With `?rideId=` in the address, it shows the story of one ride, round by round.
- API: `GET /dispatch/attempts`, `GET /dispatch/rides/{rideId}`.
- Code: `src/features/dispatch/components/dispatch-inspector.tsx`, `src/features/dispatch/reads.ts`, `src/features/dispatch/filters.ts`.

### Docker, hosting and deployment

- **Docker.** `docker compose --profile app up -d --build` in the folder `bhorsha/` of Bhorsha_Backend starts the web app, the API and the database together. The Dockerfile of the API is there too. The web app has its own `Dockerfile` from the part `numman` ([ADR-0017](../04-adr/0017-ship-the-web-app-as-a-container-image-too.md)), and the compose file builds the web app with it.
- **Hosting.** The web app is on Vercel, the API on Render and the database on Neon, all in Singapore. The addresses, the settings and the limits are in [§7 Hosting](../02-arc42/07-deployment-view.md#hosting).
- **Deployment.** After a merge into `main`, Render waits for all checks and then deploys the API. The workflow does the same for the web app. The driver app and the support app are deployed by hand ([§7 From main to the live site](../02-arc42/07-deployment-view.md#from-main-to-the-live-site)).
- **Merging.** `main` is protected. A change needs a pull request, and only the owner of the repository can merge it. GitHub does not ask for a green CI before a merge ([R-36](../02-arc42/11-risks-and-technical-debt.md)), so look at the result before you merge.
- The driver app is in this repository and in Bhorsha_Backend. The two copies are not the same ([R-37](../02-arc42/11-risks-and-technical-debt.md)).

## What differs from the design

The last column says why, or what would have to change first.

| Screen | The design shows | The web app | Reason |
|--------|------------------|-------------|--------|
| Menu | 7 links for a Support Officer and 11 for an Admin. None for Payments, Dispatch and Zones. Strikes and appeals are one link. | 12 and 15 links. The three stand beside the page they are closest to. | These pages exist, and an officer has to find them |
| Menu, O17 | Flood reports only for an Admin | Both roles see them. Only an Admin can remove one. | The API gives them to both |
| R02 | Gender (optional), and no password | A password, and no question about gender | API: it needs a password, and takes the gender only from a rider who is logged in, while women-only sharing is on |
| R02 | A line about the Terms and the Privacy Policy | No such line | The team: these texts do not exist |
| R02 | One form for everybody | A page of its own for drivers, with the licence number | API: a driver needs the number at the sign-up |
| O01 | "Lost your password? Ask an Admin to reset it." | "Reset it with a code by SMS" | API: an Admin cannot set a password for someone else |
| O02 | Rides per hour, the time to find a driver, requests matched, rides cancelled | Nothing | API: it does not give these numbers. The two charts belong to the part `nasrin`. |
| O02 | The number of approved drivers for a Support Officer | Only for an Admin | API: it gives the list of drivers to Admins only |
| O12 | Search by name, phone or licence. The vehicle of each driver, and how many of their papers are there ("5 of 5"). | No search and no vehicle. The list says how many papers wait for a check. | API: `GET /drivers` has none of these |
| O13 | Insurance, a photo with the vehicle and a "valid until" date. No fitness certificate. | The five papers of the API, with the fitness certificate. No date. | The team: change the drawing, or add this to the API |
| O14 | Search by name or phone. One tab for all staff. | Filters by role and status, and "Open user number" | API: `GET /users` has no search, and filters by one role at a time |
| O17 | The name of the road and the depth of the water | The words of the reporter and the position | API: a report has no road name and no depth |
| Several | Names of people in cases, zones and prices | "user #5", for an Admin with a link | API: a Support Officer may not read users |
| No screen | Nothing for `/reset-password`, `/account`, Payments, Dispatch and Zones | These pages are built from the shared components | – |

What the API lacks for the pages of all parts is in the [API table](api-table.md#what-is-missing).

**Evidence:** `src/app/`, `src/app/globals.css`, `src/components/ui/`, `src/components/layout/`, `src/lib/forms/`, `src/lib/api/`, `src/features/ops/`, `src/features/identity/`, `src/features/account/`, `src/features/dashboard/`, `src/features/realtime/`, `src/features/fleet/`, `src/features/users/`, `src/features/fares/`, `src/features/zones/`, `src/features/ledger/`, `src/features/dispatch/`, `src/features/sos/`, `src/proxy.ts`, `src/lib/auth/roles.ts`, `driver-app/src/app/globals.css`, `.github/workflows/ci.yml`, the controllers of Bhorsha_Backend, and the Penpot file "Bhorsha v2"
