import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { type JoinRequestView, openInvites } from '../types';
import { makeFinished, makeQuote, makeRide } from './make-ride';

const {
  pushMock,
  getQuoteMock,
  listMyRidesMock,
  listNearbyOffersMock,
  listMyJoinRequestsMock,
  createJoinRequestMock,
  acceptJoinRequestMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  getQuoteMock: vi.fn(),
  listMyRidesMock: vi.fn(),
  listNearbyOffersMock: vi.fn(),
  listMyJoinRequestsMock: vi.fn(),
  createJoinRequestMock: vi.fn(),
  acceptJoinRequestMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/rider',
}));

vi.mock('@/features/identity/hooks', () => ({
  useSession: () => ({ data: { id: 3, fullName: 'Nusrat Jahan', role: 'RIDER' }, isPending: false }),
}));

vi.mock('@/features/flood/api', () => ({
  listNearbyFloods: async () => [],
  listActiveZones: async () => [],
}));

// No test may ask the free place search or load a map.
vi.mock('../geocoding', async (original) => ({
  ...(await original<typeof import('../geocoding')>()),
  searchPlaces: async () => [],
}));
vi.mock('../components/dhaka-map', () => ({ DhakaMap: () => <div aria-label="Map" /> }));

vi.mock('../api', () => ({
  getQuote: getQuoteMock,
  listMyRides: listMyRidesMock,
  listNearbyOffers: listNearbyOffersMock,
  listMyJoinRequests: listMyJoinRequestsMock,
  createJoinRequest: createJoinRequestMock,
  acceptJoinRequest: acceptJoinRequestMock,
  declineJoinRequest: vi.fn(),
  rateRide: vi.fn(),
}));

import { DriverInviteBanner } from '../components/driver-invite-banner';
import { RideHistoryView } from '../components/ride-history-view';
import { ShareRideHub } from '../components/share-ride-hub';

