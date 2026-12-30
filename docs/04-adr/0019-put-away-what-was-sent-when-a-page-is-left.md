---
status: accepted
date: 2026-12-30
decision-makers: project maintainers
---

# Put away what was sent when a page is left

## Context and Problem Statement

With Cache Components ([ADR-0014](0014-read-on-the-server-and-stream-into-a-static-frame.md)), Next.js does not throw a page away when the user leaves it. It hides up to three pages and shows them again with everything in them ([Next.js: Preserving UI state](https://nextjs.org/docs/app/guides/preserving-ui-state)). For a list that is good, because its filters and its place are still there. For something that was sent it is wrong. Before this decision, a rider who came back to the SOS page saw the answer to the last SOS and no button for a new one. A form for deep water or for a report still had the text that was already sent. How should a page treat what is left in it?

## Decision Drivers

* Nobody may take the answer to an old SOS for the answer to a new one.
* What was typed and not sent must not be lost by a look at another page.
* It has to be easy, because every new form needs it.

## Considered Options

* Put away what was sent at the moment when the page is left, with one shared helper (chosen)
* Switch Cache Components off
* Empty a page every time it is opened

## Decision Outcome

Chosen option: "put away what was sent at the moment when the page is left", because it is what the guide of Next.js advises, and it keeps what the user has only typed.

* `useOnLeave` in `src/lib/use-on-leave.ts` runs a function when its page is hidden or closed. A page uses it to forget an answer.
* `useStartAgain` in the same file is for a form with many parts. After the form was sent and the page was left, all of it starts empty.
* The SOS page, the booking, the deep water form and the report forms use them.
* A rating stays: the API takes only one for each person and ride, so there is nothing to send again.

### Consequences

* Good, because a page that is opened again never shows an old answer.
* Good, because a text that was not sent is still there.
* Bad, because the author of a new form has to think of it. Nothing warns when the helper is missing.
* Bad, because a normal test does not show the problem: it opens a page once, and closes it.
* Neutral, because the driver app and the support app do not use Cache Components and do not need it.

### Confirmation

`src/lib/use-on-leave.test.tsx` checks both helpers. `src/lib/__tests__/kept-page.tsx` hides a page in a test and shows it again as Next.js does. `src/features/rider/__tests__/rider-pages.test.tsx` (SOS and deep water), `src/features/rider/__tests__/rider-booking.test.tsx` and `src/features/account/account.test.tsx` use it.

## Pros and Cons of the Options

### Switch Cache Components off

* Good, because every page starts empty by itself.
* Bad, because the pages lose their static frame and the first data that comes with it ([ADR-0014](0014-read-on-the-server-and-stream-into-a-static-frame.md)).
* Bad, because the lists lose their place when an officer comes back to them.

### Empty a page every time it is opened

* Good, because the page is always the same.
* Bad, because a rider who looks up a street name on another page finds the half-written report gone.
* Bad, because the old answer is on the screen for a moment before it is emptied (inferred).

## More Information

Evidence: `src/lib/use-on-leave.ts`, `src/features/rider/components/rider-sos.tsx`, `src/features/rider/components/choose-ride.tsx`, `src/features/flood/components/flood-report-form.tsx`, `src/features/account/components/report-problem-form.tsx`, `src/features/account/components/my-cases.tsx`. First git evidence: `127ee7a` (2026-12-30). How to use it in a new form is in [section 8 of arc42](../02-arc42/08-crosscutting-concepts.md#a-page-that-is-opened-again).
