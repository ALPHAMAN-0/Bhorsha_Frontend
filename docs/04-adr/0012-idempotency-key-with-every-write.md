---
status: accepted
date: 2026-12-23
decision-makers: project maintainers
---

# Send an idempotency key with every write

## Context and Problem Statement

A rider presses "Book" and the connection drops. The ride may be booked or not, and the rider presses again. The same can happen with a payment. The API can run a request only once when the request has an `Idempotency-Key` header: a repeat with the same key gets the first answer. When should the web app use the same key, and when a new one?

## Decision Drivers

* A double press or a retry must not book or pay twice.
* The same trip, booked again later on purpose, must be a new ride.
* A developer who adds a form should not have to think about it.

## Considered Options

* The API client adds a key to every write and keeps it until a clear answer (chosen)
* Each form makes its own key
* No keys, only a disabled button while a call runs

## Decision Outcome

Chosen option: "The API client adds a key to every write and keeps it until a clear answer", because all writes go through one function, so no form can forget it.

`src/lib/api/client.ts` asks `src/lib/api/idempotency.ts` for the key of the method, the path and the body. The same action gets the same key while no clear answer came: after a network error, after a 5xx, or while the API says that the first request is still running. After any other answer, the next press gets a new key. A key without an answer is forgotten after two minutes. The gateway passes the header on.

### Consequences

* Good, because a retry after a lost connection is safe for bookings, payments and messages.
* Good, because it works without code in the forms.
* Bad, because the keys are kept in memory. After a reload of the page, the next press is a new action.
* Bad, because uploads of files send no key.
* Bad, because the client knows the "still running" answer by its English text. See [R-27 in section 11](../02-arc42/11-risks-and-technical-debt.md).

### Confirmation

`src/lib/api/idempotency.test.ts` and `src/lib/api/client.test.ts` check when a key is kept and when it is new.

## Pros and Cons of the Options

### Each form makes its own key

* Good, because a form knows best what one action is.
* Bad, because one forgotten form is enough to pay twice.

### No keys

* Good, because there is no code for it.
* Bad, because a disabled button does not help after a lost connection.

## More Information

Evidence: `src/lib/api/client.ts`, `src/lib/api/idempotency.ts`, `src/app/api/v1/[...path]/route.ts`. First git evidence: `9c09bb3` (2026-12-23). Written on 2026-12-24 from the code.
