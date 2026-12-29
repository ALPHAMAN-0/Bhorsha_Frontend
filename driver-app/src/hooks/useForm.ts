import { type FormEvent, useId, useState } from 'react';
import type { z } from 'zod';
import { refusedFields } from '@/lib/refusals';
import { useAction } from './useAction';

/** What one input of a form needs. */
export interface FormField {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  /** What is wrong with it, once the driver has tried to send the form. */
  problem?: string;
}

/**
 * A form checked by a Zod schema. Nothing is sent until every field passes; then each problem shows
 * beside its field, and so does what the API refuses about a field. Typing takes the problem away.
 */
export function useForm<Schema extends z.ZodObject>(
  schema: Schema,
  initial: Record<keyof z.input<Schema> & string, string>,
) {
  type Name = keyof z.input<Schema> & string;
  const id = useId();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const { busy, error, setError, run } = useAction();

  function set(name: Name, value: string) {
    setValues((now) => ({ ...now, [name]: value }));
    setProblems((now) =>
      Object.fromEntries(Object.entries(now).filter(([key]) => key !== name)),
    );
  }

  function show(found: Record<string, string>, form: HTMLFormElement) {
    setProblems(found);
    const first = [...form.elements].find(
      (input) => (input.getAttribute('name') ?? '') in found,
    );
    if (first instanceof HTMLElement) {
      first.focus();
    }
  }

  /** For the form's onSubmit: `send` gets the checked values. */
  function submit(send: (checked: z.output<Schema>) => Promise<unknown>) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const checked = schema.safeParse(values);
      if (!checked.success) {
        setError(null);
        show(firstProblems(checked.error), form);
        return;
      }
      setProblems({});
      void run(
        () => send(checked.data),
        (refusal) => {
          const refused = refusedFields(refusal, Object.keys(values));
          show(refused, form);
          return Object.keys(refused).length > 0;
        },
      );
    };
  }

  return {
    values: values as Record<Name, string>,
    set,
    field: (name: Name): FormField => ({
      id: `${id}-${name}`,
      name,
      value: values[name],
      onChange: (value) => set(name, value),
      problem: problems[name],
    }),
    submit,
    reset: () => setValues(initial),
    busy,
    error,
    setError,
    run,
  };
}

/** One problem a field is enough: the first one. */
function firstProblems(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(
    [...error.issues]
      .reverse()
      .map((issue) => [String(issue.path[0]), issue.message]),
  );
}