function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('Rider domain UI flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getQuoteMock.mockImplementation(({ vehicle_type, is_shared }) =>
      Promise.resolve(makeQuote({ vehicle_type, is_shared })),
    );
  });

  it('transitions R6 Driver invite into R6b Seat taken (409) when concurrency race is lost', async () => {
    acceptJoinRequestMock.mockRejectedValue(
      new ApiError(409, 'CONFLICT', 'Seat no longer available', null, 'req-409-race'),
    );

    const invite: JoinRequestView = {
      id: 91,
      ride_id: 48,
      route_offer_id: null,
      rider_id: 3,
      driver_id: 5,
      driver_first_name: 'Karim',
      driver_rating: 4.8,
      initiated_by: 'DRIVER',
      seats: 1,
      pickup: { lat: 23.7577, lng: 90.3897 },
      drop: { lat: 23.7782, lng: 90.4182 },
      distance_km: 4.1,
      quoted_fare_bdt: 75,
      ceiling_bdt: 150,
      status: 'PENDING',
      expires_at: new Date(Date.now() + 50_000).toISOString(),
      decided_at: null,
      created_at: new Date().toISOString(),
    };

    renderWithQuery(<DriverInviteBanner invite={invite} />);
    expect(screen.getByText('Karim is going your way')).toBeInTheDocument();
    expect(screen.getByText(/^4\.8 ★ · They can pick you up/)).toBeInTheDocument();
    expect(screen.getByText(/Answer in 0:(50|49)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Accept seat/i }));
    expect(await screen.findByText(/That seat was just taken/i)).toBeInTheDocument();
    expect(screen.getByText(/Nothing was booked/i)).toBeInTheDocument();
  });

  it('offers a driver invite only while the rider can still take it', () => {
    const invite = {
      id: 91,
      initiated_by: 'DRIVER',
      status: 'PENDING',
      expires_at: new Date(Date.now() + 50_000).toISOString(),
    } as JoinRequestView;
    const mine = { ...invite, id: 92, initiated_by: 'RIDER' } as JoinRequestView;
    const late = { ...invite, id: 93, expires_at: new Date(Date.now() - 1000).toISOString() } as JoinRequestView;

    expect(openInvites([invite, mine, late], [])).toEqual([invite]);
    expect(openInvites([invite], [91])).toEqual([]);
    expect(openInvites(undefined, [])).toEqual([]);
  });

  it('lists nearby offers in ShareRideHub and submits valid route_offer_id join payload', async () => {
    listNearbyOffersMock.mockResolvedValue([
      {
        kind: 'ROUTE_OFFER',
        ride_id: null,
        route_offer_id: 22,
        driver_id: 5,
        driver_first_name: 'Karim',
        driver_rating: null,
        vehicle_type: 'CNG',
        seats_available: 2,
        status: 'OPEN',
        distance_km: 1.2,
        expires_at: new Date(Date.now() + 300_000).toISOString(),
      },
    ]);
    listMyJoinRequestsMock.mockResolvedValue([]);
    createJoinRequestMock.mockResolvedValue({
      id: 10,
      ride_id: null,
      route_offer_id: 22,
      rider_id: 3,
      driver_id: 5,
      initiated_by: 'RIDER',
      seats: 1,
      pickup: { lat: 23.7577, lng: 90.3897 },
      drop: { lat: 23.7782, lng: 90.4182 },
      distance_km: 3.6,
      quoted_fare_bdt: 61.5,
      ceiling_bdt: 120,
      status: 'PENDING',
      expires_at: new Date(Date.now() + 12_000).toISOString(),
      decided_at: null,
      created_at: new Date().toISOString(),
    });

    renderWithQuery(<ShareRideHub />);
    expect(await screen.findByText('Karim · CNG')).toBeInTheDocument();

    const pickupInput = screen.getByPlaceholderText(/Current location or search pickup/i);
    fireEvent.focus(pickupInput);
    fireEvent.change(pickupInput, { target: { value: 'Farmgate' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Farmgate/i }));

    const dropoffInput = screen.getByPlaceholderText(/Where to\?/i);
    fireEvent.focus(dropoffInput);
    fireEvent.change(dropoffInput, { target: { value: 'Uttara' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Uttara Sector 7/i }));

    const askBtn = await screen.findByRole('button', { name: /Ask to join/i });
    await waitFor(() => expect(askBtn).not.toBeDisabled());
    fireEvent.click(askBtn);
    const sendBtn = await screen.findByRole('button', { name: /Send request/i });
    await waitFor(() => expect(sendBtn).not.toBeDisabled());
    fireEvent.click(sendBtn);

    await waitFor(() => expect(createJoinRequestMock).toHaveBeenCalledTimes(1));
    expect(createJoinRequestMock.mock.calls[0][0]).toMatchObject({
      route_offer_id: 22,
      seats: 1,
    });
    expect(createJoinRequestMock.mock.calls[0][0]).not.toHaveProperty('ride_id');
  });

  it('opens the page of a ride that was joined through a driver', async () => {
    listNearbyOffersMock.mockResolvedValue([]);
    listMyJoinRequestsMock.mockResolvedValue([
      {
        id: 10,
        ride_id: 60,
        route_offer_id: null,
        rider_id: 3,
        driver_id: 5,
        driver_first_name: 'Karim',
        initiated_by: 'RIDER',
        seats: 1,
        pickup: { lat: 23.7577, lng: 90.3897 },
        drop: { lat: 23.7782, lng: 90.4182 },
        distance_km: 3.6,
        quoted_fare_bdt: 61.5,
        ceiling_bdt: 120,
        status: 'ACCEPTED',
        expires_at: '2026-12-02T09:40:00.000Z',
        decided_at: '2026-12-02T09:40:00.000Z',
        created_at: '2026-12-02T09:39:00.000Z',
      },
    ]);
    renderWithQuery(<ShareRideHub />);
    expect(await screen.findByRole('link', { name: /Open Ride #60/ })).toHaveAttribute('href', '/rider/ride/60');
  });

  it('leads from the history to the ride that is on, and to the receipt of a finished one', async () => {
    listMyRidesMock.mockResolvedValue({
      items: [makeRide(), makeFinished({ id: 40, seat: { payment: { cash_bdt: 127.5, bkash_bdt: 0, credit_used_bdt: 0, fees_bdt: 0 } } })],
      meta: { page: 1, limit: 10, total: 2 },
    });
    renderWithQuery(<RideHistoryView />);
    expect(await screen.findByRole('link', { name: 'Track live' })).toHaveAttribute('href', '/rider/ride/48');
    fireEvent.click(screen.getByRole('button', { name: /Receipt & rate/ }));
    expect(await screen.findByText(/Trip receipt · Ride #40/)).toBeInTheDocument();
    expect(screen.getByText('Cash to the driver').nextElementSibling).toHaveTextContent('Tk 127.5');
    expect(screen.getByRole('group', { name: 'How was Karim?' })).toBeInTheDocument();
  });
});
