'use client';

import Link from 'next/link';
import { useAction } from '@/hooks/useAction';
import { ApiError } from '@/lib/api';
import { api, endSession } from '@/lib/client';
import { useDriver } from './DriverProvider';
import { EmergencyContactRow } from './EmergencyContactRow';
import { ConfirmButton, ErrorText } from './ui';

const PAGES = [
  {
    href: '/papers/',
    label: 'Documents',
    about: 'Licence, ID, vehicle papers',
  },
  {
    href: '/vehicles/',
    label: 'Your vehicles',
    about: 'Add, change or remove',
  },
  { href: '/trips/', label: 'Past rides', about: 'Fares and ratings' },
  { href: '/strikes/', label: 'Trust', about: 'Strikes and appeals' },
];

export function AccountPage() {
  const { session, profile } = useDriver();
  return (
    <>
      <h1>Account</h1>
      <section className="card">
        <h2>{session.name}</h2>
        {profile && <p className="muted">Licence {profile.licenceNo}</p>}
        <ul className="links">
          {PAGES.map(({ href, label, about }) => (
            <li key={href}>
              <Link href={href}>
                <strong>{label}</strong>
                <span className="muted">{about}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <EmergencyContactRow />
      <LogOut />
    </>
  );
}

/* ----------------------------------------------------------------- log out */

function LogOut() {
  const { online, ride, setStatus } = useDriver();
  const { busy, error, run } = useAction();

  function logOut() {
    void run(async () => {
      if (online) {
        // Logging out alone leaves the driver online, and rides would still be offered to them.
        await setStatus('OFFLINE');
      }
      try {
        await api.logout();
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 401)) {
          throw err;
        }
      }
      endSession('You are logged out.');
    });
  }

  return (
    <>
      <ErrorText>{error}</ErrorText>
      <ConfirmButton
        question={
          ride
            ? 'You are on a ride. Log out anyway? You cannot see or finish it until you log in again.'
            : online
              ? 'Go offline and log out?'
              : 'Log out of this phone?'
        }
        yes="Yes, log out"
        no="No, stay"
        disabled={busy}
        onConfirm={logOut}
      >
        Log out
      </ConfirmButton>
    </>
  );
}
