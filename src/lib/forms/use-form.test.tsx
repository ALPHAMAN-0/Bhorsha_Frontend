import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z as fullZod } from 'zod';
import * as z from 'zod/mini';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { ApiError } from '../api/errors';
import { needed, phone } from './fields';
import { useForm } from './use-form';

const send = vi.fn();
const schema = z.object({ fullName: needed(100, 'Type the full name'), phone });
const rules = vi.fn(() => Promise.resolve(schema));

const noteSchema = fullZod.object({ note: fullZod.string().trim().min(1, 'Write a note first') });

function NoteForm() {
  const form = useForm(() => Promise.resolve(noteSchema), { note: '' });
  return (
    <form aria-label="Staff" {...form.sendTo(({ note }) => send(note.length))}>
      <Field label="Note" error={form.problem('note')}>
        <Input {...form.text('note')} />
      </Field>
    </form>
  );
}

function Form() {
  const form = useForm(rules, { fullName: '', phone: '' });
  return (
    <form aria-label="Staff" {...form.sendTo(send)}>
      <ErrorAlert error={form.error} title="Not saved" />
      <Field label="Full name" hint="As on the ID card" error={form.problem('fullName')}>
        <Input {...form.text('fullName')} />
      </Field>
      <Field label="Phone" error={form.problem('phone')}>
        <Input {...form.text('phone')} />
      </Field>
      <Button type="submit" loading={form.busy} disabled={!form.changed}>
        Save
      </Button>
    </form>
  );
}

/** A form that starts with what the API has, as the page of a user does. */
function UserForm({ user }: { user: { fullName: string; phone: string } }) {
  const form = useForm(rules, user);
  return (
    <form aria-label="Staff" {...form.sendTo(send)}>
      <Input aria-label="Full name" {...form.text('fullName')} />
      <Input aria-label="Phone" {...form.text('phone')} />
      <Button type="submit" disabled={!form.changed}>
        Save
      </Button>
    </form>
  );
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.submit(screen.getByRole('form', { name: 'Staff' }));
const describedAs = (label: string, text: string) => waitFor(() => expect(screen.getByLabelText(label)).toHaveAccessibleDescription(text));

beforeEach(() => {
  vi.resetAllMocks();
  rules.mockResolvedValue(schema);
});

describe('useForm', () => {
  it('sends nothing until every field passes, and shows each problem beside its field', async () => {
    render(<Form />);
    type('Phone', '123');
    submit();
    await describedAs('Full name', 'Type the full name');
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Full name')).toBeInvalid();
    expect(screen.getByLabelText('Phone')).toHaveAccessibleDescription('Type a mobile number like 1712 345 678');
    expect(screen.getByLabelText('Full name')).toHaveFocus();
  });

  it('takes a problem away while the field is typed in', async () => {
    render(<Form />);
    submit();
    await describedAs('Full name', 'Type the full name');
    type('Full name', 'N');
    expect(screen.getByLabelText('Full name')).toHaveAccessibleDescription('As on the ID card');
    expect(screen.getByLabelText('Full name')).toBeValid();
    expect(screen.getByLabelText('Phone')).toBeInvalid();
  });

  it('sends the checked values once, with the button off until the answer is there', async () => {
    let answer = () => {};
    send.mockReturnValue(new Promise<void>((resolve) => (answer = resolve)));
    render(<Form />);
    type('Full name', ' Rana Das ');
    type('Phone', '01712-345678');
    submit();
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledExactlyOnceWith({ fullName: 'Rana Das', phone: '+8801712345678' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    answer();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
  });

  it('puts what the API refuses beside the field, and the rest above the form', async () => {
    send.mockRejectedValueOnce(new ApiError(409, 'CONFLICT', 'Phone number is already registered'));
    render(<Form />);
    type('Full name', 'Rana Das');
    type('Phone', '01712345678');
    submit();
    await waitFor(() => expect(screen.getByLabelText('Phone')).toHaveAccessibleDescription('Phone number is already registered'));
    expect(screen.getByLabelText('Phone')).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeNull();

    send.mockRejectedValueOnce(new ApiError(503, 'HTTP_503', 'The database is busy'));
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('The database is busy');
    expect(screen.getByLabelText('Phone')).toBeValid();
  });

  it('follows data that was read again, but never over what was typed', () => {
    const { rerender } = render(<UserForm user={{ fullName: 'Rana Das', phone: '1712 345 678' }} />);
    rerender(<UserForm user={{ fullName: 'Rana Das', phone: '1812 345 678' }} />);
    expect(screen.getByLabelText('Phone')).toHaveValue('1812 345 678');
    // Somebody else has changed the phone. That is not a change of this form, so there is nothing to save.
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    type('Full name', 'Rana Kumar Das');
    rerender(<UserForm user={{ fullName: 'R. Das', phone: '1912 345 678' }} />);
    expect(screen.getByLabelText('Full name')).toHaveValue('Rana Kumar Das');
    expect(screen.getByLabelText('Phone')).toHaveValue('1912 345 678');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('takes a schema of the full Zod as well', async () => {
    render(<NoteForm />);
    submit();
    await describedAs('Note', 'Write a note first');
  });

  it('loads the rules when someone goes into a field, not with the page', () => {
    render(<Form />);
    expect(rules).not.toHaveBeenCalled();
    fireEvent.focus(screen.getByLabelText('Phone'));
    expect(rules).toHaveBeenCalledTimes(1);
  });

  it('says so when the rules cannot be loaded, and tries again with the next press', async () => {
    rules.mockRejectedValue(new Error('Failed to load chunk'));
    render(<Form />);
    type('Full name', 'Rana Das');
    type('Phone', '01712345678');
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('The form could not be checked. Look at your connection and try again.');
    expect(send).not.toHaveBeenCalled();

    rules.mockResolvedValue(schema);
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  });
});
