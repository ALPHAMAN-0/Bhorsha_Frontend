import {
  ArrowLeft,
  Car,
  CarFront,
  FileText,
  Flag,
  History,
  House,
  LayoutDashboard,
  Map,
  Scale,
  ShieldCheck,
  Siren,
  type LucideIcon,
  Route,
  UserRound,
} from 'lucide-react';

/** The four parts of the app: the rider app, the driver app, the ops console and the account pages. */
export type Area = 'rider' | 'driver' | 'ops' | 'account';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown to Admins only; Support Officers get 403 from these endpoints. */
  adminOnly?: boolean;
  /** Design nav name only; opens no page here. */
  inert?: boolean;
}

export const NAV: Record<Area, NavItem[]> = {
  // The rider header carries only these four. The bonus dashboard keeps its
  // route (/rider/dashboard) but has no nav entry of its own.
  rider: [
    { href: '/rider', label: 'Home', icon: House },
    { href: '/rider/rides', label: 'Trips', icon: History },
    { href: '/rider/safety', label: 'Safety', icon: ShieldCheck },
    { href: '/rider/account', label: 'Account', icon: UserRound, inert: true },
  ],
  driver: [
    { href: '/driver', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/driver/rides', label: 'My rides', icon: History },
    { href: '/driver/offers', label: 'Route offers', icon: Route },
    { href: '/driver/vehicles', label: 'Vehicles', icon: Car },
  ],
  // The ops console sidebar, in board order.
  ops: [
    { href: '/ops', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/ops/live-map', label: 'Live map', icon: Map },
    { href: '/ops/sos-alerts', label: 'SOS alerts', icon: Siren },
    { href: '/ops/rides', label: 'Rides', icon: CarFront },
    { href: '/ops/cases', label: 'Cases', icon: FileText },
    { href: '/ops/strikes', label: 'Strikes and appeals', icon: Scale },
    { href: '/ops/audit-logs', label: 'Audit log', icon: History },
  ],
  account: [
    { href: '/', label: 'Back to the app', icon: ArrowLeft },
    { href: '/account', label: 'Profile', icon: UserRound },
    { href: '/account/cases', label: 'Report a problem', icon: Flag },
    { href: '/account/strikes', label: 'Strikes & appeals', icon: Scale },
  ],
};

/** The item for a path: the longest href that is the path or a parent of it. */
export function activeHref(items: NavItem[], pathname: string): string | undefined {
  return items
    .filter((item) => !item.inert && item.href !== '/' && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
