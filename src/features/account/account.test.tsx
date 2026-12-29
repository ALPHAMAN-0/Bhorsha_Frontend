import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RideView } from '@/features/trips/types';
import { showKept } from '@/lib/__tests__/kept-page';
import type { MyStrike } from './types';

const { push, replace, reportProblem, listMyStrikes, appealStrike, saveEmergencyContact } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  reportProblem: vi.fn(),
  listMyStrikes: vi.fn(),
  appealStrike: vi.fn(),
  saveEmergencyContact: vi.fn(),
}));

const ride = {
  id: 48,
  status: 'COMPLETED',
  driver_id: 5,
  driver_first_name: 'Karim',
  created_at: '2026-12-24T09:00:00.000Z',
  passengers: [
    { id: 1, rider_id: 3, status: 'DROPPED', seats: 1 },
    { id: 2, rider_id: 4, status: 'DROPPED', seats: 1, rider_first_name: 'Sadia' },
    { id: 3, rider_id: 6, status: 'CANCELLED', seats: 1, rider_first_name: 'Tanvir' },
  ],
} as unknown as RideView;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  useSearchParams: () => new URLSearchParams('ride=48'),
}));
vi.mock('./api', () => ({
  listMyCases: () => Promise.resolve({ items: [], meta: { page: 1, limit: 10, total: 0 } }),
  reportProblem,
  withdrawCase: vi.fn(),
  listMyStrikes,
  appealStrike,
}));
vi.mock('@/features/trips/api', () => ({
  listMyRides: () => Promise.resolve({ items: [ride], meta: { page: 1, limit: 20, total: 1 } }),
}));
vi.mock('@/features/identity/api', () => ({
  fetchSession: () => Promise.resolve({ id: 3, fullName: 'Nadia Rider', phone: '+8801711000003', email: null, role: 'RIDER' }),
  saveEmergencyContact,
  removeEmergencyContact: vi.fn(),
  saveGender: vi.fn(),
  updateUser: vi.fn(),
}));
vi.mock('@/lib/api/client', () => {
  const answers: Record<string, unknown> = {
    '/users/me/suspensions': [],
    '/users/me/emergency-contact': null,
    '/users/me/gender': { gender: null, women_only_sharing: { available: false, eligible: false } },
  };
  return { api: { get: (path: string) => Promise.resolve(answers[path]) }, leaveFor: vi.fn() };
});

import { MyCases, peopleOf } from './components/my-cases';
import { ReportProblemForm } from './components/report-problem-form';
import { MyStrikes } from './components/my-strikes';
import { Profile } from './components/profile';

