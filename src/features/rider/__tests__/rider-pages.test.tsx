import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RideView } from '@/features/trips/types';

const {
  listMyRidesMock,
  useRideMock,
  useSessionMock,
  saveEmergencyContactMock,
  saveSafetySettingsMock,
  getMyPaymentsMock,
} = vi.hoisted(() => ({
  listMyRidesMock: vi.fn(),
  useRideMock: vi.fn(),
  useSessionMock: vi.fn(),
  saveEmergencyContactMock: vi.fn(),
  saveSafetySettingsMock: vi.fn(),
  getMyPaymentsMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/rider/safety',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/dynamic', () => ({
  default: () =>
    function MapPlaceholder() {
      return <div>Map</div>;
    },
}));

vi.mock('@/features/identity/hooks', () => ({
  useSession: useSessionMock,
  useLogout: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/features/trips/api', () => ({
  listMyRides: listMyRidesMock,
}));

vi.mock('@/features/trips/hooks', () => ({
  useRide: useRideMock,
  useCreateJoinRequest: () => ({ mutate: vi.fn(), isPending: false }),
  useNearbyOffers: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock('@/features/safety/api', () => ({
  sendRideSos: vi.fn(),
  sendSos: vi.fn(),
}));

vi.mock('../api', () => ({
  reportFloodedRoad: vi.fn(),
  saveEmergencyContact: saveEmergencyContactMock,
  saveSafetySettings: saveSafetySettingsMock,
  getMyPayments: getMyPaymentsMock,
}));

import { OpsRideDetail } from '../components/ops-ride-detail';
import { RiderDashboard } from '../components/rider-dashboard';
import { EmergencyContactForm, RiderSafety } from '../components/rider-safety';
import { RiderPayments } from '../components/rider-payments';
import { NavLinks } from '@/components/layout/area-nav';

function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function makeRide(overrides: Partial<RideView> = {}): RideView {
  return {
    id: 37,
    status: 'COMPLETED',
    vehicle_type: 'CAR',
    is_shared: false,
    seats_total: 3,
    seats_free: 2,
    driver_id: 5,
    vehicle_id: 9,
    cancel_reason: null,
    created_at: '2026-12-10T10:04:00.000Z',
    accepted_at: '2026-12-10T10:05:00.000Z',
    started_at: '2026-12-10T10:11:00.000Z',
    completed_at: '2026-12-10T10:31:00.000Z',
    cancelled_at: null,
    passengers: [
      {
        id: 1,
        rider_id: 3,
        status: 'DROPPED',
        seats: 1,
        origin: 'Gulshan 2',
        destination: 'Motijheel',
        distance_km: 10,
        fare_bdt: 260,
        ceiling_bdt: 357,
      },
    ],
    ...overrides,
  };
}

describe('Rider dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSessionMock.mockReturnValue({
      data: { id: 3, fullName: 'Nadia Chowdhury', role: 'RIDER' },
      isPending: false,
    });
  });

  it('shows totals and both monthly charts from ride history', async () => {
    listMyRidesMock.mockResolvedValue({
      items: [
        makeRide(),
        makeRide({
          id: 38,
          is_shared: true,
          passengers: [
            {
              id: 2,
              rider_id: 3,
              status: 'DROPPED',
              seats: 1,
              origin: 'Banani',
              destination: 'Gulshan 1',
              distance_km: 4,
              fare_bdt: 140,
              ceiling_bdt: 190,
            },
          ],
        }),
      ],
      meta: { page: 1, limit: 100, total: 2 },
    });

    renderWithQuery(<RiderDashboard />);

    expect(await screen.findByRole('heading', { name: 'Rider dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Total rides')).toBeInTheDocument();
    expect(screen.getByText('Completed rides')).toBeInTheDocument();
    expect(screen.getByText('Total spending')).toBeInTheDocument();
    expect(screen.getByText('Average fare')).toBeInTheDocument();
    expect(screen.getByText(/1 shared ride/)).toBeInTheDocument();
    expect(screen.getByText('Rides per month')).toBeInTheDocument();
    expect(screen.getByText('Spending per month')).toBeInTheDocument();
    expect(listMyRidesMock).toHaveBeenCalledWith({ page: 1, limit: 100 });
  });

  it('shows an honest empty state when the rider has no rides', async () => {
    listMyRidesMock.mockResolvedValue({
      items: [],
      meta: { page: 1, limit: 100, total: 0 },
    });

    renderWithQuery(<RiderDashboard />);

    expect(await screen.findByText('No rides yet')).toBeInTheDocument();
    expect(screen.getByText(/monthly rides and spending charts will appear/i)).toBeInTheDocument();
  });

  it('loads later pages when ride history is longer than one page', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => makeRide({ id: index + 1 }));
    listMyRidesMock
      .mockResolvedValueOnce({
        items: firstPage,
        meta: { page: 1, limit: 100, total: 101 },
      })
      .mockResolvedValueOnce({
        items: [makeRide({ id: 101 })],
        meta: { page: 2, limit: 100, total: 101 },
      });

    renderWithQuery(<RiderDashboard />);

    await waitFor(() => expect(listMyRidesMock).toHaveBeenCalledTimes(2));
    expect(screen.getAllByText('101').length).toBeGreaterThan(0);
    expect(listMyRidesMock).toHaveBeenNthCalledWith(1, { page: 1, limit: 100 });
    expect(listMyRidesMock).toHaveBeenNthCalledWith(2, { page: 2, limit: 100 });
  });
});

