import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/lib/auth/roles';

const { session, address } = vi.hoisted(() => ({
  session: { role: undefined as Role | undefined },
  address: { pathname: '/ops' },
}));

vi.mock('@/features/identity/use-role', () => ({ useRole: () => session.role }));
vi.mock('next/navigation', () => ({ usePathname: () => address.pathname }));

import { AreaNav } from './area-nav';

const names = (list: HTMLElement) => within(list).getAllByRole('link').map((link) => link.textContent);

beforeEach(() => {
  session.role = 'SUPPORT';
  address.pathname = '/ops';
});

describe('the ops menu', () => {
  it('shows a Support Officer no Admin group', () => {
    render(<AreaNav area="ops" layout="column" />);
    expect(screen.queryByRole('list', { name: 'Admin only' })).toBeNull();
    expect(screen.queryByText('Admin only')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Users' })).toBeNull();
    expect(screen.getByRole('link', { name: 'SOS alerts' }).getAttribute('href')).toBe('/ops/sos');
  });

  it('shows an Admin the pages that only an Admin can open, in a group of their own', () => {
    session.role = 'ADMIN';
    render(<AreaNav area="ops" layout="column" />);
    expect(names(screen.getByRole('list', { name: 'Admin only' }))).toEqual(['Drivers', 'Users', 'Fare rules']);
    expect(screen.getAllByRole('link', { name: 'Users' })).toHaveLength(1);
  });

  it('keeps the Admin group hidden until the role is known', () => {
    session.role = undefined;
    render(<AreaNav area="ops" layout="column" />);
    expect(screen.queryByRole('list', { name: 'Admin only' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toBeNull();
  });

  it('has the same links in the row of a phone', () => {
    session.role = 'ADMIN';
    const { unmount } = render(<AreaNav area="ops" layout="column" />);
    const column = names(screen.getByRole('navigation'));
    unmount();
    render(<AreaNav area="ops" layout="row" />);
    expect(names(screen.getByRole('navigation'))).toEqual(column);
  });

  it('marks the current page only, also on a page below it', () => {
    address.pathname = '/ops/cases/7';
    render(<AreaNav area="ops" layout="column" />);
    const current = screen.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'));
    expect(current.map((link) => link.textContent)).toEqual(['Cases']);
  });
});
