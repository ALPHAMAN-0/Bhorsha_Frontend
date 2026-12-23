---
status: accepted
date: 2026-12-24
decision-makers: project maintainers
---

# The service worker keeps only an offline page

## Context and Problem Statement

A rider can install the web app on a phone. An installed app should not show the browser's error page when there is no connection, so it needs a service worker. A service worker can also store pages and API answers. Bhorsha pages show fares, positions, phone numbers and payments. What may the service worker store?

## Decision Drivers

* Nobody may act on an old fare or an old ride status.
* Personal data should not stay on a phone after the logout.
* The code should stay small enough to understand in one reading.

## Considered Options

* Store only an offline page and its icon (chosen)
* Store pages and API answers, and show the old ones without a connection
* No service worker

## Decision Outcome

Chosen option: "Store only an offline page and its icon", because it is the only option that gives an installed app and never shows old data.

`public/sw.js` stores `/offline.html` and `/icon-192.png`. It tries the network first for each page, and shows the offline page when that fails. It does not touch API calls. `src/components/layout/service-worker.tsx` registers it only in a production build.

### Consequences

* Good, because no fare, ride or personal data is stored by the service worker.
* Good, because a new release needs no clean-up of old pages.
* Bad, because nothing works offline. A rider without a connection cannot see the ride or the pickup PIN.
* Bad, because there are no push notifications. The service worker has no handler for them. See [R-22 in section 11](../02-arc42/11-risks-and-technical-debt.md).

### Confirmation

Reviewers check that the list in `public/sw.js` holds only the offline page and the icon. No automated test covers the service worker.

## Pros and Cons of the Options

### Store pages and API answers

* Good, because the last ride could be seen without a connection.
* Bad, because the page could show a wrong price, a wrong driver or a ride that has ended.
* Bad, because personal data would stay on the phone.

### No service worker

* Good, because there is nothing to maintain.
* Bad, because the installed app would show the browser's error page without a connection.

## More Information

Evidence: `public/sw.js`, `public/offline.html`, `src/app/manifest.ts`, `src/components/layout/service-worker.tsx`. The comment at the top of `public/sw.js` states the reason. First git evidence: `93cb3be` (2026-12-24). Written on 2026-12-24 from the code.
