# Rendering and speed of the web app

This page says for every page of the web app where it is made (on the server or in the browser) and why. Then it lists what keeps the pages light, and the measurements before and after. It covers the web app only. The driver app is a static export, so all its pages are files that read their data in the browser.

In short:

- Every page has a static frame, which arrives at once. What belongs to the person who is logged in follows from the server, part by part.
- On a slow phone line, the first data of a page is on the screen after 0.8 seconds. Before, it took 1.9 to 2.3 seconds.
- Maps, the live connection and the rules of a form are loaded only where they are used.
- The largest things left are the pictures of the map, for example on `/ops/live`, `/ops/zones` and `/rider`. See [What is left](#what-is-left).

## Three ways to make a page

| Way | What happens | Good for |
|-----|--------------|----------|
| **Static** (SSG) | Next.js makes the page once, in the build. Everyone gets the same file. | Pages without personal data |
| **Server** (SSR), streamed | The static frame is sent at once. The server asks the API with the token from the cookie, and sends each part as soon as it has the answer (`<Suspense>`). | Pages that show data of the API |
| **Browser** (CSR) | The static frame is sent at once. The browser gets the rest. | What only a browser has: the position of the device, a map, live events |

One page can mix all three, because `cacheComponents` is on in `next.config.ts` (Partial Prerendering). In the list that `pnpm build` prints, `○` is a static page, and `◐` a static frame with parts that follow.

The server keeps no answer of the API for the next visitor. An answer belongs to one person and one token, and a ride or an SOS is old after seconds. The decision and the other options are in [ADR-0014](../04-adr/0014-read-on-the-server-and-stream-into-a-static-frame.md).

## Every page and the reason

### Static

| Page | Why |
|------|-----|
| `/` | The same for everyone. The guard in `src/proxy.ts` sends a person who is logged in to their own area before the page opens. |
| `/login`, `/login/staff`, `/register`, `/register/driver`, `/reset-password` | A form without data. It has to open fast, also while the API sleeps, and wakes it up. |
| `/payments/return` | bKash sends the payer here. The page asks for the payment again and again until it is decided, and only the browser can do that. |
| `/driver` | Text and two links |
| `/ops/users/new`, `/ops/zones/new` | Only a form. There is nothing to read first. |
| An address that does not exist | Text and one link, without any code in the browser |

After the login, the header and the menu depend on the role. They are a small streamed part of every page there, so they show the right name and links without a request from the browser.

### From the server, in parts

| Page | Parts that do not wait for each other | Why |
|------|---------------------------------------|-----|
| `/ops` | The greeting, each of the four numbers, the cases | The numbers come from different addresses of the API. A slow one holds back only its own card. |
| `/ops/users`, `/ops/drivers`, `/ops/rides`, `/ops/zones`, `/ops/floods` | The list | The filters and the page number are in the address, so the server knows what to ask. Officers open these lists to read. |
| `/ops/payments` | The payments, the nightly checks | Two lists from two addresses of the API |
| `/ops/dispatch` | The offers, with the story of a ride if the address names one | Officers come here from a ride and want one answer. The browser loads older offers when somebody asks for them. |
| `/ops/users/{id}`, `/ops/drivers/{id}`, `/ops/rides/{id}`, `/ops/payments/{id}` | The record | It is read before anything is pressed |
| `/ops/fare-rules` | The prices with their old versions | Few rows, which change seldom |
| `/ops/live` | The numbers and the lists. The map comes from the browser. | The officer can read before the map is there |
| `/account` | The profile | The fields are filled from the start. An empty field that fills itself later is easy to type into by mistake. |

### In the browser

| Page or part | Why |
|--------------|-----|
| `/rider`, `/rider/choose`, `/rider/ride/{id}`, `/rider/going-your-way`, `/rider/share`, `/rider/report-flood`, `/rider/sos` | They need the position of the device, a map, live events or the planned trip, which only the tab knows. The data changes every few seconds. |
| `/rider/dashboard` | The numbers are counted from all pages of the ride history, because the API has no such numbers. |
| `/rider/safety` | It shows whether the browser may use the location. |
| `/report-problem` | A form. The rides to choose from come after it. |
| The map on `/ops/live`, `/ops/rides/{id}`, `/ops/zones` and `/ops/zones/new` | Leaflet works only in a browser |
| The red SOS bar on the ops pages | New alerts come over the live connection, and only the browser knows which ones the officer has closed |

### Pages of the other parts

These pages show data of the API, so the choice for them is **server** too. Today they still read their data in the browser. The shared way below is ready for them.

| Page | Part |
|------|------|
| `/rider/rides`, `/rider/payments` | `numman` |
| `/ops/cases`, `/ops/cases/{id}`, `/ops/strikes`, `/ops/appeals`, `/ops/audit-logs`, `/ops/sos`, `/ops/support`, `/account/cases`, `/account/cases/{id}`, `/account/strikes` | `nasrin` |
| `/driver/earnings` | `roshni` (inferred) |

## How a page reads on the server

Three steps, with `/ops/users` as the example.

**1. Say once what is read**, in the `reads.ts` of the feature. The server and the browser use the same definition.

```ts
export const usersRead = (filters: UserFilters): Read<Page<User>> => ({
  queryKey: ['users', 'list', filters],
  load: (api) => api.page('/users', filters),
});
```

**2. Read it in the page**, inside `<Suspense>`. The fallback has the shape of what follows.

```tsx
export default function OpsUsersPage({ searchParams }: PageProps<'/ops/users'>) {
  return (
    <>
      <PageHeader title="Users" />
      <Suspense fallback={<ListSkeleton />}>
        <Prefetch reads={searchParams.then((params) => [usersRead(parseUserFilters(fromPage(params)))])}>
          <OpsUsers />
        </Prefetch>
      </Suspense>
    </>
  );
}
```

**3. Use it in the component.** `useRead` finds the answer of the server, and reads again like every other query.

```tsx
const users = useReadPage(usersRead(filters));
```

Good to know:

- Put each part that can be slow in its own `<Suspense>` with its own `<Prefetch>`. Two parts that need the same answer ask the API once.
- What the server cannot read, the browser reads as before: when the API sleeps ([ADR-0016](../04-adr/0016-the-browser-waits-for-a-sleeping-api.md)), when it refuses, or when the 15-minute token has ended. Only the browser can renew a login ([ADR-0009](../04-adr/0009-refresh-token-cookies-renewed-by-the-browser.md)).
- A `reads.ts` imports only types and plain functions. The server loads it as well, so nothing from `src/lib/api/client.ts`.
- "5 minutes ago" changes between the server and the browser. Take the time from `useNow()`, which starts with the time of the server.

Files: `src/lib/api/read.ts`, `src/lib/api/prefetch.tsx`, `src/lib/api/server-data.tsx`, `src/lib/api/use-read.ts`.

## What keeps the pages light

| Means | Where | What it does |
|-------|-------|--------------|
| `next/image` | The picture on `/`, in `src/app/page.tsx` | A phone gets 10.5 kB in a modern format, in the size of its screen, and before everything else |
| `next/image` | The pins of the live map, a driver's papers | A fixed size, so nothing moves when they arrive. Papers are private, so they go through the gateway as they are. |
| `next/dynamic` | The maps, in `src/features/realtime/components/live-console.tsx` and `src/features/zones/components/zone-map.tsx` | Leaflet (42 kB) is loaded only where a map is |
| `import()` | The live connection, in `src/features/realtime/use-live-socket.ts` | `socket.io-client` is loaded after the page is there |
| `import()` | The rules of a form, in `src/lib/forms/use-form.ts` | Zod (20 kB) is loaded when somebody goes into the first field ([ADR-0015](../04-adr/0015-check-forms-with-zod-mini.md)) |
| `next/font` | `src/app/layout.tsx` | Only the Latin letters are loaded ahead. The Bangla letters and the digits of codes come when a page uses them. |
| `loading.tsx`, and the fallback of each `<Suspense>` | Every area of the app | A grey shape of the page, as high as what follows, so nothing jumps |
| `error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx` | Every area of the app | The menu and the SOS stay, and there is a button to try again. Next.js sends these files with every page, so they use no other code of the app. |

## Measurements

### How

- **Before** is `main` at `3da6521`. **After** is the branch `siam` at `30178c4`. Both are production builds, and both used the same API with the same data on the same computer, on 2026-12-29.
- The browser is Chromium. Each number is the middle one of three loads with an empty cache.
- The line is a slow phone line: 150 ms each way, 1.6 Mbit/s down and 0.75 Mbit/s up. The processor is slowed down four times.
- Public and rider pages are measured at 390 × 844, ops pages at 1440 × 900.
- The pages that came with the merge of 2026-12-30 are not in the tables. The numbers of `/rider` are those of the old page, which did everything on one page.

### When the first data is on the screen

The time until the page shows something that only the API knows, such as the first phone number in the list.

| Page | Before | After |
|------|--------|-------|
| `/account` | 1.9 s | 0.8 s |
| `/ops/users` | 2.1 s | 0.8 s |
| `/ops/users/{id}` | 2.1 s | 0.8 s |
| `/ops/drivers` | 2.2 s | 0.8 s |
| `/ops/drivers/{id}` | 2.3 s | 0.8 s |
| `/ops/fare-rules` | 2.1 s | 0.8 s |
| `/ops/zones` | 2.2 s | 0.8 s |
| `/ops/payments` | 2.1 s | 0.8 s |
| `/ops/dispatch` | 2.1 s | 0.8 s |

### Loading

FCP is the first thing on the screen, LCP the largest one. CLS says how much the page moves while it loads: below 0.1 is good. The JavaScript is everything that is loaded in the first seconds, also for the pages that the menu loads ahead.

| Page | FCP, ms | LCP, ms | CLS | JavaScript, kB | Fonts, kB |
|------|---------|---------|-----|----------------|-----------|
| `/` | 808 → 844 | 808 → 844 | 0 → 0 | 174 → 185 | 129 → 27 |
| `/login` | 1664 → 808 | 1664 → 808 | 0 → 0 | 169 → 180 | 89 → 27 |
| `/register` | 1684 → 820 | 1684 → 820 | 0 → 0 | 162 → 169 | 89 → 27 |
| `/reset-password` | 800 → 812 | 800 → 812 | 0 → 0 | 162 → 169 | 89 → 27 |
| `/account` | 772 → 792 | 1968 → 792 | 0.099 → 0 | 185 → 207 | 89 → 27 |
| `/rider` | 756 → 776 | 3828 → 3732 | 0.116 → 0 | 303 → 311 | 89 → 50 |
| `/ops` | 804 → 808 | 804 → 808 | 0.003 → 0 | 297 → 293 | 89 → 27 |
| `/ops/live` | 800 → 816 | 2336 → 5684 | 0.044 → 0.05 | 297 → 333 | 89 → 27 |
| `/ops/drivers` | 796 → 808 | 796 → 808 | 0.023 → 0.001 | 304 → 294 | 89 → 27 |
| `/ops/drivers/{id}` | 780 → 828 | 2964 → 936 | 0 → 0 | 311 → 296 | 89 → 27 |
| `/ops/users` | 796 → 816 | 2164 → 816 | 0 → 0.001 | 304 → 285 | 89 → 27 |
| `/ops/users/{id}` | 784 → 808 | 2144 → 808 | 0 → 0 | 304 → 279 | 89 → 27 |
| `/ops/fare-rules` | 776 → 812 | 1968 → 812 | 0.04 → 0.001 | 304 → 287 | 89 → 27 |
| `/ops/zones` | 768 → 808 | 5300 → 5184 | 0 → 0.001 | 353 → 331 | 89 → 27 |
| `/ops/payments` | 808 → 820 | 1980 → 820 | 0.017 → 0.001 | 305 → 298 | 89 → 27 |
| `/ops/dispatch` | 784 → 804 | 784 → 804 | 0 → 0.004 | 297 → 270 | 89 → 27 |

### The code of each page

JavaScript that the page itself asks for, compressed. The menu loads more after that.

| Page | Before, kB | After, kB |
|------|------------|-----------|
| `/` | 145.6 | 147.1 |
| `/login` | 156.7 | 162.3 |
| `/register` | 157.5 | 163.1 |
| `/reset-password` | 157.2 | 163.0 |
| `/account` | 162.1 | 167.0 |
| `/rider` | 221.4 | 212.4 |
| `/ops` | 176.5 | 172.9 |
| `/ops/live` | 196.6 | 184.6 |
| `/ops/drivers` | 180.1 | 172.6 |
| `/ops/drivers/{id}` | 182.0 | 182.9 |
| `/ops/users` | 181.3 | 171.7 |
| `/ops/users/{id}` | 181.5 | 174.8 |
| `/ops/fare-rules` | 180.6 | 174.1 |
| `/ops/zones` | 184.9 | 177.5 |
| `/ops/payments` | 181.9 | 175.0 |
| `/ops/dispatch` | 180.5 | 172.7 |

The stylesheet grew from 10.8 to 13.7 kB, because it has the new design and still the old colour names.

### What the numbers say

- **Data comes much earlier.** The browser no longer has to load the code first and then ask. This is the main gain.
- **The fonts were the easiest win:** 62 kB less on almost every page.
- **The public pages have a little more code** (1.5 to 6 kB), for the checks beside each field, the new design and the error pages. `/login` and `/register` still open more than 0.8 seconds earlier, because the fonts no longer hold them back. `/` and `/reset-password` are 12 to 36 milliseconds slower, which nobody notices.
- **`/ops/live` cannot be compared directly.** Without a Google key, the old page had no map, only two tables. Now the text is there after 0.8 seconds, and the largest thing is a picture of the map.

## What is left

- **The pictures of the map.** `/ops/live` shows 25 of them at 1440 × 900, together about 780 kB from OpenStreetMap. On the slow line the last one arrives after more than 5 seconds. On a normal line this is not visible. A smaller map or a map server of our own would help.
- **`/rider`** showed its largest part after 3.7 seconds on the slow line, because the map is in the first view. The page was rebuilt on 2026-12-30. The two address fields come first now, and the map after them. It has not been measured again.
- **The code of all pages together** starts at about 140 kB: React, Next.js and TanStack Query. A page cannot go below that.
- **When all code files of a page are blocked** while someone changes the page, the grey shape stays, and no error page comes. Next.js 16.4.6 tries each file twice and says nothing. Loading the page again helps.

## Measure again

Build both versions with `pnpm build`, start them on two ports against the same API, and load each page with the settings above. The Lighthouse panel of Chrome gives FCP, LCP and CLS with similar settings (mobile, slow 4G). Measure before you change something, or there is nothing to compare with.

**Evidence:** `next.config.ts`, `src/app/`, `src/lib/api/prefetch.tsx`, `src/lib/api/server-data.tsx`, `src/lib/api/use-read.ts`, `src/lib/forms/use-form.ts`, `src/features/geo/open-street-map.ts`, `src/features/realtime/use-live-socket.ts`, the `reads.ts` files in `src/features/`, and the output of `pnpm build`
