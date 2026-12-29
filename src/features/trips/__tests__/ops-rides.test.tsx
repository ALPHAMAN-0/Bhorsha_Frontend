import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/features/identity/types';
import { ApiError } from '@/lib/api/errors';
import { makeFinished, makeRequest, makeRide, makeSeat } from './make-ride';

const { push, user, trips } = vi.hoisted(() => ({
  push: vi.fn(),
  user: { role: 'SUPPORT' as Role },
  trips: { listAllRides: vi.fn(), getRide: vi.fn() },
}));

vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (tell: () => void) => {
    window.addEventListener('address', tell);
    return () => window.removeEventListener('address', tell);
  };
  return {
    useRouter: () => ({ push }),
    usePathname: () => '/ops/rides',
    useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search)),
  };
});
vi.mock('@/features/identity/hooks', () => ({ useSession: () => ({ data: { id: 2, fullName: 'Officer', role: user.role }, isPending: false }) }));
vi.mock('../api', () => trips);
vi.mock('../use-ride-live', () => ({ useDriverLocation: () => ({ data: null }) }));
vi.mock('../components/dhaka-map', () => ({ DhakaMap: ({ pickup }: { pickup?: { lat: number } | null }) => <div aria-label="Map">{pickup?.lat}</div> }));

import { OpsRide } from '../components/ops-ride';
import { OpsRidesView } from '../components/ops-rides-view';

function show(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  user.role = 'SUPPORT';
  window.history.replaceState(null, '', '/ops/rides');
});

describe('O05 the ride list', () => {
  const page = (items: object[], total = items.length) => ({ items, meta: { page: 1, limit: 20, total } });

  it('shows who rode where, with whom and for how much', async () => {
    trips.listAllRides.mockResolvedValue(page([makeRide({ is_shared: true, passengers: [makeSeat(), makeSeat({ id: 13, rider_id: 4, fare_bdt: 100 })] }), makeRequest({ id: 49 })]));
    show(<OpsRidesView />);
    expect(await screen.findByText('#48')).toBeInTheDocument();
    expect(screen.getAllByText('Dhanmondi 27 to Gulshan 1 Circle')).toHaveLength(2);
    expect(screen.getByText('and 1 more')).toBeInTheDocument();
    expect(screen.getByText('Tk 227.5')).toBeInTheDocument();
    expect(screen.getByText('None yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open ride 48' })).toHaveAttribute('href', '/ops/rides/48');
  });

  it('asks the API for one status and one page at a time, and keeps both in the address', async () => {
    trips.listAllRides.mockResolvedValue(page([makeRide()], 45));
    show(<OpsRidesView />);
    await screen.findByText('#48');
    expect(trips.listAllRides).toHaveBeenLastCalledWith({ page: 1, limit: 20, status: undefined });
    const change = (act_: () => void) => act(() => { act_(); window.dispatchEvent(new Event('address')); });

    change(() => fireEvent.click(screen.getByRole('button', { name: /Next/ })));
    await waitFor(() => expect(trips.listAllRides).toHaveBeenLastCalledWith({ page: 2, limit: 20, status: undefined }));
    expect(window.location.search).toBe('?page=2');

    // Another status starts from its first page.
    change(() => fireEvent.change(screen.getByRole('combobox', { name: 'Status' }), { target: { value: 'CANCELLED' } }));
    await waitFor(() => expect(trips.listAllRides).toHaveBeenLastCalledWith({ page: 1, limit: 20, status: 'CANCELLED' }));
    expect(window.location.search).toBe('?status=CANCELLED');
  });

  it('opens a ride by its number', async () => {
    trips.listAllRides.mockResolvedValue(page([]));
    show(<OpsRidesView />);
    const number = await screen.findByRole('textbox', { name: 'Open ride number' });
    fireEvent.change(number, { target: { value: 'abc' } });
    fireEvent.keyDown(number, { key: 'Enter' });
    expect(push).not.toHaveBeenCalled();
    fireEvent.change(number, { target: { value: '8' } });
    fireEvent.keyDown(number, { key: 'Enter' });
    expect(push).toHaveBeenCalledWith('/ops/rides/8');
  });

  it('shows the refusal of the API', async () => {
    trips.listAllRides.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'Your role may not do this', null));
    show(<OpsRidesView />);
    expect(await screen.findByText('Your role may not do this')).toBeInTheDocument();
  });
});

describe('O06 one ride', () => {
  const row = (label: string) => screen.getByText(label).nextElementSibling;

  it('shows the steps with their times, the people, and what was paid', async () => {
    trips.getRide.mockResolvedValue(makeFinished({ seat: { payment: { cash_bdt: 127.5, bkash_bdt: 0, credit_used_bdt: 0, fees_bdt: 0 } } }));
    show(<OpsRide id={48} />);
    expect(await screen.findByRole('heading', { level: 1, name: /Ride #48/ })).toBeInTheDocument();
    expect(row('The PIN was right, the trip started')).toHaveTextContent('2 Dec 2026');
    expect(row('Finished')).toHaveTextContent('2 Dec 2026');
    expect(screen.getByText('Karim')).toBeInTheDocument();
    expect(screen.getByText('Nusrat')).toBeInTheDocument();
    expect(row('Cash to the driver')).toHaveTextContent('Tk 127.5');
    expect(screen.getByText('Not above the legal limit')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Who was asked to drive' })).toHaveAttribute('href', '/ops/dispatch?rideId=48');
    // Support may not open accounts.
    expect(screen.queryByRole('link', { name: /user #/ })).not.toBeInTheDocument();
  });

  it('leads an Admin to the accounts', async () => {
    user.role = 'ADMIN';
    trips.getRide.mockResolvedValue(makeRide());
    show(<OpsRide id={48} />);
    expect(await screen.findByRole('link', { name: 'user #3' })).toHaveAttribute('href', '/ops/users/3');
    expect(screen.getByRole('link', { name: 'user #5' })).toHaveAttribute('href', '/ops/users/5');
  });

  it('says why a ride was cancelled, and leaves out what never happened', async () => {
    trips.getRide.mockResolvedValue(makeRide({ status: 'CANCELLED', cancel_reason: 'RIDER_CANCELLED', cancelled_at: '2026-12-02T09:45:00.000Z', seat: { status: 'CANCELLED' } }));
    show(<OpsRide id={48} />);
    expect(await screen.findByText('The rider cancelled.')).toBeInTheDocument();
    expect(screen.getByText('A driver took it')).toBeInTheDocument();
    expect(screen.queryByText('Finished')).not.toBeInTheDocument();
  });

  it('shows the way of another rider on the map', async () => {
    const other = makeSeat({ id: 13, rider_id: 4, rider_first_name: 'Tanvir', pickup: { lat: 23.9, lng: 90.4 } });
    trips.getRide.mockResolvedValue(makeRide({ is_shared: true, passengers: [makeSeat(), other] }));
    show(<OpsRide id={48} />);
    expect(await screen.findByLabelText('Map')).toHaveTextContent('23.7551');
    fireEvent.click(screen.getByRole('button', { name: 'Show on the map' }));
    expect(screen.getByLabelText('Map')).toHaveTextContent('23.9');
  });

  it('says when there is no such ride', async () => {
    trips.getRide.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Ride not found', null));
    show(<OpsRide id={404} />);
    expect(await screen.findByText('Ride #404 was not found')).toBeInTheDocument();
    expect(screen.queryByText('Steps')).not.toBeInTheDocument();
  });
});
