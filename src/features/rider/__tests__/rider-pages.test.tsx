import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EmergencyContact } from '@/features/identity/types';
import { makeFinished, makeInvite, makeQuote, makeRequest, makeRide } from '@/features/trips/__tests__/make-ride';
import { selectionOf } from '@/features/trips/selection';
import type { JoinRequestView, NearbyOffer } from '@/features/trips/types';
import { showKept } from '@/lib/__tests__/kept-page';
import { ApiError } from '@/lib/api/errors';

const { search, contact, women, trips, floods, sos, saveContact } = vi.hoisted(() => ({
  search: { value: '' },
  contact: { data: null as EmergencyContact | null },
  women: { available: false, eligible: false },
  trips: { getQuote: vi.fn(), listMyRides: vi.fn(), listMyJoinRequests: vi.fn(), listNearbyOffers: vi.fn(), createJoinRequest: vi.fn() },
  floods: { listNearbyFloods: vi.fn(), listActiveZones: vi.fn(), reportFlood: vi.fn(), voteOnFlood: vi.fn() },
  sos: { sendSos: vi.fn(), sendRideSos: vi.fn() },
  saveContact: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/rider', useSearchParams: () => new URLSearchParams(search.value) }));
vi.mock('@/features/trips/api', () => trips);
vi.mock('@/features/flood/api', () => floods);
vi.mock('@/features/safety/api', () => sos);
vi.mock('@/features/identity/hooks', async () => {
  const { useMutation } = await import('@tanstack/react-query');
  return {
    useSession: () => ({ data: { id: 3, fullName: 'Nusrat Jahan', role: 'RIDER' }, isPending: false }),
    useGender: () => ({ data: { gender: null, women_only_sharing: women } }),
    useEmergencyContact: () => ({ data: contact.data, isPending: false, isError: false }),
    useSaveEmergencyContact: () => useMutation({ mutationFn: saveContact }),
  };
});

import { RidesGoingYourWay } from '../components/going-your-way';
import { ReportFlood } from '../components/report-flood';
import { RiderDashboard } from '../components/rider-dashboard';
import { RiderSafety } from '../components/rider-safety';
import { RiderSos } from '../components/rider-sos';
import { clearTripPlan, setTripPlan } from '../trip-plan';

const page = <T,>(items: T[], total = items.length) => ({ items, meta: { page: 1, limit: 50, total } });
const banani = { label: 'Banani', lat: 23.794, lng: 90.4043 };
const uttara = { label: 'Uttara Sector 7', lat: 23.8728, lng: 90.3984 };

function show(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

/** What this browser says when it is asked for the position. */
function setPosition(at: { lat: number; lng: number } | null) {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (ok: (position: object) => void, no?: (error: object) => void) =>
        at ? ok({ coords: { latitude: at.lat, longitude: at.lng, accuracy: 10 } }) : no?.({ code: 1, message: 'denied' }),
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  act(() => clearTripPlan());
  search.value = '';
  contact.data = null;
  Object.assign(women, { available: false, eligible: false });
  setPosition(null);
  Object.defineProperty(navigator, 'permissions', { configurable: true, value: undefined });
  trips.listMyRides.mockResolvedValue(page([]));
  trips.listMyJoinRequests.mockResolvedValue([]);
  trips.listNearbyOffers.mockResolvedValue([]);
  trips.getQuote.mockImplementation(async (input: object) => makeQuote(input));
  floods.listNearbyFloods.mockResolvedValue([]);
  floods.listActiveZones.mockResolvedValue([]);
});

describe('The dashboard of a rider', () => {
  const ride = (id: number, days: number, fare: number, shared = false) => {
    const at = new Date(Date.now() - days * 86_400_000).toISOString();
    return makeFinished({ id, is_shared: shared, created_at: at, completed_at: at, seat: { fare_bdt: fare } });
  };

  it('counts the cards, both charts and the table from the ride history', async () => {
    trips.listMyRides.mockResolvedValue(page([ride(37, 0, 260), ride(38, 0, 140, true), makeRide({ id: 39, status: 'CANCELLED', created_at: new Date().toISOString(), seat: { status: 'CANCELLED', fare_bdt: 500 } })]));
    show(<RiderDashboard />);
    // The table below has the same words in its head.
    const card = (label: string) => screen.getAllByText(label)[0].nextElementSibling;
    expect(await screen.findByText('Finished rides')).toBeInTheDocument();
    expect(card('Rides')).toHaveTextContent('3');
    expect(card('Finished rides')).toHaveTextContent('2');
    // The cancelled ride cost nothing.
    expect(card('Spent')).toHaveTextContent('Tk 400');
    expect(card('Average fare')).toHaveTextContent('Tk 200');
    expect(screen.getByText('1 shared')).toBeInTheDocument();
    // Every bar says its month and its number.
    expect(screen.getByRole('button', { name: /: 3 rides$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /: Tk 400$/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /: 0 rides$/ })).toHaveLength(5);
    expect(screen.getByText('The same numbers as a table')).toBeInTheDocument();
  });

  it('reads every page of a long history, 50 rides at a time', async () => {
    const first = Array.from({ length: 50 }, (_, index) => ride(index + 1, 0, 100));
    trips.listMyRides.mockImplementation(async ({ page: number }: { page: number }) => (number === 1 ? page(first, 51) : page([ride(51, 0, 100)], 51)));
    show(<RiderDashboard />);
    expect(await screen.findByText('Finished rides')).toBeInTheDocument();
    expect(screen.getByText('Finished rides').nextElementSibling).toHaveTextContent('51');
    expect(trips.listMyRides.mock.calls.map(([input]) => input)).toEqual([
      { page: 1, limit: 50 },
      { page: 2, limit: 50 },
    ]);
  });

  it('has no charts without rides, and an error is not an empty history', async () => {
    const { unmount } = show(<RiderDashboard />);
    expect(await screen.findByText('No rides yet')).toBeInTheDocument();
    unmount();
    trips.listMyRides.mockRejectedValue(new ApiError(503, 'UNAVAILABLE', 'The server is not available', null));
    show(<RiderDashboard />);
    expect(await screen.findByText('Your rides did not load')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByText('No rides yet')).not.toBeInTheDocument();
  });
});

describe('R14 Safety', () => {
  it('counts only the steps that are really done', async () => {
    const { unmount } = show(<RiderSafety />);
    expect(await screen.findByText('0 of 2 steps done')).toBeInTheDocument();
    expect(screen.getByText('Add an emergency contact')).toBeInTheDocument();
    unmount();

    contact.data = { name: 'Salma', phone: '+8801811000099', relation: 'Sister' } as EmergencyContact;
    setPosition(banani);
    show(<RiderSafety />);
    expect(await screen.findByText('1 of 2 steps done')).toBeInTheDocument();
    expect(screen.getByText('Salma gets a text message')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));
    expect(await screen.findByText('You are ready for an SOS')).toBeInTheDocument();
  });

  it('says where to change it when the browser blocks the location', async () => {
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: { query: async () => ({ state: 'denied', addEventListener: vi.fn(), removeEventListener: vi.fn() }) },
    });
    show(<RiderSafety />);
    expect(await screen.findByText(/It is blocked for this site/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Allow' })).not.toBeInTheDocument();
  });

  it('checks the emergency contact before it is saved', async () => {
    show(<RiderSafety />);
    fireEvent.change(await screen.findByRole('textbox', { name: 'Their name' }), { target: { value: 'Salma Hossain' } });
    const phone = screen.getByRole('textbox', { name: 'Their phone number' });
    fireEvent.change(phone, { target: { value: '0171' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    await waitFor(() => expect(phone).toHaveAttribute('aria-invalid', 'true'));
    expect(saveContact).not.toHaveBeenCalled();

    saveContact.mockResolvedValue({});
    fireEvent.change(phone, { target: { value: '01712345678' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(saveContact.mock.calls[0][0]).toMatchObject({ name: 'Salma Hossain', phone: '+8801712345678' });
  });

  it('names women-only rides only where the API has them', async () => {
    const { unmount } = show(<RiderSafety />);
    await screen.findByText('Pickup PIN');
    expect(screen.queryByText('Women-only shared rides')).not.toBeInTheDocument();
    unmount();
    Object.assign(women, { available: true, eligible: true });
    show(<RiderSafety />);
    expect(await screen.findByText('You can choose them when you book.')).toBeInTheDocument();
  });
});

describe('R11 SOS', () => {
  const alert = {
    sent_at: '2026-12-24T02:00:00+06:00',
    lat: null,
    lng: null,
    tracking_url: 'https://api.example.com/api/v1/track/abc',
    tracking_expires_at: '2026-12-24T04:00:00+06:00',
    sms: { status: 'NO_CONTACT', to: null },
  };
  const button = () => screen.getByRole('button', { name: 'Hold for 1 second to send an SOS' });
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  beforeEach(() => {
    vi.useFakeTimers();
    sos.sendSos.mockResolvedValue(alert);
    sos.sendRideSos.mockResolvedValue(alert);
  });
  afterEach(() => vi.useRealTimers());

  it('sends nothing when the finger lets go too early', async () => {
    show(<RiderSos />);
    await pass(50);
    fireEvent.pointerDown(button());
    await pass(900);
    expect(screen.getByText('Keep holding')).toBeInTheDocument();
    fireEvent.pointerUp(button());
    await pass(5_000);
    expect(sos.sendSos).not.toHaveBeenCalled();
    expect(screen.getByText('Hold for 1 second')).toBeInTheDocument();
  });

  it('goes out after 1 second, also with the keyboard, and says that nobody was texted', async () => {
    show(<RiderSos />);
    await pass(50);
    fireEvent.keyDown(button(), { key: 'Enter' });
    await pass(1_100);
    await pass(3_100);
    expect(sos.sendSos).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'SOS sent' })).toBeInTheDocument();
    expect(screen.getByText(/You have no emergency contact yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Call 999/ })).toHaveAttribute('href', 'tel:999');
  });

  it('is ready again when the rider comes back to the page: an old answer is no help in a new emergency', async () => {
    const { leave, comeBack } = showKept(<RiderSos />);
    await pass(50);
    fireEvent.pointerDown(button());
    await pass(4_200);
    expect(screen.getByRole('heading', { name: 'SOS sent' })).toBeInTheDocument();

    leave();
    comeBack();
    await pass(50);
    expect(screen.getByRole('heading', { name: 'Send an SOS' })).toBeInTheDocument();
    fireEvent.pointerDown(button());
    await pass(4_200);
    expect(sos.sendSos).toHaveBeenCalledTimes(2);
  });

  it('shows the answer of an SOS that was still on its way when the page was left', async () => {
    let answer: (sent: typeof alert) => void = () => {};
    sos.sendSos.mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    const { leave, comeBack } = showKept(<RiderSos />);
    await pass(50);
    fireEvent.pointerDown(button());
    await pass(4_200);
    expect(screen.getByRole('heading', { name: 'Sending your SOS' })).toBeInTheDocument();
    leave();
    answer(alert);
    await pass(50);
    comeBack();
    await pass(50);
    expect(screen.getByRole('heading', { name: 'SOS sent' })).toBeInTheDocument();
    expect(sos.sendSos).toHaveBeenCalledTimes(1);
  });

  it('is about the ride that is on', async () => {
    trips.listMyRides.mockResolvedValue(page([makeRide()]));
    setPosition(banani);
    show(<RiderSos />);
    await pass(50);
    expect(screen.getByText(/and ride #48/)).toBeInTheDocument();
    fireEvent.pointerDown(button());
    await pass(1_100);
    expect(sos.sendRideSos).toHaveBeenCalledWith(48, { lat: banani.lat, lng: banani.lng });
  });

  it('still goes out when the ride in the address is not theirs', async () => {
    search.value = 'rideId=9';
    sos.sendRideSos.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Ride not found', null));
    setPosition(banani);
    show(<RiderSos />);
    await pass(50);
    fireEvent.pointerDown(button());
    await pass(1_200);
    expect(sos.sendRideSos).toHaveBeenCalledWith(9, expect.anything());
    expect(sos.sendSos).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'SOS sent' })).toBeInTheDocument();
  });
});

describe('R12 Deep water', () => {
  it('sends the depth and the words of the rider from where they are', async () => {
    setPosition(banani);
    floods.reportFlood.mockResolvedValue({});
    show(<ReportFlood />);
    fireEvent.click(await screen.findByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Choose how deep it is')).toBeInTheDocument();
    expect(floods.reportFlood).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('radio', { name: /^Knee deep/ }));
    fireEvent.change(screen.getByRole('textbox', { name: /Where exactly/ }), { target: { value: 'Under the flyover' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Thank you')).toBeInTheDocument();
    expect(floods.reportFlood.mock.calls[0][0]).toMatchObject({ lat: banani.lat, lng: banani.lng, note: 'Knee deep: Under the flyover' });
  });

  it('has an empty form for the next place when the rider comes back', async () => {
    setPosition(banani);
    floods.reportFlood.mockResolvedValue({});
    const { leave, comeBack } = showKept(<ReportFlood />);
    fireEvent.click(await screen.findByRole('radio', { name: /^Knee deep/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Thank you')).toBeInTheDocument();
    leave();
    comeBack();
    expect(await screen.findByRole('button', { name: 'Send report' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: /^Knee deep/ })).not.toBeChecked();
  });

  it('shows the reports near the pickup when the browser does not say where the rider is', async () => {
    act(() => setTripPlan(selectionOf(uttara, null)));
    show(<ReportFlood />);
    expect(await screen.findByText('No deep water reported near you')).toBeInTheDocument();
    expect(floods.listNearbyFloods.mock.calls[0][0]).toMatchObject({ lat: expect.closeTo(uttara.lat, 2), lng: expect.closeTo(uttara.lng, 2) });
  });

  it('invents no place when it knows none', async () => {
    show(<ReportFlood />);
    expect(await screen.findByText('We do not know where you are')).toBeInTheDocument();
    expect(floods.listNearbyFloods).not.toHaveBeenCalled();
  });
});

describe('R10 Rides going your way', () => {
  const offer = (overrides: Partial<NearbyOffer> = {}): NearbyOffer => ({
    kind: 'RIDE',
    ride_id: 60,
    route_offer_id: null,
    driver_id: 6,
    driver_first_name: 'Jamal',
    driver_rating: 4.7,
    vehicle_type: 'CAR',
    seats_available: 1,
    status: 'IN_PROGRESS',
    distance_km: 1.2,
    expires_at: null,
    ...overrides,
  });

  it('needs a trip first', async () => {
    show(<RidesGoingYourWay />);
    expect(await screen.findByText('Choose where to go first')).toBeInTheDocument();
    expect(trips.listNearbyOffers).not.toHaveBeenCalled();
  });

  it('says so when nobody drives that way', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    show(<RidesGoingYourWay />);
    expect(await screen.findByText('Nobody within 5 km drives your way now')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'No thanks, keep my own ride' })).toHaveAttribute('href', '/rider/choose');
  });

  it('asks a driver for the seat, with this trip', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.listNearbyOffers.mockResolvedValue([offer(), offer({ kind: 'ROUTE_OFFER', ride_id: null, route_offer_id: 22, driver_first_name: 'Rafiq', vehicle_type: 'CNG' })]);
    const asked = { id: 10, ride_id: null, route_offer_id: 22, status: 'PENDING', initiated_by: 'RIDER', expires_at: new Date(Date.now() + 12_000).toISOString() } as JoinRequestView;
    trips.createJoinRequest.mockImplementation(async () => {
      trips.listMyJoinRequests.mockResolvedValue([asked]);
      return asked;
    });
    show(<RidesGoingYourWay />);
    expect(await screen.findByText('Jamal')).toBeInTheDocument();
    expect((await screen.findAllByText('Tk 127.5')).length).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: 'Ask Rafiq to join' }));
    expect(await screen.findByText(/Asked\. Rafiq can answer for another 0:1\d/)).toBeInTheDocument();
    expect(trips.createJoinRequest.mock.calls[0][0]).toMatchObject({ route_offer_id: 22, seats: 1, pickup_lat: banani.lat, dropoff_lat: uttara.lat });
    expect(trips.createJoinRequest.mock.calls[0][0]).not.toHaveProperty('ride_id');
    expect(screen.getByRole('button', { name: 'Ask Jamal to join' })).toBeEnabled();
  });

  it("shows a driver's invite with its buttons, and not as a request of this rider", async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.listNearbyOffers.mockResolvedValue([offer()]);
    trips.listMyJoinRequests.mockResolvedValue([makeInvite()]);
    show(<RidesGoingYourWay />);
    expect(await screen.findByText('Jamal is going your way')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Accept seat/ })).toBeEnabled();
    expect(await screen.findByRole('button', { name: 'Ask Jamal to join' })).toBeEnabled();
    expect(screen.queryByText(/Asked\. Jamal/)).not.toBeInTheDocument();
  });

  it('lets a rider look around while their own request waits, but not once a driver has it', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.listNearbyOffers.mockResolvedValue([offer()]);
    trips.listMyRides.mockResolvedValue(page([makeRequest()]));
    const { unmount } = show(<RidesGoingYourWay />);
    expect(await screen.findByRole('button', { name: 'Ask Jamal to join' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'No thanks, keep my own ride' })).toHaveAttribute('href', '/rider/ride/48');
    unmount();

    trips.listMyRides.mockResolvedValue(page([makeRide()]));
    show(<RidesGoingYourWay />);
    const status = await screen.findByText('You are on ride #48');
    expect(within(status.closest('[role]') as HTMLElement).getByRole('link', { name: 'Open your ride' })).toHaveAttribute('href', '/rider/ride/48');
    expect(screen.queryByRole('button', { name: 'Ask Jamal to join' })).not.toBeInTheDocument();
  });
});