describe('Ops ride details page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows trip steps, fare breakdown, people and problems', () => {
    useRideMock.mockReturnValue({
      data: makeRide(),
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithQuery(<OpsRideDetail rideId={37} />);

    expect(screen.getByRole('heading', { name: 'Ride 37' })).toBeInTheDocument();
    expect(screen.getByText(/fare was locked at booking/i)).toBeInTheDocument();
    expect(screen.getByText('Trip steps')).toBeInTheDocument();
    expect(screen.getByText('Booked')).toBeInTheDocument();
    expect(screen.getByText('PIN was right')).toBeInTheDocument();
    expect(screen.getByText('Dropped off')).toBeInTheDocument();
    expect(screen.getByText('Base — first 2 km')).toBeInTheDocument();
    expect(screen.getByText('8 km at Tk 25')).toBeInTheDocument();
    expect(screen.getByText('Legal limit')).toBeInTheDocument();
    expect(screen.getByText('Rider paid in cash')).toBeInTheDocument();
    expect(screen.getByText('Below legal limit')).toBeInTheDocument();
    expect(screen.getByText('People')).toBeInTheDocument();
    expect(screen.getByText('No case has been opened for this ride.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open a case/i })).toBeInTheDocument();
  });

  it('shows an error instead of invented ride details when loading fails', () => {
    useRideMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Ride not found'),
    });

    renderWithQuery(<OpsRideDetail rideId={404} />);

    expect(screen.getByText('Could not load Ride 404')).toBeInTheDocument();
    expect(screen.queryByText('Trip steps')).not.toBeInTheDocument();
  });
});

describe('Safety page and emergency contact form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the protection summary and lets each safety switch change', async () => {
    saveSafetySettingsMock.mockResolvedValue({ ok: true });
    renderWithQuery(<RiderSafety />);

    expect(screen.getByRole('heading', { name: 'Safety' })).toBeInTheDocument();
    expect(screen.getByText('You are well protected')).toBeInTheDocument();
    expect(screen.getByText('3 of 4 safety steps done')).toBeInTheDocument();
    expect(screen.getByText('Emergency contacts')).toBeInTheDocument();
    expect(screen.getByText('Salma Hossain')).toBeInTheDocument();
    expect(screen.getByText('1 added')).toBeInTheDocument();
    expect(screen.getByText('Flood and road alerts')).toBeInTheDocument();
    expect(screen.getByText('Help')).toBeInTheDocument();

    const shareSwitch = screen.getByRole('switch', { name: 'Share every trip' });
    expect(shareSwitch).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(shareSwitch);
    expect(shareSwitch).toHaveAttribute('aria-checked', 'false');

    const pinSwitch = screen.getByRole('switch', { name: 'Ask for trip PIN' });
    fireEvent.click(pinSwitch);
    expect(pinSwitch).toHaveAttribute('aria-checked', 'false');
    await waitFor(() => expect(saveSafetySettingsMock).toHaveBeenCalled());
  });

  it('opens and closes the emergency contact form from the Safety row', () => {
    renderWithQuery(<RiderSafety />);

    expect(screen.queryByPlaceholderText('+8801712345678')).not.toBeInTheDocument();

    const row = screen.getByRole('button', { name: /Emergency contacts/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(row);

    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByPlaceholderText('+8801712345678')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save emergency contact' })).toBeInTheDocument();

    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByPlaceholderText('+8801712345678')).not.toBeInTheDocument();
  });

  it('shows inline errors and does not save an invalid emergency contact', async () => {
    renderWithQuery(<EmergencyContactForm initialName="Salma Hossain" onSaved={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText('+8801712345678'), {
      target: { value: '01712345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save emergency contact' }));

    expect(await screen.findByText(/Use a Bangladeshi number/i)).toBeInTheDocument();
    expect(saveEmergencyContactMock).not.toHaveBeenCalled();
  });

  it('saves a valid emergency contact and reports the saved name', async () => {
    const onSaved = vi.fn();
    saveEmergencyContactMock.mockResolvedValue({ ok: true });
    renderWithQuery(<EmergencyContactForm initialName="Salma Hossain" onSaved={onSaved} />);

    fireEvent.change(screen.getByPlaceholderText('+8801712345678'), {
      target: { value: '+8801712345678' },
    });
    fireEvent.change(screen.getByPlaceholderText('Sister, friend, parent'), {
      target: { value: 'Sister' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save emergency contact' }));

    await waitFor(() => expect(saveEmergencyContactMock).toHaveBeenCalledTimes(1));
    expect(saveEmergencyContactMock.mock.calls[0][0]).toEqual({
      name: 'Salma Hossain',
      phone: '+8801712345678',
      relationship: 'Sister',
    });
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('Salma Hossain'));
    expect(await screen.findByText('Emergency contact saved')).toBeInTheDocument();
  });
});

describe('Rider payments page', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('lists payments from the API', async () => {
    getMyPaymentsMock.mockResolvedValue({
      items: [{ id: 1, ride_id: 37, amount_bdt: 260, method: 'CASH', status: 'PAID', created_at: '2026-12-10T10:31:00.000Z' }],
      meta: { page: 1, limit: 10, total: 1 },
    });
    renderWithQuery(<RiderPayments />);
    expect(await screen.findByRole('heading', { name: 'Payments' })).toBeInTheDocument();
    expect(await screen.findByText('Ride 37')).toBeInTheDocument();
    expect(screen.getByText(/Tk 260/)).toBeInTheDocument();
  });
});

describe('Rider nav', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('keeps Account as an inert nav name with no Account page link', () => {
    useSessionMock.mockReturnValue({
      data: { fullName: 'Nadia Rahman', role: 'RIDER' },
      isPending: false,
    });
    renderWithQuery(<NavLinks area="rider" layout="row" pathname="/rider" />);
    expect(screen.getByText('Account')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Account/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Home/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Trips/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Safety/ })).toBeInTheDocument();
  });
});
