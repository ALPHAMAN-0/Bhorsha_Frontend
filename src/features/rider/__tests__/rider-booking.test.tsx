import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FloodReport } from '@/features/flood/types';
import { makeFinished, makeQuote, makeRequest, makeRide, makeSeat } from '@/features/trips/__tests__/make-ride';
import { selectionOf } from '@/features/trips/selection';
import type { QuoteInput } from '@/features/trips/types';
import { showKept } from '@/lib/__tests__/kept-page';
import { ApiError } from '@/lib/api/errors';

const { push, womenOnly, trips, floods } = vi.hoisted(() => ({
  push: vi.fn(),
  womenOnly: { available: false, eligible: false },
  trips: { getQuote: vi.fn(), createRide: vi.fn(), listMyRides: vi.fn(), listMyJoinRequests: vi.fn() },
  floods: { listNearbyFloods: vi.fn(), listActiveZones: vi.fn() },
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/rider' }));
vi.mock('@/features/trips/api', () => trips);
vi.mock('@/features/flood/api', () => floods);
vi.mock('@/features/identity/hooks', () => ({
  useSession: () => ({ data: { id: 3, fullName: 'Nusrat Jahan', role: 'RIDER' }, isPending: false }),
  useGender: () => ({ data: { gender: null, women_only_sharing: womenOnly } }),
}));
// No test may ask the free place search or load a map.
vi.mock('@/features/trips/geocoding', async (original) => ({
  ...(await original<typeof import('@/features/trips/geocoding')>()),
  searchPlaces: async () => [],
  reverseGeocode: async () => 'A street in Dhaka',
}));
vi.mock('@/features/trips/components/dhaka-map', () => ({
  DhakaMap: ({ onPickPoint, onRoute }: { onPickPoint?: (at: { lat: number; lng: number }) => void; onRoute?: (route: { distanceKm: number; durationMin: number }) => void }) => (
    <div aria-label="Map">
      <button type="button" onClick={() => onPickPoint?.({ lat: 23.8069, lng: 90.3687 })}>
        Tap the map
      </button>
      <button type="button" onClick={() => onRoute?.({ distanceKm: 12.4, durationMin: 38 })}>
        Road found
      </button>
    </div>
  ),
}));

import { ChooseRide } from '../components/choose-ride';
import { RiderHome } from '../components/rider-home';
import { clearTripPlan, setTripPlan } from '../trip-plan';

const banani = { label: 'Banani', lat: 23.794, lng: 90.4043 };
const uttara = { label: 'Uttara Sector 7', lat: 23.8728, lng: 90.3984 };

function show(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const page = <T,>(items: T[]) => ({ items, meta: { page: 1, limit: 10, total: items.length } });

async function choosePlace(field: string, typed: string, option: RegExp) {
  const input = await screen.findByRole('combobox', { name: field });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: typed } });
  fireEvent.mouseDown(await screen.findByRole('button', { name: option }));
}

beforeEach(() => {
  vi.clearAllMocks();
  act(() => clearTripPlan());
  Object.assign(womenOnly, { available: false, eligible: false });
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
  trips.listMyRides.mockResolvedValue(page([]));
  trips.listMyJoinRequests.mockResolvedValue([]);
  trips.getQuote.mockImplementation(async ({ vehicle_type, is_shared }: QuoteInput) => makeQuote({ vehicle_type, is_shared }));
  floods.listNearbyFloods.mockResolvedValue([]);
  floods.listActiveZones.mockResolvedValue([]);
});

describe('R04 Home', () => {
  it('takes the two places and opens the prices', async () => {
    show(<RiderHome />);
    expect(await screen.findByRole('heading', { name: /, Nusrat$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Choose ride/ })).toBeDisabled();

    await choosePlace('Where are you?', 'Banani', /^Banani/);
    expect(screen.queryByRole('combobox', { name: 'Where are you?' })).not.toBeInTheDocument();
    await choosePlace('Where to?', 'Uttara', /Uttara Sector 7/);
    const next = await screen.findByRole('link', { name: /Choose ride · 8\.8 km/ });
    expect(next).toHaveAttribute('href', '/rider/choose');

    // The map knows the road by now, which is longer than the straight line.
    fireEvent.click(screen.getByRole('button', { name: 'Road found' }));
    expect(await screen.findByRole('link', { name: /Choose ride · 12 km/ })).toBeInTheDocument();
  });

  it('takes a place where the rider has been before', async () => {
    trips.listMyRides.mockResolvedValue(page([makeFinished()]));
    act(() => setTripPlan(selectionOf(banani, null)));
    show(<RiderHome />);
    fireEvent.click(await screen.findByRole('button', { name: /^Gulshan 1 Circle/ }));
    expect(await screen.findByRole('link', { name: /Choose ride/ })).toBeInTheDocument();
  });

  it('does not offer a ride to the place where the rider is', async () => {
    act(() => setTripPlan(selectionOf(banani, { ...banani })));
    show(<RiderHome />);
    expect(await screen.findByText(/Pickup and drop-off are the same place/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Choose ride/ })).toBeDisabled();
  });

  it('shows the ride that is on instead of a new booking', async () => {
    trips.listMyRides.mockResolvedValue(page([makeRide(), makeFinished({ id: 40 })]));
    show(<RiderHome />);
    expect(await screen.findByText('Karim is on the way')).toBeInTheDocument();
    expect(screen.getByText(/DHAKA-METRO-GA-11-2233/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open your ride/ })).toHaveAttribute('href', '/rider/ride/48');
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('warns of deep water only when somebody has reported it', async () => {
    act(() => setTripPlan(selectionOf(banani, null)));
    const { unmount } = show(<RiderHome />);
    await waitFor(() => expect(floods.listNearbyFloods).toHaveBeenCalled());
    expect(screen.queryByText(/Deep water/)).not.toBeInTheDocument();
    unmount();

    const report: Partial<FloodReport> = { id: 1, note: 'Knee deep: under the flyover', confirmed: true, confirmations: 3, confirmations_needed: 3, created_at: new Date().toISOString() };
    floods.listNearbyFloods.mockResolvedValue([report]);
    show(<RiderHome />);
    expect(await screen.findByText('Deep water near your pickup')).toBeInTheDocument();
    expect(screen.getByText(/Knee deep: under the flyover/)).toHaveTextContent('Bikes are not sent through it.');
  });

  it("answers a driver's invite and opens that ride", async () => {
    const respond = { id: 91, ride_id: 60, status: 'ACCEPTED' };
    Object.assign(trips, { acceptJoinRequest: vi.fn().mockResolvedValue(respond), declineJoinRequest: vi.fn() });
    trips.listMyJoinRequests.mockResolvedValue([
      {
        id: 91,
        ride_id: 60,
        route_offer_id: null,
        rider_id: 3,
        driver_id: 5,
        driver_first_name: 'Karim',
        initiated_by: 'DRIVER',
        seats: 1,
        pickup: banani,
        drop: uttara,
        distance_km: 8.8,
        quoted_fare_bdt: 160,
        ceiling_bdt: 300,
        status: 'PENDING',
        expires_at: new Date(Date.now() + 50_000).toISOString(),
        decided_at: null,
        created_at: new Date().toISOString(),
      },
    ]);
    show(<RiderHome />);
    fireEvent.click(await screen.findByRole('button', { name: /Accept seat/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/rider/ride/60'));
  });
});

describe('R05 Choose a ride', () => {
  const book = () => screen.getByRole('button', { name: /^Book / });

  it('asks for the places first', async () => {
    show(<ChooseRide />);
    expect(await screen.findByText('Choose where to go first')).toBeInTheDocument();
    expect(trips.getQuote).not.toHaveBeenCalled();
  });

  it('books what was chosen, at the price that was shown, and opens the ride', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.createRide.mockResolvedValue(makeRequest({ id: 77 }));
    show(<ChooseRide />);

    expect(await screen.findByRole('button', { name: 'Book Solo · Tk 170' })).toBeEnabled();
    fireEvent.click(screen.getByRole('radio', { name: /^Shared/ }));
    expect(await screen.findByRole('button', { name: 'Book Shared · Tk 127.5' })).toBeEnabled();
    expect(trips.getQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ origin_lat: banani.lat, origin_lng: banani.lng, dest_lat: uttara.lat, dest_lng: uttara.lng }),
    );

    fireEvent.click(book());
    await waitFor(() => expect(push).toHaveBeenCalledWith('/rider/ride/77'));
    expect(trips.createRide).toHaveBeenCalledTimes(1);
    expect(trips.createRide.mock.calls[0][0]).toMatchObject({
      origin: 'Banani',
      destination: 'Uttara Sector 7',
      vehicle_type: 'CAR',
      is_shared: true,
      women_only: false,
      distance_km: expect.closeTo(8.8, 1),
    });
  });

  it('books once: not again while the ride opens, nor for who comes back from it', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.createRide.mockImplementation(async () => {
      const ride = makeRequest({ id: 77 });
      trips.listMyRides.mockResolvedValue(page([ride]));
      return ride;
    });
    const { leave, comeBack } = showKept(<ChooseRide />);
    fireEvent.click(await screen.findByRole('button', { name: 'Book Solo · Tk 170' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/rider/ride/77'));
    expect(book()).toBeDisabled();

    leave();
    comeBack();
    expect(await screen.findByText('You already have a ride')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Book / })).not.toBeInTheDocument();
    expect(trips.createRide).toHaveBeenCalledTimes(1);
  });

  it('does not share a bike', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    show(<ChooseRide />);
    fireEvent.click(await screen.findByRole('radio', { name: /^Shared/ }));
    fireEvent.click(screen.getByRole('radio', { name: /^Bike/ }));
    expect(screen.queryByRole('radio', { name: /^Shared/ })).not.toBeInTheDocument();
    expect(screen.getByText('A bike takes one person, so it cannot be shared.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Book Solo · Tk 170' })).toBeEnabled();
  });

  it('says when prices are higher, and does not offer a vehicle that the way bars', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.getQuote.mockImplementation(async ({ vehicle_type, is_shared }: QuoteInput) =>
      makeQuote({ vehicle_type, is_shared, surge_multiplier: 1.3, surge_label: 'High demand: fares are 1.3x right now', blocked: { BIKE: 'Deep water reported on this route' } }),
    );
    show(<ChooseRide />);
    expect(await screen.findByText('High demand: fares are 1.3x right now')).toBeInTheDocument();
    expect(screen.getByText(/Bike is not offered now: Deep water reported on this route/)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^Bike/ })).toBeDisabled();
  });

  it('offers women-only rides to women, where the API has them', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    Object.assign(womenOnly, { available: true, eligible: false });
    const { unmount } = show(<ChooseRide />);
    await screen.findByRole('radio', { name: /^Shared/ });
    expect(screen.queryByRole('radio', { name: /^Women only/ })).not.toBeInTheDocument();
    unmount();

    Object.assign(womenOnly, { eligible: true });
    trips.createRide.mockResolvedValue(makeRequest({ id: 78 }));
    show(<ChooseRide />);
    fireEvent.click(await screen.findByRole('radio', { name: /^Women only/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Book Women only · Tk 127.5' }));
    await waitFor(() => expect(trips.createRide).toHaveBeenCalledTimes(1));
    expect(trips.createRide.mock.calls[0][0]).toMatchObject({ is_shared: true, women_only: true });
  });

  it('keeps the page and says why when the API refuses', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.createRide.mockRejectedValue(new ApiError(409, 'CONFLICT', 'You already have a ride on the way', null));
    show(<ChooseRide />);
    fireEvent.click(await screen.findByRole('button', { name: 'Book Solo · Tk 170' }));
    expect(await screen.findByText('You already have a ride on the way')).toBeInTheDocument();
    expect(book()).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });

  it('does not book a second ride', async () => {
    act(() => setTripPlan(selectionOf(banani, uttara)));
    trips.listMyRides.mockResolvedValue(page([makeRide({ is_shared: true, passengers: [makeSeat({ id: 9, rider_id: 4 }), makeSeat()] })]));
    show(<ChooseRide />);
    const card = (await screen.findByText('You already have a ride')).closest('div') as HTMLElement;
    expect(within(card).getByRole('link', { name: 'Open your ride' })).toHaveAttribute('href', '/rider/ride/48');
  });
});
