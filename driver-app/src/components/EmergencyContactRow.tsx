'use client';

import dynamic from 'next/dynamic';
import { useId, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { FormNotLoaded } from './FormNotLoaded';
import { Icon } from './Icon';
import { ConfirmButton, ErrorText } from './ui';

/** Fetched when it is first opened: Zod comes with it. */
const ContactForm = dynamic(() =>
  import('./ContactForm').then(
    (form) => form.ContactForm,
    () => FormNotLoaded,
  ),
);

/** Who gets a text when the driver sends an SOS (S6). The row opens to add, change or remove them. */
export function EmergencyContactRow() {
  const { data, error, reload } = useLoad(async () => ({
    contact: await api.emergencyContact(),
  }));
  const [open, setOpen] = useState(false);
  /** Stays after the first opening, so closing the row does not lose what was typed. */
  const [wasOpened, setWasOpened] = useState(false);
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
        onClick={() => {
          setOpen(!open);
          setWasOpened(true);
        }}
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
        {wasOpened && data && (contact === null || editing) && (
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
