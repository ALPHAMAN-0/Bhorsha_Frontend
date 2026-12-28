'use client';

import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { vehiclesLine, verificationBadge } from '@/lib/account';
import { ApiError } from '@/lib/api';
import { api, endSession } from '@/lib/client';
import { initials } from '@/lib/rides';
import { useDriver } from './DriverProvider';
import { EmergencyContactRow } from './EmergencyContactRow';
import { GoRow } from './GoRow';
import { Icon } from './Icon';
import { PapersRow } from './PapersRow';
import { ConfirmButton, ErrorText } from './ui';

/** Who the driver is, and the way to everything that is theirs. */
export function AccountPage() {
  const { data: vehicles } = useLoad(api.vehicles);
  return (
    <div className="account">
      <h1>Account</h1>
      <Who />
      <ul className="go-rows">
        <li>
          <PapersRow />
        </li>
        <li>
          <GoRow
            href="/vehicles/"
            icon="car"
            label="Your vehicles"
            about={vehicles ? vehiclesLine(vehicles) : 'Add, change or remove'}
          />
        </li>
        <li>
          <EmergencyContactRow />
        </li>
        <li>
          <GoRow
            href="/strikes/"
            icon="shield"
            label="Trust"
            about="Strikes and appeals"
          />
        </li>
        <li>
          <GoRow
            href="/trips/"
            icon="pin"
            label="Past rides"
            about="Fares and ratings"
          />
        </li>
      </ul>
      <LogOut />
    </div>
  );
}

function Who() {
  const { session, profile } = useDriver();
  const badge = profile && verificationBadge(profile.verification);
  return (
    <section className="account-owner">
      <span className="avatar" aria-hidden="true">
        {initials(session.name)}
      </span>
      <div className="doc-text">
        <h2>{session.name}</h2>
        {profile?.user && <span>{profile.user.phone}</span>}
        {profile && <span>Licence {profile.licenceNo}</span>}
      </div>
      {badge && <span className={badge.look}>{badge.label}</span>}
    </section>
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
        className="log-out"
        disabled={busy}
        onConfirm={logOut}
      >
        <Icon name="logOut" />
        Log out
      </ConfirmButton>
    </>
  );
}
