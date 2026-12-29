import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import type { JoinRequestView, QuoteResult, RideView } from '../types';

const {
  pushMock,
  useSessionMock,
  getQuoteMock,
  createRideMock,
  getRideMock,
  cancelRideMock,
  listAllRidesMock,
  listNearbyOffersMock,
  listMyJoinRequestsMock,
  createJoinRequestMock,
  acceptJoinRequestMock,
  declineJoinRequestMock,
  rateRideMock,
  sendRideSosMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  useSessionMock: vi.fn(),
  getQuoteMock: vi.fn(),
  createRideMock: vi.fn(),
  getRideMock: vi.fn(),
  cancelRideMock: vi.fn(),
  listAllRidesMock: vi.fn(),
  listNearbyOffersMock: vi.fn(),
  listMyJoinRequestsMock: vi.fn(),
  createJoinRequestMock: vi.fn(),
  acceptJoinRequestMock: vi.fn(),
  declineJoinRequestMock: vi.fn(),
  rateRideMock: vi.fn(),
  sendRideSosMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/rider',
}));

vi.mock('@/features/identity/hooks', () => ({
  useSession: useSessionMock,
}));

vi.mock('@/features/safety/api', () => ({
  sendRideSos: sendRideSosMock,
  sendSos: vi.fn(),
}));

vi.mock('../api', () => ({
  getQuote: getQuoteMock,
  createRide: createRideMock,
  getRide: getRideMock,
  cancelRide: cancelRideMock,
  listMyRides: vi.fn(),
  listAllRides: listAllRidesMock,
  listNearbyOffers: listNearbyOffersMock,
  listMyJoinRequests: listMyJoinRequestsMock,
  createJoinRequest: createJoinRequestMock,
  acceptJoinRequest: acceptJoinRequestMock,
  declineJoinRequest: declineJoinRequestMock,
  rateRide: rateRideMock,
}));

import { ActiveRidePanel } from '../components/active-ride-panel';
import { BookConfirmFlow } from '../components/book-confirm-flow';
import { DriverInviteBanner } from '../components/driver-invite-banner';
import { OpsRidesView } from '../components/ops-rides-view';
import { ShareRideHub } from '../components/share-ride-hub';

function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function makeQuote(overrides: Partial<QuoteResult> = {}): QuoteResult {
  const isShared = overrides.is_shared ?? false;
  return {
    vehicle_type: overrides.vehicle_type ?? 'CAR',
    distance_km: overrides.distance_km ?? 5.5,
    is_shared: isShared,
    base_fare_bdt: 60,
    base_distance_km: 2,
    per_km_bdt: 25,
    subtotal_bdt: 170,
    shared_fare_bdt: 127.5,
    share_discount_percent: 25,
    surge_multiplier: 1,
    total_fare_bdt: 170,
    fare_share_bdt: isShared ? 127.5 : 170,
    brta_ceiling_bdt: 234.6,
    currency: 'BDT',
    ...overrides,
  };
}

function makeRide(overrides: Partial<RideView> = {}): RideView {
  return {
    id: 48,
    status: 'ACCEPTED',
    vehicle_type: 'CAR',
    is_shared: true,
    seats_total: 3,
    seats_free: 1,
    driver_id: 5,
    vehicle_id: 9,
    cancel_reason: null,
    created_at: '2026-12-02T09:40:00.000Z',
    accepted_at: '2026-12-02T09:41:00.000Z',
    started_at: null,
    completed_at: null,
    cancelled_at: null,
    passengers: [
      {
        id: 12,
        rider_id: 3,
        status: 'CONFIRMED',
        seats: 1,
        origin: 'Dhanmondi 27',
        destination: 'Gulshan 1',
        distance_km: 5.5,
        fare_bdt: 127.5,
        ceiling_bdt: 234.6,
        pickup_pin: '4821',
      },
    ],
    ...overrides,
  };
}

