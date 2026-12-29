import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeFinished, makeInvite, makeRequest, makeRide, makeSeat } from '@/features/trips/__tests__/make-ride';
import { selectionOf } from '@/features/trips/selection';
import type { ChatMessage, DriverLocation, RideView, SharePrompt } from '@/features/trips/types';
import { ApiError } from '@/lib/api/errors';

const { push, trips, live } = vi.hoisted(() => ({
  push: vi.fn(),
  trips: {
    getRide: vi.fn(),
    cancelRide: vi.fn(),
    getCancelFee: vi.fn(),
    retryDispatch: vi.fn(),
    getHandover: vi.fn(),
    getSharePrompt: vi.fn(),
    answerSharePrompt: vi.fn(),
    listChat: vi.fn(),
    sendChat: vi.fn(),
    rateRide: vi.fn(),
    listMyJoinRequests: vi.fn(),
    acceptJoinRequest: vi.fn(),
  },
  live: { watched: [] as Array<number | null>, driver: null as DriverLocation | null },
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/rider' }));
vi.mock('@/features/trips/api', () => trips);
vi.mock('@/features/trips/use-ride-live', () => ({
  useRideLive: (rideId: number | null) => {
    live.watched.push(rideId);
    return { isLive: false };
  },
  useDriverLocation: (_ride: number, enabled: boolean) => ({ data: enabled ? live.driver : undefined }),
}));
vi.mock('@/features/identity/hooks', () => ({ useSession: () => ({ data: { id: 3, fullName: 'Nusrat Jahan', role: 'RIDER' }, isPending: false }) }));
vi.mock('@/features/ledger/api', () => ({ listMyPayments: async () => ({ items: [], meta: { page: 1, limit: 20, total: 0 } }) }));
vi.mock('@/features/flood/api', () => ({ listNearbyFloods: async () => [], listActiveZones: async () => [] }));
vi.mock('@/features/trips/components/dhaka-map', () => ({ DhakaMap: ({ driver }: { driver?: DriverLocation | null }) => <div aria-label="Map">{driver && 'The driver is on the map'}</div> }));

import { RiderRideFlow } from '../components/rider-ride-flow';
import { clearTripPlan, setTripPlan } from '../trip-plan';

function show(ride: RideView) {
  trips.getRide.mockResolvedValue(ride);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <RiderRideFlow rideId={ride.id} />
    </QueryClientProvider>,
  );
}

const plan = () => window.sessionStorage.getItem('bhorsha-ride-selection');
const heading = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });
const cancelButton = () => screen.queryByRole('button', { name: /^Cancel/ });

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  live.watched = [];
  live.driver = null;
  act(() => clearTripPlan());
  trips.getSharePrompt.mockResolvedValue(null);
  trips.listChat.mockResolvedValue([]);
  trips.listMyJoinRequests.mockResolvedValue([]);
  trips.getHandover.mockResolvedValue({ ride_id: 48, handover_status: 'WAITING', deadline: null });
});

describe('R06 Finding a driver', () => {
  it('shows where the search stands, and keeps the plan in case it is cancelled', async () => {
    act(() => setTripPlan(selectionOf({ label: 'A', lat: 23.7, lng: 90.4 }, { label: 'B', lat: 23.8, lng: 90.4 })));
    show(makeRequest());
    expect(await heading('Finding you a driver')).toBeInTheDocument();
    expect(screen.getByText('Dhanmondi 27 to Gulshan 1')).toBeInTheDocument();
    expect(screen.getByText('Asking the drivers near you')).toBeInTheDocument();
    expect(screen.getByText('Step 1 of 5: Requested')).toBeInTheDocument();
    // There is nobody yet to write to, or to give the PIN to.
    expect(screen.queryByText('4821')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Message/ })).not.toBeInTheDocument();
    expect(cancelButton()).toBeInTheDocument();
    expect(plan()).not.toBeNull();
    expect(live.watched.at(-1)).toBe(48);
  });

  it('asks the drivers again when nobody took the ride', async () => {
    show(makeRequest({ dispatch_status: 'NO_DRIVERS' }));
    trips.retryDispatch.mockResolvedValue({});
    fireEvent.click(await screen.findByRole('button', { name: 'Ask drivers again' }));
    await waitFor(() => expect(trips.retryDispatch).toHaveBeenCalledWith(48));
  });
});

