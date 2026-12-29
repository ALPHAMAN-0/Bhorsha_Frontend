'use client';

import { type FormEvent, useRef, useState } from 'react';
import { type $ZodIssue, type $ZodObject, type input, type output, safeParse } from 'zod/v4/core';
import { refusedFields } from './refused-fields';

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
 *   const form = useForm(staffForm, { fullName: '', phone: '' });
 *   <form {...form.sendTo((input) => create.mutateAsync(input))}>
 *     <ErrorAlert error={form.error} title="The account was not created" />
 *     <Field label="Full name" error={form.problem('fullName')}>
 *       <Input {...form.text('fullName')} maxLength={100} />
 *     </Field>
 *     <Button type="submit" loading={form.busy}>Create account</Button>
 *   </form>
 *
 * Nothing is sent until every field passes. Then each problem shows beside its field, and the first
 * wrong field gets the focus. What the API refuses (400 and 409) goes beside the field it is about;
 * anything else is in `error`. Typing takes the problem of a field away.
 */
export function useForm<Schema extends $ZodObject>(schema: Schema, initial: input<Schema>) {
  type Values = input<Schema>;
  type Name = keyof Values & string;
  const [values, setValues] = useState<Values>(initial);
  const [problems, setProblems] = useState<Problems>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const sending = useRef(false);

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
    setError(null);
    const checked = safeParse(schema, values);
    if (!checked.success) {
      show(firstProblems(checked.error.issues), form);
      return;
    }
    setProblems({});
    setSent(false);
    sending.current = true;
    setBusy(true);
    try {
      await send(checked.data);
      setSent(true);
    } catch (refusal) {
      const refused = refusedFields(refusal, Object.keys(initial));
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
      onSubmit: (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void submit(event.currentTarget, send);
      },
    }),
    /** Shows a refusal that came from another step: beside its field, or in `error`. */
    refuse: (refusal: unknown) => {
      const refused = refusedFields(refusal, Object.keys(initial));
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
    changed: Object.keys(initial).some((name) => values[name as Name] !== (initial as Values)[name as Name]),
  };
}

/** One problem for each field is enough: the first one. */
function firstProblems(issues: readonly $ZodIssue[]): Problems {
  return Object.fromEntries([...issues].reverse().map((issue) => [String(issue.path[0] ?? ''), issue.message]));
}