describe('Rider domain UI flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSessionMock.mockReturnValue({
      data: { id: 3, fullName: 'Nadia Rider', phone: '+8801711000003', email: null, role: 'RIDER' },
      isPending: false,
    });
    getQuoteMock.mockImplementation(({ vehicle_type, is_shared }) =>
      Promise.resolve(makeQuote({ vehicle_type, is_shared })),
    );
  });

  it('executes R2 Book -> R3 Confirm sequence, enforces BIKE solo guard, and locks ride on submit', async () => {
    const booked = makeRide({ id: 77, status: 'REQUESTED' });
    createRideMock.mockResolvedValue(booked);
    const onBooked = vi.fn();

    renderWithQuery(<BookConfirmFlow onBooked={onBooked} />);

    // Drop-off starts empty; the interactive map is visible from the start so
    // pickup and drop-off can both be set by tapping the map or by search.
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes[1]).toHaveValue('');
    expect(await screen.findByLabelText(/Interactive road map/i)).toBeInTheDocument();
    expect(screen.getByText(/Tap map to set/i)).toBeInTheDocument();

    // Pickup combobox exposes inline GPS current-location action inside input and dropdown
    fireEvent.focus(comboboxes[0]);
    expect(await screen.findByText(/Use my current location \(GPS\)/i)).toBeInTheDocument();
    fireEvent.change(comboboxes[0], { target: { value: 'Banani' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Banani/i }));
    await waitFor(() => expect(comboboxes[0]).toHaveValue('Banani'));

    // Map stays available for tap-to-set and pin dragging
    expect(screen.getByLabelText(/Interactive road map/i)).toBeInTheDocument();

    // Type in Drop-off combobox and select a suggested location -> reveals map, calculates distance & loads quotes
    const dropoffInput = comboboxes[1];
    fireEvent.focus(dropoffInput);
    fireEvent.change(dropoffInput, { target: { value: 'Uttara' } });
    const uttaraOption = await screen.findByRole('button', { name: /Uttara Sector 7/i });
    fireEvent.mouseDown(uttaraOption);
    await waitFor(() => expect(dropoffInput).toHaveValue('Uttara Sector 7'));
    expect(screen.getByLabelText(/Interactive road map/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(/Tk 170/i).length).toBeGreaterThan(0));

    // Swap flips Pickup and Drop-off endpoints and preserves reverse route
    const swapBtn = screen.getByRole('button', { name: /Swap pickup and drop-off/i });
    fireEvent.click(swapBtn);
    await waitFor(() => {
      expect(comboboxes[0]).toHaveValue('Uttara Sector 7');
      expect(dropoffInput).toHaveValue('Banani');
    });
    fireEvent.click(swapBtn);
    await waitFor(() => {
      expect(comboboxes[0]).toHaveValue('Banani');
      expect(dropoffInput).toHaveValue('Uttara Sector 7');
    });

    // Switch to Bike and confirm BIKE shows solo-only notice
    fireEvent.click(screen.getByRole('radio', { name: /Bike/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue with Bike/i }));
    expect(screen.getByText(/Bikes carry one passenger only and cannot be shared/i)).toBeInTheDocument();

    // Click Edit to return cleanly to R2, switch to Car, proceed to R3 Confirm, and enable sharing
    fireEvent.click(screen.getByRole('button', { name: /Edit/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Car/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue with Car/i }));

    const shareSwitch = screen.getByRole('switch', { name: /Share this ride/i });
    fireEvent.click(shareSwitch);
    await waitFor(() => expect(screen.getAllByText(/Tk 127\.5/i).length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole('button', { name: /Book and lock/i }));
    await waitFor(() => expect(createRideMock).toHaveBeenCalledTimes(1));
    expect(createRideMock.mock.calls[0][0]).toMatchObject({
      vehicle_type: 'CAR',
      is_shared: true,
    });
    expect(onBooked).toHaveBeenCalledWith(booked);
  });

  it('shows R4 PIN, SOS trigger, hides cancel after pickup, and swaps to R8 Receipt + rating when completed', async () => {
    const accepted = makeRide({ status: 'ACCEPTED' });
    getRideMock.mockResolvedValue(accepted);
    sendRideSosMock.mockResolvedValue({
      status: 'SENT',
      user_id: 3,
      ride_id: 48,
      lat: null,
      lng: null,
      sent_to: 'safety-operations@bhorsha.com',
      sent_at: '2026-12-03T10:00:00.000Z',
    });

    const { rerender } = renderWithQuery(
      <ActiveRidePanel rideId={48} initialRide={accepted} viewerId={3} />,
    );

    // Displays real backend pickup PIN and Cancel button
    expect(await screen.findByText('4821')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();

    // Safety check: triggering SOS sends ride SOS
    fireEvent.click(screen.getByRole('button', { name: /^SOS$/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Send SOS now/i }));
    await waitFor(() => expect(sendRideSosMock).toHaveBeenCalledWith(48, {}));

    // When passenger is PICKED_UP, Cancel must no longer be offered
    const pickedUp = makeRide({
      status: 'IN_PROGRESS',
      passengers: [{ ...accepted.passengers[0], status: 'PICKED_UP' }],
    });
    getRideMock.mockResolvedValue(pickedUp);
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <ActiveRidePanel rideId={50} initialRide={pickedUp} viewerId={3} />
      </QueryClientProvider>,
    );
    expect(screen.queryByRole('button', { name: /^Cancel$/i })).not.toBeInTheDocument();

    // When ride completes, R8 Receipt + Rating renders and submits { ride_id, ratee_id, score }
    const completed = makeRide({
      id: 51,
      status: 'COMPLETED',
      completed_at: '2026-12-02T10:02:00.000Z',
      passengers: [{ ...accepted.passengers[0], status: 'DROPPED' }],
    });
    getRideMock.mockResolvedValue(completed);
    rateRideMock.mockResolvedValue({
      id: 1,
      ride_id: 51,
      from_user_id: 3,
      to_user_id: 5,
      stars: 4,
      comment: 'Smooth trip',
      created_at: '2026-12-02T10:03:00.000Z',
    });

    renderWithQuery(<ActiveRidePanel rideId={51} initialRide={completed} viewerId={3} />);
    expect(await screen.findByText(/Trip receipt · Ride #51/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '4 stars' }));
    fireEvent.click(screen.getByRole('button', { name: /Submit 4-star rating/i }));
    await waitFor(() => expect(rateRideMock).toHaveBeenCalledTimes(1));
    expect(rateRideMock.mock.calls[0][0]).toEqual({
      ride_id: 51,
      ratee_id: 5,
      score: 4,
    });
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
    expect(screen.getByText(/Driver #5 is going your way/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Accept seat/i }));
    expect(await screen.findByText(/That seat was just taken/i)).toBeInTheDocument();
    expect(screen.getByText(/409 · Seat no longer available/i)).toBeInTheDocument();
    expect(screen.getByText(/Request id req-409-race/i)).toBeInTheDocument();
  });

  it('lists nearby offers in ShareRideHub and submits valid route_offer_id join payload', async () => {
    listNearbyOffersMock.mockResolvedValue([
      {
        kind: 'ROUTE_OFFER',
        ride_id: null,
        route_offer_id: 22,
        driver_id: 5,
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
    expect(await screen.findByText(/Driver #5 · CNG/i)).toBeInTheDocument();

    const pickupInput = screen.getByPlaceholderText(/Current location or search pickup/i);
    fireEvent.focus(pickupInput);
    fireEvent.change(pickupInput, { target: { value: 'Farmgate' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Farmgate/i }));

    const dropoffInput = screen.getByPlaceholderText(/Where to\? Search any place worldwide/i);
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

  it('enforces staff role visibility on OpsRidesView and allows Support/Admin inspection', async () => {
    // Non-staff user sees Restricted message and GET /rides is never invoked
    renderWithQuery(<OpsRidesView />);
    expect(await screen.findByText(/Restricted to Support Officers and Admins/i)).toBeInTheDocument();
    expect(listAllRidesMock).not.toHaveBeenCalled();

    // Staff user loads paginated rides and inspects a ride
    useSessionMock.mockReturnValue({
      data: { id: 1, fullName: 'Siam Admin', phone: '+8801700000001', email: null, role: 'ADMIN' },
      isPending: false,
    });
    const sampleRide = makeRide({ id: 88, status: 'IN_PROGRESS' });
    listAllRidesMock.mockResolvedValue({ items: [sampleRide], meta: { page: 1, limit: 20, total: 1 } });
    getRideMock.mockResolvedValue(sampleRide);

    renderWithQuery(<OpsRidesView />);
    expect(await screen.findByText('#88')).toBeInTheDocument();
    expect(screen.getByText('ROUTE')).toBeInTheDocument();
    expect(await screen.findByText(/Rider #3/i)).toBeInTheDocument();
  });
});