function show(ui: ReactElement) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('reporting a problem', () => {
  it('offers the other people on the ride, never yourself or someone who cancelled', () => {
    expect(peopleOf(ride, 3)).toEqual([
      { id: 5, label: 'The driver, Karim' },
      { id: 4, label: 'Co-rider Sadia' },
    ]);
    expect(peopleOf(ride, 5).map((person) => person.label)).toEqual(['Your rider, Rider #3', 'Your rider, Sadia']);
  });

  it('redirects a ride-linked reports page to the dedicated report screen', async () => {
    show(<MyCases />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/report-problem?ride=48'));
  });

  it('starts from the selected ride and asks for the amount of an overcharge, which the API needs', async () => {
    reportProblem.mockResolvedValue({ id: 9 });
    show(<ReportProblemForm rideId={48} />);
    fireEvent.change(await screen.findByLabelText(/Tell us more/), { target: { value: ' Asked for more than the fare ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText('Type a number like 120 or 120.50')).toBeInTheDocument();
    expect(reportProblem).not.toHaveBeenCalled();

    await screen.findByLabelText(/Who is it about/);
    fireEvent.change(screen.getByLabelText(/How much too much/), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/account/cases/9'));
    expect(reportProblem.mock.calls[0][0]).toEqual({
      type: 'OVERCHARGE',
      description: 'Asked for more than the fare',
      rideId: 48,
      subjectId: 5,
      amountClaimedTk: 40,
    });
  });

  it('has an empty form again after a report was sent and the page was left', async () => {
    reportProblem.mockResolvedValue({ id: 9 });
    const { leave, comeBack } = showKept(<ReportProblemForm rideId={48} />);
    fireEvent.change(await screen.findByLabelText(/How much too much/), { target: { value: '40' } });
    leave();
    comeBack();
    // Not sent yet, so nothing is lost.
    expect(screen.getByLabelText(/How much too much/)).toHaveValue('40');

    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/account/cases/9'));
    expect(screen.getByRole('button', { name: 'Send report' })).toBeDisabled();
    leave();
    comeBack();
    expect(screen.getByRole('button', { name: 'Send report' })).toBeEnabled();
    expect(screen.getByLabelText(/How much too much/)).toHaveValue('');
  });

  it('drops the amount for another kind of problem and points to 999 for safety', async () => {
    reportProblem.mockResolvedValue({ id: 9 });
    show(<ReportProblemForm rideId={48} />);
    fireEvent.change(await screen.findByLabelText(/How much too much/), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Unsafe driving' }));
    expect(screen.queryByLabelText(/How much too much/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '999' })).toHaveAttribute('href', 'tel:999');
    fireEvent.change(await screen.findByLabelText(/Who is it about/), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(reportProblem).toHaveBeenCalled());
    // Without a text of their own, the report says what they chose.
    expect(reportProblem.mock.calls[0][0]).toEqual({ type: 'SAFETY', description: 'Unsafe driving', rideId: 48, subjectId: 4 });
  });
});

describe('strikes', () => {
  const strike: MyStrike = {
    id: 2,
    user_id: 3,
    case_id: 1,
    reason: 'Rude to the driver',
    status: 'ACTIVE',
    issued_at: '2026-12-20T09:00:00.000Z',
    expires_at: '2027-03-20T09:00:00.000Z',
    revoked_at: null,
    appeal: null,
  };

  it('sends one appeal, then shows it waiting instead of the button', async () => {
    listMyStrikes.mockResolvedValue({ items: [strike], meta: { page: 1, limit: 10, total: 1 } });
    show(<MyStrikes />);
    fireEvent.click(await screen.findByRole('button', { name: 'Appeal this strike' }));
    fireEvent.change(screen.getByLabelText(/Why is this strike wrong/), { target: { value: 'It was not me' } });
    listMyStrikes.mockResolvedValue({
      items: [{ ...strike, appeal: { id: 1, status: 'PENDING', statement: 'It was not me', decision_reason: null, created_at: '', decided_at: null } }],
      meta: { page: 1, limit: 10, total: 1 },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send appeal' }));
    expect(await screen.findByText('Waiting for a decision')).toBeInTheDocument();
    expect(appealStrike).toHaveBeenCalledWith(2, 'It was not me');
    expect(screen.queryByRole('button', { name: 'Appeal this strike' })).not.toBeInTheDocument();
  });

  it('offers no appeal for a strike that no longer counts', async () => {
    listMyStrikes.mockResolvedValue({ items: [{ ...strike, status: 'OVERTURNED' }], meta: { page: 1, limit: 10, total: 1 } });
    show(<MyStrikes />);
    expect(await screen.findByText('Rude to the driver')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Appeal this strike' })).not.toBeInTheDocument();
  });
});

describe('emergency contact', () => {
  it('warns while there is none, checks the number and saves it in the form the API wants', async () => {
    saveEmergencyContact.mockResolvedValue({ name: 'Ayesha', phone: '+8801812345678', relation: null });
    show(<Profile />);
    expect(await screen.findByText(/Nobody gets a text message when you press SOS/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Their name/), { target: { value: 'Ayesha' } });
    fireEvent.change(screen.getByLabelText(/Their phone number/), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    expect(await screen.findByText(/Type a mobile number like/)).toBeInTheDocument();
    expect(saveEmergencyContact).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Their phone number/), { target: { value: '01812 345678' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    await waitFor(() => expect(saveEmergencyContact.mock.calls[0][0]).toEqual({ name: 'Ayesha', phone: '+8801812345678' }));
  });
});
