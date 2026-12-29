---
status: accepted
date: 2026-12-29
decision-makers: project maintainers
---

# Check forms with Zod Mini, and load the rules when a form is used

## Context and Problem Statement

Each form had its own checks, written by hand, and some had none. What the API refused was shown above the form and not beside the field. The work distribution asks for the same rules as the API, a message beside each field, and one shared way for all parts. Which tool holds the rules, and how is it loaded without making the public pages heavy?

## Decision Drivers

* The same rules as the API, in one place for each form.
* The message is beside the field that it is about, also when the API is the one that refuses.
* The login and the sign-up must stay light: they are the first pages of a new user.
* Other parts must be able to use it with a few lines.

## Considered Options

* Zod Mini, loaded when somebody goes into the first field, with one small hook (chosen)
* Zod, as part of the page
* React Hook Form with a Zod resolver
* Checks written by hand in each form
* Only the checks of the API

## Decision Outcome

Chosen option: "Zod Mini, loaded when somebody goes into the first field", because the rules are short and typed, and the page does not get heavier.

* The rules of a feature are in its `forms.ts`. `src/lib/forms/fields.ts` has the fields that many forms share: phone, password, code, name, email and amounts.
* A form calls `useForm(() => import('../forms').then((rules) => rules.staffForm), { … })` from `src/lib/forms/use-form.ts`. The import runs when somebody goes into the first field, or at the latest when they send the form.
* The hook shows each problem beside its field, puts the cursor into the first wrong one, blocks a second press, and shows the 400 and 409 answers of the API beside the field that they are about.
* How to use it is in [the `siam` part](../parts/siam-branch.md#a-form).

The rules of a form are about the shape of the input: lengths, formats and what is required. Rules of the business stay in the API ([ADR-0004](0004-frontend-holds-no-business-rules.md)), and the API checks every field again.

### Consequences

* Good, because every form of the `siam` part behaves the same way.
* Good, because the 20 kB of Zod are not part of any page.
* Good, because the type of what is sent comes from the rules.
* Bad, because the rules exist twice, here and in the API. When a rule changes there, somebody must change it here. Until then the user sees the answer of the API, beside the field.
* Bad, because Zod Mini writes rules in another way than most examples on the web: `z.string().check(z.minLength(2))` instead of `z.string().min(2)`.
* Neutral, because without a connection the rules cannot be loaded. The form says so, and nothing is sent.

### Confirmation

`src/lib/forms/use-form.test.tsx`, `src/lib/forms/fields.test.ts` and `src/lib/forms/refused-fields.test.ts` check the shared way. `src/features/identity/forms.test.ts` and `src/features/identity/identity-forms.test.tsx` check the forms for the login, the sign-up, the new password and staff.

## Pros and Cons of the Options

### Zod, as part of the page

* Good, because its style is the one in most examples.
* Bad, because it is larger than Zod Mini, and every page with a form would load it at once.

### React Hook Form with a Zod resolver

* Good, because it is well known and made for long forms.
* Bad, because it is one more library, and the forms here have two to six fields.

### Checks written by hand

* Good, because they need no library.
* Bad, because each form does it in its own way, and rules get forgotten.

### Only the checks of the API

* Good, because every rule exists once.
* Bad, because the user learns about a wrong phone number only after a trip to the server. On a slow line that takes a second, and longer while the API sleeps.

## More Information

Evidence: `src/lib/forms/`, `src/features/identity/forms.ts`, `src/features/fares/forms.ts`, `src/features/fleet/forms.ts`, `src/features/ledger/forms.ts`, `src/features/zones/forms.ts`, `package.json`. First git evidence: `47a99ed`. The size of Zod Mini was measured in the production build on 2026-12-29.
