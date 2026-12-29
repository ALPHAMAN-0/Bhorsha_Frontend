import {
  ArrowLeft,
  Banknote,
  Car,
  CarTaxiFront,
  ChartColumn,
  FileText,
  Flag,
  Gauge,
  GitBranch,
  Headset,
  History,
  IdCard,
  type LucideIcon,
  MapIcon,
  OctagonMinus,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserRound,
  Users,
  Wallet,
  Waves,
} from 'lucide-react';

/** The four parts of the app: the rider app, the driver app, the ops console and the account pages. */
export type Area = 'rider' | 'driver' | 'ops' | 'account';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown to Admins only; Support Officers get 403 from these endpoints. */
  adminOnly?: boolean;
}

export const NAV: Record<Area, NavItem[]> = {
  rider: [
    { href: '/rider', label: 'Book', icon: CarTaxiFront },
    { href: '/rider/share', label: 'Share', icon: Users },
    { href: '/rider/rides', label: 'My rides', icon: History },
    { href: '/rider/payments', label: 'Payments', icon: Banknote },
    { href: '/rider/dashboard', label: 'Dashboard', icon: ChartColumn },
    { href: '/rider/safety', label: 'Safety', icon: ShieldCheck },
  ],
  // Going online, offers, trips and vehicles are in the driver app (Bhorsha_Backend/driver-app).
  driver: [
    { href: '/driver', label: 'Driver app', icon: Car },
    { href: '/driver/earnings', label: 'Earnings', icon: Banknote },
  ],
  // Names, icons and order of the design. Its menu has one page for strikes and appeals, and no
  // Dispatch, Payments or zones. Those links stay, each beside the page it is closest to.
  ops: [
    { href: '/ops', label: 'Dashboard', icon: Gauge },
    { href: '/ops/live', label: 'Live map', icon: MapIcon },
    { href: '/ops/sos', label: 'SOS alerts', icon: Siren },
    { href: '/ops/rides', label: 'Rides', icon: Car },
    { href: '/ops/dispatch', label: 'Dispatch', icon: GitBranch },
    { href: '/ops/cases', label: 'Cases', icon: Headset },
    { href: '/ops/strikes', label: 'Strikes', icon: ShieldAlert },
    { href: '/ops/appeals', label: 'Appeals', icon: Scale },
    { href: '/ops/payments', label: 'Payments', icon: Wallet },
    { href: '/ops/floods', label: 'Flood reports', icon: Waves },
    { href: '/ops/zones', label: 'Zones', icon: OctagonMinus },
    { href: '/ops/audit-logs', label: 'Audit log', icon: FileText },
    { href: '/ops/drivers', label: 'Drivers', icon: IdCard, adminOnly: true },
    { href: '/ops/users', label: 'Users', icon: Users, adminOnly: true },
    { href: '/ops/fare-rules', label: 'Fare rules', icon: Banknote, adminOnly: true },
  ],
  account: [
    { href: '/', label: 'Back', icon: ArrowLeft },
    { href: '/account', label: 'Profile', icon: UserRound },
    { href: '/account/cases', label: 'Reports', icon: Flag },
    { href: '/account/strikes', label: 'Strikes', icon: Scale },
  ],
};

/** The item for a path: the longest href that is the path or a parent of it. */
export function activeHref(items: NavItem[], pathname: string): string | undefined {
  return items
    .filter((item) => item.href !== '/' && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