describe('An invite of another driver', () => {
  it('shows while nobody has taken the ride, and opens the ride of that driver', async () => {
    trips.listMyJoinRequests.mockResolvedValue([makeInvite()]);
    trips.acceptJoinRequest.mockResolvedValue(makeInvite({ status: 'ACCEPTED' }));
    show(makeRequest());
    fireEvent.click(await screen.findByRole('button', { name: /^Accept seat/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/rider/ride/60'));
  });

  it('is gone once a driver has the ride: the API would refuse the other seat', async () => {
    trips.listMyJoinRequests.mockResolvedValue([makeInvite()]);
    show(makeRide());
    expect(await heading('Karim is on the way')).toBeInTheDocument();
    expect(screen.queryByText('Jamal is going your way')).not.toBeInTheDocument();
  });
});

describe('R07 The driver is coming', () => {
  it('shows who comes, in what, how far away, and the PIN', async () => {
    act(() => setTripPlan(selectionOf({ label: 'A', lat: 23.7, lng: 90.4 }, { label: 'B', lat: 23.8, lng: 90.4 })));
    // About 1.1 km north of the pickup.
    live.driver = { driverId: 5, lat: 23.7651, lng: 90.3745, at: '2026-12-02T09:42:00.000Z' };
    show(makeRide());
    expect(await heading('Karim is on the way')).toBeInTheDocument();
    expect(screen.getByText('Meet at Dhanmondi 27 · about 1.1 km away')).toBeInTheDocument();
    expect(screen.getByText('DHAKA-METRO-GA-11-2233')).toBeInTheDocument();
    expect(screen.getByText(/^4\.8/)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Your pickup PIN' })).getByText('4821')).toBeInTheDocument();
    expect(screen.getByText('The driver is on the map')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SOS' })).toHaveAttribute('href', '/rider/sos?rideId=48');
    expect(screen.getByRole('link', { name: 'Problem' })).toHaveAttribute('href', '/report-problem?ride=48');
    // The next booking starts from an empty plan.
    expect(plan()).toBeNull();
  });

  it('says nothing about the distance before the driver has sent a position', async () => {
    show(makeRide());
    expect(await screen.findByText('Meet at Dhanmondi 27')).toBeInTheDocument();
  });

  it('says when the driver is at the pickup, and how long they wait', async () => {
    show(makeRide({ status: 'ARRIVED', seat: { arrived_at: new Date(Date.now() - 60_000).toISOString() } }));
    expect(await heading('Karim is here')).toBeInTheDocument();
    expect(screen.getByText(/They wait for you for another 3:5\d|4:00/)).toBeInTheDocument();
    expect(screen.getByText('4821')).toBeInTheDocument();
    expect(cancelButton()).toBeInTheDocument();
  });

  it('says what a cancel costs before and after', async () => {
    show(makeRide());
    trips.getCancelFee.mockResolvedValue({ fee_charged: true, fee_bdt: 30, reason: 'LATE', message: 'Your driver is already on the way, so they get a Tk 30 fee.', free_until: null });
    await heading('Karim is on the way');
    fireEvent.click(cancelButton()!);
    const confirm = await screen.findByRole('button', { name: 'Cancel and pay Tk 30' });

    const cancelled = makeRide({ status: 'CANCELLED', cancel_reason: 'RIDER_CANCELLED', cancelled_at: '2026-12-02T09:45:00.000Z', seat: { status: 'CANCELLED' } });
    trips.cancelRide.mockResolvedValue({ ...cancelled, cancellation: { fee_charged: true, fee_bdt: 30, reason: 'LATE', message: 'Tk 30 is added to your next cash fare.', free_until: null } });
    trips.getRide.mockResolvedValue(cancelled);
    fireEvent.click(confirm);
    expect(await heading('This ride was cancelled')).toBeInTheDocument();
    expect(await screen.findByText('Tk 30 is added to your next cash fare.')).toBeInTheDocument();
  });

  it("answers the driver's question to share a solo ride", async () => {
    const solo = makeRide();
    const question: SharePrompt = { id: 7, ride_id: 48, status: 'PENDING', solo_fare_tk: 200, shared_fare_tk: 150, saving_tk: 50, expires_at: new Date(Date.now() + 40_000).toISOString() };
    trips.getSharePrompt.mockResolvedValue(question);
    trips.answerSharePrompt.mockResolvedValue({ ...question, status: 'ACCEPTED' });
    show(solo);
    expect(await screen.findByText('Share this ride and pay Tk 150?')).toBeInTheDocument();

    // From now on the ride is a shared one, and the message must outlive that.
    trips.getRide.mockResolvedValue({ ...solo, is_shared: true });
    trips.getSharePrompt.mockResolvedValue({ ...question, status: 'ACCEPTED' });
    fireEvent.click(screen.getByRole('button', { name: 'Yes, share it' }));
    await waitFor(() => expect(trips.answerSharePrompt).toHaveBeenCalledWith(7, true));
    expect(await screen.findByText(/^Shared · 1 of 3 seats taken/)).toBeInTheDocument();
    expect(screen.getByText(/Your fare went down to Tk 150/)).toBeInTheDocument();
  });

  it('sends a message to the driver and keeps the text when it is refused', async () => {
    show(makeRide());
    const input = await screen.findByRole('textbox', { name: 'Message to Karim' });
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    trips.sendChat.mockRejectedValueOnce(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many messages', null));
    fireEvent.change(input, { target: { value: ' I am at the gate ' } });
    fireEvent.click(send);
    expect(await screen.findByText('Too many messages')).toBeInTheDocument();
    expect(input).toHaveValue(' I am at the gate ');

    const message: ChatMessage = { id: 1, ride_id: 48, rider_id: 3, from: 'RIDER', sender_first_name: 'Nusrat', text: 'I am at the gate', masked: false, sent_at: '2026-12-24T10:00:00.000Z' };
    trips.sendChat.mockResolvedValue(message);
    fireEvent.click(send);
    expect(await screen.findByText('I am at the gate')).toBeInTheDocument();
    expect(trips.sendChat).toHaveBeenLastCalledWith(48, 'I am at the gate');
    await waitFor(() => expect(input).toHaveValue(''));
  });
});

describe('R08 On the trip', () => {
  const onTrip = (overrides: Partial<RideView> = {}) => makeRide({ status: 'IN_PROGRESS', started_at: '2026-12-02T09:52:00.000Z', seat: { status: 'PICKED_UP' }, ...overrides });

  it('shows how far it still is, and offers no cancel and no PIN any more', async () => {
    // About 1.1 km south of the drop-off.
    live.driver = { driverId: 5, lat: 23.7706, lng: 90.4163, at: '2026-12-02T10:10:00.000Z' };
    show(onTrip());
    expect(await heading('On the way to Gulshan 1')).toBeInTheDocument();
    expect(screen.getByText('About 1.1 km away in a straight line')).toBeInTheDocument();
    expect(cancelButton()).not.toBeInTheDocument();
    expect(screen.queryByText('4821')).not.toBeInTheDocument();
    // One over the map, one among the buttons.
    expect(screen.getAllByRole('link', { name: 'SOS' })).toHaveLength(2);
  });

  it('shows co-riders by first name and rating only', async () => {
    const other = makeSeat({ id: 13, rider_id: 4, rider_first_name: 'Tanvir', rider_rating: 4.6, origin: 'A private home', pickup_pin: undefined });
    show(onTrip({ is_shared: true, seats_free: 1, passengers: [other, makeSeat({ status: 'PICKED_UP' })] }));
    const riders = await screen.findByRole('region', { name: 'Co-riders' });
    expect(within(riders).getByText('Tanvir · 4.6 ★')).toBeInTheDocument();
    expect(screen.queryByText(/A private home/)).not.toBeInTheDocument();
  });

  it('waits for this rider although somebody else is in the vehicle already', async () => {
    const other = makeSeat({ id: 13, rider_id: 4, rider_first_name: 'Tanvir', status: 'PICKED_UP', pickup_pin: undefined });
    show(makeRide({ status: 'IN_PROGRESS', is_shared: true, passengers: [other, makeSeat()] }));
    expect(await heading('Karim is on the way')).toBeInTheDocument();
    expect(screen.getByText('4821')).toBeInTheDocument();
    expect(cancelButton()).toBeInTheDocument();
  });

  it('says that another driver is wanted when the vehicle broke down', async () => {
    show(onTrip({ status: 'AWAITING_HANDOVER' }));
    expect(await heading('Finding you another driver')).toBeInTheDocument();
    expect(screen.getByText("Your driver's vehicle broke down")).toBeInTheDocument();
  });
});

describe('R09 You have arrived', () => {
  const row = (label: string) => screen.getByText(label).nextElementSibling;

  it('shows what to give the driver, not the fare alone, and sends the rating', async () => {
    show(makeFinished({ id: 51, seat: { payment: { cash_bdt: 147.5, bkash_bdt: 0, credit_used_bdt: 10, fees_bdt: 30 } } }));
    expect(await heading('You have arrived')).toBeInTheDocument();
    expect(screen.getByText('Gulshan 1 Circle · 26 min · 5.5 km')).toBeInTheDocument();
    const payment = within(screen.getByRole('region', { name: 'Payment' }));
    expect(payment.getByText('Pay the driver in cash')).toBeInTheDocument();
    expect(row('Cash to the driver')).toHaveTextContent('Tk 147.5');
    expect(row('Ride credit used')).toHaveTextContent('Tk 10');
    expect(row('Earlier cancellation fee (in the cash)')).toHaveTextContent('Tk 30');
    // bKash paid nothing, so it is not listed.
    expect(screen.queryByText('Paid with bKash')).not.toBeInTheDocument();

    // No stars are chosen for the rider.
    const send = screen.getByRole('button', { name: 'Send rating' });
    fireEvent.click(send);
    expect(await screen.findByText('Choose 1 to 5 stars')).toBeInTheDocument();
    expect(trips.rateRide).not.toHaveBeenCalled();

    trips.rateRide.mockResolvedValue({ id: 1 });
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    fireEvent.click(screen.getByRole('button', { name: 'Polite' }));
    fireEvent.change(screen.getByRole('textbox', { name: /Comment/ }), { target: { value: 'Thank you' } });
    fireEvent.click(send);
    expect(await screen.findByText('You gave Karim 4 of 5 stars')).toBeInTheDocument();
    expect(trips.rateRide.mock.calls[0][0]).toEqual({ ride_id: 51, ratee_id: 5, score: 4, comment: 'Polite. Thank you' });
  });

  it('asks for no cash when bKash has paid', async () => {
    show(makeFinished({ seat: { payment: { cash_bdt: 0, bkash_bdt: 127.5, credit_used_bdt: 0, fees_bdt: 0 } } }));
    expect(await screen.findByText('Nothing to pay in cash')).toBeInTheDocument();
    expect(row('Paid with bKash')).toHaveTextContent('Tk 127.5');
  });

  it('lets the rider rate those who rode along, and nobody else', async () => {
    const along = makeSeat({ id: 13, rider_id: 4, rider_first_name: 'Tanvir', status: 'DROPPED' });
    const left = makeSeat({ id: 14, rider_id: 11, rider_first_name: 'Sadia', status: 'CANCELLED' });
    show(makeFinished({ is_shared: true, passengers: [along, left, makeSeat({ status: 'DROPPED', dropped_at: '2026-12-02T10:18:00.000Z' })] }));
    expect(await screen.findByRole('group', { name: 'How was Karim?' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'How was Tanvir?' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'How was Sadia?' })).not.toBeInTheDocument();
    // When this rider got in is not in the answer, so there are no minutes.
    expect(screen.getByText('Gulshan 1 Circle · 5.5 km')).toBeInTheDocument();
  });

  it('says what the fare was: what a shared ride cost at the booking may have been more', async () => {
    const { unmount } = show(makeFinished());
    expect(await screen.findByText('The price you saw when you booked: Tk 127.5.')).toBeInTheDocument();
    unmount();
    show(makeFinished({ is_shared: true }));
    expect(await screen.findByText('Your fare: Tk 127.5. Not more than the price you saw when you booked.')).toBeInTheDocument();
  });

  it('is not there for a rider who was not in the vehicle, though the shared ride was finished', async () => {
    const other = makeSeat({ id: 13, rider_id: 4, status: 'DROPPED' });
    const { unmount } = show(makeFinished({ is_shared: true, passengers: [makeSeat({ status: 'NO_SHOW' }), other] }));
    expect(await heading('You did not come')).toBeInTheDocument();
    expect(screen.queryByText('Pay the driver in cash')).not.toBeInTheDocument();
    unmount();
    show(makeFinished({ is_shared: true, passengers: [makeSeat({ status: 'CANCELLED' }), other] }));
    expect(await heading('Your seat was cancelled')).toBeInTheDocument();
    expect(screen.queryByText('Pay the driver in cash')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send rating' })).not.toBeInTheDocument();
  });

  it('tells a rider who got out at a breakdown that the trip ended early, and what the part cost', async () => {
    const failed = { status: 'CANCELLED', cancel_reason: 'HANDOVER_FAILED', completed_at: null, cancelled_at: '2026-12-02T10:18:00.000Z', is_shared: true } as const;
    const { unmount } = show(makeFinished({ ...failed, seat: { fare_bdt: 48 } }));
    expect(await heading('Your trip ended early')).toBeInTheDocument();
    expect(screen.getByText('Your fare: Tk 48, only for the part you rode.')).toBeInTheDocument();
    expect(screen.queryByText(/Gulshan 1 Circle ·/)).not.toBeInTheDocument();
    unmount();

    // A co-rider who got out before that had arrived.
    show(makeFinished({ ...failed, seat: { dropped_at: '2026-12-02T10:01:00.000Z' } }));
    expect(await heading('You have arrived')).toBeInTheDocument();
  });

  it('is there when this rider is out, though the shared ride goes on', async () => {
    const other = makeSeat({ id: 13, rider_id: 4, rider_first_name: 'Tanvir', status: 'PICKED_UP' });
    show(makeRide({ status: 'IN_PROGRESS', is_shared: true, passengers: [other, makeSeat({ status: 'DROPPED', dropped_at: '2026-12-02T10:18:00.000Z' })] }));
    expect(await heading('You have arrived')).toBeInTheDocument();
    // Nothing more comes, so the live connection is closed.
    expect(live.watched.at(-1)).toBeNull();
  });
});

describe('A rider who cancelled a seat and joined the same ride again', () => {
  it('sees the new seat', async () => {
    show(makeRide({ is_shared: true, passengers: [makeSeat({ id: 12, status: 'CANCELLED', pickup_pin: undefined }), makeSeat({ id: 15, pickup_pin: '7719' })] }));
    expect(await heading('Karim is on the way')).toBeInTheDocument();
    expect(screen.getByText('7719')).toBeInTheDocument();
  });
});

describe('A ride that ended early', () => {
  it('says why', async () => {
    show(makeRide({ status: 'CANCELLED', cancel_reason: 'NO_DRIVER_FOUND', cancelled_at: '2026-12-02T09:45:00.000Z', seat: { status: 'CANCELLED' } }));
    expect(await heading('This ride was cancelled')).toBeInTheDocument();
    expect(screen.getByText('No driver was free for this ride. It costs you nothing.')).toBeInTheDocument();
    expect(live.watched.every((watched) => watched === null)).toBe(true);
  });

  it('says that the rider did not come', async () => {
    show(makeRide({ status: 'IN_PROGRESS', is_shared: true, seat: { status: 'NO_SHOW' } }));
    expect(await heading('You did not come')).toBeInTheDocument();
  });

  it('shows the error for a ride of somebody else, and invents nothing', async () => {
    trips.getRide.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'This is not your ride', null));
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RiderRideFlow rideId={99} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('This is not your ride')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My rides' })).toHaveAttribute('href', '/rider/rides');
  });
});
