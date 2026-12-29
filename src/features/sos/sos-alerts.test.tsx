import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpsSocketProvider } from '@/features/realtime/ops-socket';
import { ApiError } from '@/lib/api/errors';
import { SosAlerts, SosFrame, SosOnMap } from './components/sos-alerts';
import type { Sos } from './types';

const { socket, session, page } = vi.hoisted(() => ({
  socket: { status: 'live', onConnect: () => {}, onEvent: (() => {}) as (event: string, payload: unknown) => void },
  session: { user: { id: 2, role: 'SUPPORT' } },
  page: vi.fn(),
}));

vi.mock('@/features/realtime/use-live-socket', () => ({
  useLiveSocket: (_namespace: string, options: Pick<typeof socket, 'onConnect' | 'onEvent'>) => {
    Object.assign(socket, options);
    return { status: socket.status, error: null };
  },
}));
vi.mock('@/features/identity/hooks', () => ({ useSession: () => ({ data: session.user }) }));
vi.mock('@/lib/api/client', () => ({ api: { page } }));

const sos = (id: number, minutesAgo = 1): Sos => ({
  id,
  sent_at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  person: { id: 3, full_name: `Person ${id}`, role: 'RIDER', phone: '+8801711000003' },
  ride: { id: 105, status: 'IN_PROGRESS', vehicle_type: 'CAR', vehicle_reg_no: 'GA 11-2345', driver_id: 5, driver_name: 'Karim Uddin' },
  position: { lat: 23.78, lng: 90.4, at: new Date().toISOString(), source: 'SOS' },
  email_status: 'SENT',
  sms_status: 'NO_CONTACT',
  sms_to: null,
});
const answer = (...items: Sos[]) => page.mockResolvedValue({ items, meta: { page: 1, limit: 20, total: items.length } });
const inConsole = (children: ReactNode, client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) => (
  <QueryClientProvider client={client}>
    <OpsSocketProvider>{children}</OpsSocketProvider>
  </QueryClientProvider>
);
const open = () => render(inConsole(<SosAlerts />));

describe('SosAlerts', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    session.user = { id: 2, role: 'SUPPORT' };
    page.mockReset();
  });
  afterEach(cleanup);

  it('says who needs help and gives the ways to reach them', async () => {
    answer(sos(7));
    open();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('SOS from Person 7 (rider)');
    expect(alert.textContent).toContain('Sent 1 minute ago. Car GA 11-2345, driver Karim Uddin.');
    expect(screen.getByRole('link', { name: 'Call +8801711000003' }).getAttribute('href')).toBe('tel:+8801711000003');
    expect(screen.getByRole('link', { name: 'Ride #105' }).getAttribute('href')).toBe('/ops/dispatch?rideId=105');
    expect(screen.getByRole('link', { name: 'Open the map' }).getAttribute('href')).toContain('23.78,90.4');
  });

  it('shows a new one as soon as the socket says so, and ignores other events', async () => {
    answer();
    open();
    await waitFor(() => expect(page).toHaveBeenCalledTimes(1));
    act(() => socket.onEvent('ride:updated', {}));
    expect(page).toHaveBeenCalledTimes(1);
    answer(sos(8));
    act(() => socket.onEvent('sos:alert', { id: 8 }));
    expect((await screen.findByRole('alert')).textContent).toContain('Person 8');
  });

  it('reads the list on every connection: events before it are lost', async () => {
    answer();
    open();
    await waitFor(() => expect(page).toHaveBeenCalledTimes(1));
    answer(sos(9));
    act(() => socket.onConnect());
    await screen.findByRole('alert');
  });

  it('hides what this officer has seen, also after a reload, and leaves the rest', async () => {
    answer(sos(11), sos(10));
    const first = open();
    await screen.findByText(/Person 11/);
    fireEvent.click(screen.getAllByRole('button', { name: 'Seen' })[0]);
    expect(screen.getAllByRole('alert').map((one) => one.textContent)).toEqual([expect.stringContaining('Person 10')]);
    first.unmount();
    const second = open();
    await screen.findByText(/Person 10/);
    expect(screen.queryByText(/Person 11/)).toBeNull();
    second.unmount();
    // The next officer in the same tab has not seen it.
    session.user = { id: 1, role: 'ADMIN' };
    open();
    await screen.findByText(/Person 11/);
  });

  it('is a bar on every page, except while a map has the alerts as cards', async () => {
    answer(sos(14));
    const client = new QueryClient();
    const show = (withMap: boolean) => inConsole(<SosFrame bar={<SosAlerts />}>{withMap && <SosOnMap />}</SosFrame>, client);
    const { rerender } = render(show(false));
    expect((await screen.findByRole('alert')).textContent).toContain('SOS from Person 14');
    rerender(show(true));
    // The card has the ride as its title. It is the only one.
    expect((await screen.findByRole('alert')).textContent).toMatch(/^SOS1 minute agoRide 105/);
    rerender(show(false));
    expect((await screen.findByRole('alert')).textContent).toContain('SOS from Person 14');
    // What was seen on the map does not come back in the bar.
    rerender(show(true));
    fireEvent.click(await screen.findByRole('button', { name: 'Seen' }));
    rerender(show(false));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows nothing for old ones, and nothing to a rider', async () => {
    answer(sos(12, 31));
    const { container, unmount } = open();
    await waitFor(() => expect(page).toHaveBeenCalled());
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(container.textContent).toBe('');
    unmount();
    page.mockClear();
    session.user = { id: 3, role: 'RIDER' };
    open();
    expect(page).not.toHaveBeenCalled();
  });

  it('says when the list cannot be read: no alert must not look like no emergency', async () => {
    page.mockRejectedValue(new ApiError(503, 'HTTP_503', 'The API is not available'));
    open();
    await screen.findByText(/New SOS alerts may be missing here/);
  });
});
