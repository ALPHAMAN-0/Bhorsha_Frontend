import {
  ArrowLeft,
  Banknote,
  BadgeCheck,
  Car,
  CarFront,
  CarTaxiFront,
  FileText,
  Flag,
  Gavel,
  GitBranch,
  History,
  LayoutDashboard,
  type LucideIcon,
  MapPinned,
  Scale,
  Siren,
  Headset,
  Tag,
  TrafficCone,
  UserRound,
  Users,
} from 'lucide-react';

/** The four parts of the app: the rider app, the driver app, the ops console and the account pages. */
export type Area = 'rider' | 'driver' | 'ops' | 'account';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown to Admins only; Support Officers get 403 from these endpoints. */
  adminOnly?: boolean;
  /** Shown to support officers only. */
  supportOnly?: boolean;
}

export const NAV: Record<Area, NavItem[]> = {
  rider: [
    { href: '/rider', label: 'Book', icon: CarTaxiFront },
    { href: '/rider/share', label: 'Share', icon: Users },
    { href: '/rider/rides', label: 'My rides', icon: History },
    { href: '/rider/payments', label: 'Payments', icon: Banknote },
  ],
  // Going online, offers, trips and vehicles are in the driver app (Bhorsha_Backend/driver-app).
  driver: [
    { href: '/driver', label: 'Driver app', icon: Car },
    { href: '/driver/earnings', label: 'Earnings', icon: Banknote },
  ],
  ops: [
    { href: '/ops', label: 'Overview', icon: LayoutDashboard },
    { href: '/ops/sos', label: 'SOS', icon: Siren },
    { href: '/ops/live', label: 'Live map', icon: MapPinned },
    { href: '/ops/cases', label: 'Cases', icon: FileText },
    { href: '/ops/support', label: 'My support', icon: Headset, supportOnly: true },
    { href: '/ops/dispatch', label: 'Dispatch', icon: GitBranch },
    { href: '/ops/strikes', label: 'Strikes', icon: Gavel },
    { href: '/ops/appeals', label: 'Appeals', icon: Scale },
    { href: '/ops/rides', label: 'Rides', icon: CarFront },
    { href: '/ops/payments', label: 'Payments', icon: Banknote },
    { href: '/ops/zones', label: 'Zones & floods', icon: TrafficCone },
    { href: '/ops/audit-logs', label: 'Audit log', icon: History },
    { href: '/ops/users', label: 'Users', icon: Users, adminOnly: true },
    { href: '/ops/drivers', label: 'Drivers', icon: BadgeCheck, adminOnly: true },
    { href: '/ops/fare-rules', label: 'Fare rules', icon: Tag, adminOnly: true },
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
