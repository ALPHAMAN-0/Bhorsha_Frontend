import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { type ChatMessage, type JoinRequestView, openInvites, type QuoteResult, type RideView, type SharePrompt } from '../types';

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
  getCancelFeeMock,
  retryDispatchMock,
  getSharePromptMock,
  answerSharePromptMock,
  listChatMock,
  sendChatMock,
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
  getCancelFeeMock: vi.fn(),
  retryDispatchMock: vi.fn(),
  getSharePromptMock: vi.fn(),
  answerSharePromptMock: vi.fn(),
  listChatMock: vi.fn(),
  sendChatMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/rider',
}));

vi.mock('@/features/identity/hooks', () => ({
  useSession: useSessionMock,
  useGender: () => ({ data: { gender: null, women_only_sharing: { available: false, eligible: false } } }),
}));

vi.mock('@/features/ledger/api', () => ({
  listMyPayments: () => Promise.resolve({ items: [], meta: { page: 1, limit: 20, total: 0 } }),
}));

vi.mock('@/features/flood/api', () => ({
  listNearbyFloods: () => Promise.resolve([]),
  listActiveZones: () => Promise.resolve([]),
}));

vi.mock('../use-ride-live', () => ({
  useRideLive: () => ({ isLive: false }),
  useDriverLocation: () => ({ data: null }),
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
  getCancelFee: getCancelFeeMock,
  retryDispatch: retryDispatchMock,
  getHandover: vi.fn(),
  getSharePrompt: getSharePromptMock,
  answerSharePrompt: answerSharePromptMock,
  listChat: listChatMock,
  sendChat: sendChatMock,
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
    per_min_bdt: 2,
    predicted_minutes: 24,
    time_fare_bdt: 48,
    subtotal_bdt: 170,
    shared_fare_bdt: 127.5,
    share_discount_percent: 25,
    surge_multiplier: 1,
    surge_label: null,
    total_fare_bdt: 170,
    fare_share_bdt: isShared ? 127.5 : 170,
    brta_ceiling_bdt: 234.6,
    currency: 'BDT',
    vehicle_types_offered: ['BIKE', 'CAR', 'CNG'],
    blocked: {},
    ...overrides,
  };
}

function makeRide(overrides: Partial<RideView> = {}): RideView {
  return {
    id: 48,
    status: 'ACCEPTED',
    vehicle_type: 'CAR',
    is_shared: true,
    women_only: false,
    dispatch_status: 'ASSIGNED',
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
    getSharePromptMock.mockResolvedValue(null);
    listChatMock.mockResolvedValue([]);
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
      sent_at: '2026-12-03T10:00:00.000Z',
      sms: { status: 'NO_CONTACT', to: null },
      tracking_url: 'https://api.bhorsha.test/api/v1/track/abc',
      tracking_expires_at: '2026-12-03T12:00:00.000Z',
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
    // Nobody was texted: the rider is told, and can add a contact or share the link.
    expect(await screen.findByText(/You have no emergency contact yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Share my live location/i })).toBeInTheDocument();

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
      passengers: [
        {
          ...accepted.passengers[0],
          status: 'DROPPED',
          payment: { cash_bdt: 81.5, bkash_bdt: 0, credit_used_bdt: 10, fees_bdt: 30 },
        },
      ],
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
    // What the driver's app asks for, not the fare alone; bKash paid nothing, so it is not listed.
    const row = (label: string) => screen.getByText(label).nextElementSibling;
    expect(row('Cash to the driver')).toHaveTextContent('Tk 81.5');
    expect(row('Ride credit used')).toHaveTextContent('Tk 10');
    expect(row('Earlier cancellation fee (in the cash)')).toHaveTextContent('Tk 30');
    expect(screen.queryByText('Paid with bKash')).not.toBeInTheDocument();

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

  async function chooseRoute() {
    const [pickup, dropoff] = screen.getAllByRole('combobox');
    fireEvent.focus(pickup);
    fireEvent.change(pickup, { target: { value: 'Banani' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Banani/i }));
    fireEvent.focus(dropoff);
    fireEvent.change(dropoff, { target: { value: 'Uttara' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Uttara Sector 7/i }));
  }

  it('sends both ends with a quote, says when prices are higher, and does not offer a vehicle the route bars', async () => {
    getQuoteMock.mockImplementation(({ vehicle_type, is_shared }) =>
      Promise.resolve(
        makeQuote({
          vehicle_type,
          is_shared,
          surge_multiplier: 1.3,
          surge_label: 'High demand: fares are 1.3x right now',
          vehicle_types_offered: ['CAR', 'CNG'],
          blocked: { BIKE: 'Deep water reported on this route' },
        }),
      ),
    );
    renderWithQuery(<BookConfirmFlow onBooked={vi.fn()} />);
    await chooseRoute();

    expect(await screen.findByText(/Not offered now: Deep water reported on this route/i)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Bike/i })).toBeDisabled();
    expect(getQuoteMock.mock.calls.at(-1)?.[0]).toMatchObject({
      origin_lat: expect.any(Number),
      origin_lng: expect.any(Number),
      dest_lat: expect.any(Number),
      dest_lng: expect.any(Number),
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue with Car/i }));
    expect(await screen.findByText(/High demand: fares are 1.3x right now/i)).toBeInTheDocument();
  });

  it('asks the drivers again when nobody took the ride', async () => {
    const waiting = makeRide({ status: 'REQUESTED', driver_id: null, dispatch_status: 'NO_DRIVERS' });
    getRideMock.mockResolvedValue(waiting);
    retryDispatchMock.mockResolvedValue({});
    renderWithQuery(<ActiveRidePanel rideId={48} initialRide={waiting} viewerId={3} />);

    fireEvent.click(await screen.findByRole('button', { name: /Ask drivers again/i }));
    await waitFor(() => expect(retryDispatchMock).toHaveBeenCalledWith(48));
  });

  it('shows who is coming and in what, and what a cancel costs before and after', async () => {
    const accepted = makeRide({ driver_first_name: 'Karim', driver_rating: 4.8, vehicle_reg_no: 'DHAKA-METRO-GA-11-2233' });
    getRideMock.mockResolvedValue(accepted);
    getCancelFeeMock.mockResolvedValue({
      fee_charged: true,
      fee_bdt: 30,
      reason: 'LATE',
      message: 'Your driver is already on the way, so they get a Tk 30 fee.',
      free_until: null,
    });
    renderWithQuery(<ActiveRidePanel rideId={48} initialRide={accepted} viewerId={3} />);

    expect(await screen.findByText('Karim is on the way')).toBeInTheDocument();
    expect(screen.getByText('DHAKA-METRO-GA-11-2233')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    const confirm = await screen.findByRole('button', { name: /Cancel and pay Tk 30/i });
    const cancelled = makeRide({
      status: 'CANCELLED',
      cancel_reason: 'RIDER_CANCELLED',
      passengers: [{ ...accepted.passengers[0], status: 'CANCELLED' }],
    });
    cancelRideMock.mockResolvedValue({
      ...cancelled,
      cancellation: { fee_charged: true, fee_bdt: 30, reason: 'LATE', message: 'Tk 30 is added to your next cash fare.', free_until: null },
    });
    getRideMock.mockResolvedValue(cancelled);
    fireEvent.click(confirm);
    expect(await screen.findByText('Tk 30 is added to your next cash fare.')).toBeInTheDocument();
  });

  it("answers the driver's question to share a solo ride", async () => {
    const solo = makeRide({ is_shared: false, status: 'IN_PROGRESS' });
    const question: SharePrompt = {
      id: 7,
      ride_id: 48,
      status: 'PENDING',
      solo_fare_tk: 200,
      shared_fare_tk: 150,
      saving_tk: 50,
      expires_at: new Date(Date.now() + 40_000).toISOString(),
    };
    getRideMock.mockResolvedValue(solo);
    getSharePromptMock.mockResolvedValue(question);
    answerSharePromptMock.mockResolvedValue({ ...question, status: 'ACCEPTED' });
    renderWithQuery(<ActiveRidePanel rideId={48} initialRide={solo} viewerId={3} />);

    expect(await screen.findByText(/Share this ride and pay Tk 150\?/i)).toBeInTheDocument();
    // From now on the ride is a shared one, and the message must outlive that.
    getRideMock.mockResolvedValue({ ...solo, is_shared: true });
    getSharePromptMock.mockResolvedValue({ ...question, status: 'ACCEPTED' });
    fireEvent.click(screen.getByRole('button', { name: /Yes, share it/i }));
    await waitFor(() => expect(answerSharePromptMock).toHaveBeenCalledWith(7, true));
    expect(await screen.findByText(/Shared · /)).toBeInTheDocument();
    expect(screen.getByText(/Your fare went down to Tk 150/i)).toBeInTheDocument();
  });

  it('does not say an SOS failed when the limit on repeats answers', async () => {
    const accepted = makeRide();
    getRideMock.mockResolvedValue(accepted);
    sendRideSosMock.mockRejectedValue(new ApiError(429, 'TOO_MANY_REQUESTS', 'Your SOS has already gone out several times', null));
    renderWithQuery(<ActiveRidePanel rideId={48} initialRide={accepted} viewerId={3} />);
    fireEvent.click(await screen.findByRole('button', { name: /^SOS$/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Send SOS now/i }));
    expect(await screen.findByText('Help has already been told')).toBeInTheDocument();
    expect(screen.queryByText('Your SOS was not sent')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Call 999/i })).toHaveAttribute('href', 'tel:999');
  });

  it('sends a message to the driver and keeps the text when it is refused', async () => {
    const accepted = makeRide({ driver_first_name: 'Karim' });
    getRideMock.mockResolvedValue(accepted);
    renderWithQuery(<ActiveRidePanel rideId={48} initialRide={accepted} viewerId={3} />);
    const input = await screen.findByRole('textbox', { name: 'Message to Karim' });
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    sendChatMock.mockRejectedValueOnce(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many messages', null));
    fireEvent.change(input, { target: { value: ' I am at the gate ' } });
    fireEvent.click(send);
    expect(await screen.findByText('Too many messages')).toBeInTheDocument();
    expect(input).toHaveValue(' I am at the gate ');

    const message: ChatMessage = {
      id: 1,
      ride_id: 48,
      rider_id: 3,
      from: 'RIDER',
      sender_first_name: 'Nadia',
      text: 'I am at the gate',
      masked: false,
      sent_at: '2026-12-24T10:00:00.000Z',
    };
    sendChatMock.mockResolvedValue(message);
    fireEvent.click(send);
    expect(await screen.findByText('I am at the gate')).toBeInTheDocument();
    expect(sendChatMock).toHaveBeenLastCalledWith(48, 'I am at the gate');
    await waitFor(() => expect(input).toHaveValue(''));
  });
});
