import { KeyRound, Scale, ShieldCheck, Siren, Users } from 'lucide-react';
import { getImageProps } from 'next/image';
import Link from 'next/link';
import welcomeMap from '@/assets/welcome-map.png';
import { Logo } from '@/components/layout/logo';
import { WakeApi } from '@/components/layout/server-starting';
import { ButtonLink } from '@/components/ui/button';

const PROMISES = [
  {
    icon: ShieldCheck,
    title: 'Never above the legal fare',
    text: 'Every fare is capped at the BRTA ceiling and locked when you book. No haggling at the door.',
  },
  {
    icon: Users,
    title: 'Share the ride, split the cost',
    text: 'Join a car going your way, or let others join yours, and pay less for the same trip.',
  },
  {
    icon: KeyRound,
    title: 'A PIN for every pickup',
    text: 'Your driver starts the trip only with your 4-digit PIN, so you always get into the right car.',
  },
  {
    icon: Siren,
    title: 'SOS in one tap',
    text: 'An alert with your location goes straight to the safety team, on a ride or off it.',
  },
  {
    icon: Scale,
    title: 'Fair to drivers too',
    text: 'Complaints are reviewed by a person, strikes expire after 90 days, and every strike can be appealed.',
  },
];

/**
 * The largest thing on the screen, so it is loaded first, in a size that fits. This is what next/image
 * writes into the page, without its 8 kB of code: nothing here changes in the browser.
 */
const { props: map } = getImageProps({
  src: welcomeMap,
  alt: 'A map of Dhaka with a ride on its way from Banani Lake to Gulshan 2',
  fill: true,
  sizes: '(min-width: 1024px) 55vw, 100vw',
  loading: 'eager',
  fetchPriority: 'high',
  className: 'object-cover',
});

const FOOT_LINK = 'rounded-md font-semibold text-brand hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * The welcome page (R01). On a phone the first screen is the one of the design: the map with a sheet
 * over it. Logged-in users never see it: proxy.ts sends them to their own area.
 */
export default function WelcomePage() {
  return (
    <div className="bg-white">
      <WakeApi quiet />
      <main>
        <section className="flex min-h-svh flex-col lg:grid lg:min-h-[min(100svh,56rem)] lg:grid-cols-[5fr_6fr]">
          <div className="relative min-h-56 flex-1 lg:order-last">
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- the props are those of next/image */}
            <img {...map} />
          </div>

          <div className="relative -mt-6 flex flex-col rounded-t-3xl bg-white px-6 pt-8 pb-10 shadow-sheet lg:mt-0 lg:justify-center lg:rounded-none lg:px-16 lg:shadow-none">
            <span className="absolute top-2.5 left-1/2 h-1.25 w-10 -translate-x-1/2 rounded-full bg-edge lg:hidden" aria-hidden />
            <Logo className="lg:absolute lg:top-10" />
            <h1 className="mt-5 text-2xl font-bold text-ink lg:mt-0 lg:text-5xl lg:leading-14 lg:font-extrabold">Rides you can trust</h1>
            <p className="mt-2 max-w-104 text-base text-muted lg:mt-4 lg:text-xl lg:leading-8">
              Checked drivers, fair fares and help at one tap, all over Dhaka.
            </p>
            <div className="mt-6 grid gap-2 sm:max-w-104 lg:mt-8">
              <ButtonLink href="/register" size="lg">
                Create account
              </ButtonLink>
              <ButtonLink href="/login" size="lg" variant="ghost">
                I already have an account
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-page" aria-labelledby="promises">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <h2 id="promises" className="text-2xl font-bold text-ink">
              What you can count on
            </h2>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {PROMISES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="space-y-2">
                  <Icon className="size-6 text-brand" aria-hidden />
                  <h3 className="text-card font-semibold text-ink">{title}</h3>
                  <p className="text-body text-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-8 text-sm text-muted">
          <p className="mr-auto">
            {/* In the phone's own Bangla font: ours would be 40 kB for this one word. */}
            Bhorsha Ride. Bhorsha (<span lang="bn" className="[font-family:sans-serif]">ভরসা</span>) means trust.
          </p>
          <Link href="/register/driver" className={FOOT_LINK}>
            Drive with Bhorsha Ride
          </Link>
          <Link href="/login/staff" className={FOOT_LINK}>
            Staff sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
