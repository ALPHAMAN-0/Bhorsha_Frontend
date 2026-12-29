'use client';

import { type FormEvent, useRef, useState } from 'react';
import type { $ZodIssue, $ZodObject, input, output } from 'zod/v4/core';
import { ApiError } from '../api/errors';
import { refusedFields } from './refused-fields';

/** A z.object, of Zod Mini or of the full Zod. */
interface Rules extends $ZodObject {
  safeParse: (values: unknown) => { success: true; data: unknown } | { success: false; error: { issues: readonly $ZodIssue[] } };
}

type Problems = Record<string, string>;
type TextName<Values> = { [Name in keyof Values]-?: Values[Name] extends string ? Name : never }[keyof Values] & string;

/** What ties an <Input>, a <Select> or a <Textarea> to its value in the form. */
export interface TextProps {
  name: string;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
}

/**
 * The shared way to make a form. A Zod schema checks it, with the same rules as the API:
 *
 *   const form = useForm(() => import('../forms').then((rules) => rules.staffForm), { fullName: '', phone: '' });
 *   <form {...form.sendTo((input) => create.mutateAsync(input))}>
 *     <ErrorAlert error={form.error} title="The account was not created" />
 *     <Field label="Full name" error={form.problem('fullName')}>
 *       <Input {...form.text('fullName')} maxLength={100} />
 *     </Field>
 *     <Button type="submit" loading={form.busy}>Create account</Button>
 *   </form>
 *
 * The import() keeps Zod out of the page: its 20 kB are loaded when someone goes into the first field.
 * So a component takes nothing else from a file with schemas. The largest lengths are in types.ts.
 *
 * Nothing is sent until every field passes. Until then each problem shows beside its field, and the first
 * wrong field gets the focus. What the API refuses (400 and 409) goes beside the field it is about;
 * anything else is in `error`. Typing takes the problem of a field away.
 *
 * `initial` may be what the API has now. When that changes, the fields that nobody has typed in follow it.
 */
export function useForm<Schema extends Rules>(rules: () => Promise<Schema>, initial: input<Schema>) {
  type Values = input<Schema>;
  type Name = keyof Values & string;
  const names = Object.keys(initial) as Name[];
  const [values, setValues] = useState<Values>(initial);
  const [start, setStart] = useState<Values>(initial);
  const [problems, setProblems] = useState<Problems>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const sending = useRef(false);

  // The page has read its data again. An old value that stayed in the form would be saved as a change,
  // and undo what somebody else has just done.
  if (names.some((name) => !same(initial[name], start[name]))) {
    setStart(initial);
    setValues((now) => {
      const untouched = names.filter((name) => same(now[name], start[name]));
      return { ...now, ...Object.fromEntries(untouched.map((name) => [name, initial[name]])) };
    });
  }

  function set<N extends Name>(name: N, value: Values[N]) {
    setValues((now) => ({ ...now, [name]: value }));
    setSent(false);
    setProblems((now) => Object.fromEntries(Object.entries(now).filter(([field]) => field !== name)));
  }

  function show(found: Problems, form: HTMLFormElement) {
    setProblems(found);
    const first = [...form.elements].find((element) => (element.getAttribute('name') ?? '') in found);
    if (first instanceof HTMLElement) first.focus();
  }

  async function submit(form: HTMLFormElement, send: (checked: output<Schema>) => unknown) {
    // A second press comes before the button is drawn as switched off.
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const schema = await rules().catch(() => {
        throw new ApiError(0, 'NETWORK_ERROR', 'The form could not be checked. Look at your connection and try again.');
      });
      const checked = schema.safeParse(values);
      if (!checked.success) {
        show(firstProblems(checked.error.issues), form);
        return;
      }
      setProblems({});
      setSent(false);
      await send(checked.data as output<Schema>);
      setSent(true);
    } catch (refusal) {
      const refused = refusedFields(refusal, names);
      if (Object.keys(refused).length > 0) show(refused, form);
      else setError(refusal);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return {
    values,
    set,
    /** What is wrong with a field, for <Field error>. */
    problem: (name: Name): string | undefined => problems[name],
    /** The props of an <Input>, a <Select> or a <Textarea>. */
    text: (name: TextName<Values>): TextProps => ({
      name,
      value: values[name as Name] as string,
      onChange: (event) => set(name as Name, event.target.value as Values[Name]),
    }),
    /** The props of the <form>. `send` gets the checked values and returns the promise of the call. */
    sendTo: (send: (checked: output<Schema>) => unknown) => ({
      // Zod says what is wrong, beside the field. The browser's own bubbles stay away.
      noValidate: true,
      // The browser keeps what it has loaded, so only the first field costs something. If it fails, the button tries again.
      onFocus: () => void rules().catch(() => undefined),
      onSubmit: (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void submit(event.currentTarget, send);
      },
    }),
    /** Shows a refusal that came from another step: beside its field, or in `error`. */
    refuse: (refusal: unknown) => {
      const refused = refusedFields(refusal, names);
      setProblems(refused);
      setError(Object.keys(refused).length > 0 ? null : refusal);
    },
    busy,
    error,
    /** True after it was sent, until something is typed again: for "Saved." */
    sent,
    /** Back to the values it started with, or to others. */
    reset: (next: Values = initial) => {
      setValues(next);
      setProblems({});
      setError(null);
      setSent(false);
    },
    /** True once something differs from the start: a "Save" button can stay off until then. */
    changed: names.some((name) => !same(values[name], initial[name])),
  };
}

/** By content: the value of a field can be a list, and a list that is read again is a new one. */
function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** One problem for each field is enough: the first one. */
function firstProblems(issues: readonly $ZodIssue[]): Problems {
  return Object.fromEntries([...issues].reverse().map((issue) => [String(issue.path[0] ?? ''), issue.message]));
}
