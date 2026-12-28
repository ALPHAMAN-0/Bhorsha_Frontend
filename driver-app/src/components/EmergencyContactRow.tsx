'use client';

import { useId, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useForm } from '@/hooks/useForm';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { contactForm, MAX } from '@/lib/schemas';
import type { EmergencyContact } from '@/lib/types';
import { Icon } from './Icon';
import { TextField } from './TextField';
import { ConfirmButton, ErrorText } from './ui';

/** Who gets a text when the driver sends an SOS (S6). The row opens to add, change or remove them. */
export function EmergencyContactRow() {
  const { data, error, reload } = useLoad(async () => ({
    contact: await api.emergencyContact(),
  }));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const panelId = useId();
  const { busy, error: removeError, run } = useAction();
  const contact = data?.contact ?? null;

  function remove() {
    void run(async () => {
      await api.removeEmergencyContact();
      await reload();
    });
  }

  return (
    <div>
      <button
        type="button"
        className="doc"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <span className="tile">
          <Icon name="people" />
        </span>
        <span className="doc-text">
          Emergency contact
          <span>
            {contact?.name ??
              (data ? 'Nobody yet. Add someone' : 'Gets a text on an SOS')}
          </span>
        </span>
        <Icon name="down" />
      </button>
      <div id={panelId} className="doc-panel" hidden={!open}>
        <p className="muted">
          Gets a text with a live link when you send an SOS.
        </p>
        <ErrorText>{error ?? removeError}</ErrorText>
        {data && (contact === null || editing) && (
          <ContactForm
            contact={contact}
            onCancel={contact && (() => setEditing(false))}
            onSaved={async () => {
              await reload();
              setEditing(false);
            }}
          />
        )}
        {contact && !editing && (
          <>
            <p>
              <strong>{contact.name}</strong>
              {contact.relation && ` (${contact.relation})`}
              <br />
              {contact.phone}
            </p>
            <div className="buttons">
              <ConfirmButton
                question={`Remove ${contact.name}? Nobody gets a text when you send an SOS.`}
                yes="Yes, remove"
                no="No, keep"
                disabled={busy}
                onConfirm={remove}
              >
                Remove
              </ConfirmButton>
              <button
                type="button"
                className="secondary"
                onClick={() => setEditing(true)}
              >
                Change
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ContactForm({
  contact,
  onCancel,
  onSaved,
}: {
  contact: EmergencyContact | null;
  onCancel: (() => void) | null;
  onSaved: () => Promise<void>;
}) {
  const { field, submit, busy, error } = useForm(contactForm, {
    name: contact?.name ?? '',
    phone: contact?.phone ?? '',
    relation: contact?.relation ?? '',
  });

  return (
    <form
      className="stack"
      noValidate
      onSubmit={submit(async (typed) => {
        await api.saveEmergencyContact(typed);
        await onSaved();
      })}
    >
      <TextField
        label="Name"
        field={field('name')}
        maxLength={MAX.contactName}
        required
      />
      <TextField
        label="Phone"
        field={field('phone')}
        type="tel"
        placeholder="01XXXXXXXXX"
        required
      />
      <TextField
        label="Who are they to you? (optional)"
        field={field('relation')}
        maxLength={MAX.relation}
        placeholder="Brother"
      />
      <ErrorText>{error}</ErrorText>
      <div className="buttons">
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Go back
          </button>
        )}
        <button type="submit" disabled={busy}>
          Save contact
        </button>
      </div>
    </form>
  );
}
