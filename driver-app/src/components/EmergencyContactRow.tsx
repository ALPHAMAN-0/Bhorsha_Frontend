'use client';

import { type FormEvent, useId, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { toBdPhone } from '@/lib/phone';
import type { EmergencyContact } from '@/lib/types';
import { Icon } from './Icon';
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
  const [name, setName] = useState(contact?.name ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const [relation, setRelation] = useState(contact?.relation ?? '');
  const { busy, error, run } = useAction();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await api.saveEmergencyContact({
        name: name.trim(),
        phone: toBdPhone(phone),
        relation: relation.trim() || undefined,
      });
      await onSaved();
    });
  }

  return (
    <form className="stack" onSubmit={save}>
      <label>
        Name
        <input
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Phone
        <input
          type="tel"
          required
          placeholder="01XXXXXXXXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <label>
        Who are they to you? (optional)
        <input
          maxLength={40}
          placeholder="Brother"
          value={relation}
          onChange={(e) => setRelation(e.target.value)}
        />
      </label>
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
