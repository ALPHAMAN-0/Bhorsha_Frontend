import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';

const { replace, leaveFor, api, address } = vi.hoisted(() => ({
  replace: vi.fn(),
  leaveFor: vi.fn(),
  api: { login: vi.fn(), register: vi.fn(), requestOtp: vi.fn(), resetPassword: vi.fn(), fetchSession: vi.fn(), logout: vi.fn() },
  address: { search: '' },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(address.search),
}));
vi.mock('./api', () => api);
vi.mock('@/lib/api/client', () => ({ leaveFor }));

import { LoginForm } from './components/login-form';
import { RegisterForm } from './components/register-form';
import { ResetPasswordForm } from './components/reset-password-form';

const show = (ui: ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const describedAs = (label: string | RegExp, text: string) => waitFor(() => expect(screen.getByLabelText(label)).toHaveAccessibleDescription(text));

const CODE = 'Code from the text message';
const SENT = { sentTo: '+88017****678', expiresInSeconds: 300, resendAfterSeconds: 60 };

function goTo(search: string) {
  address.search = search;
  window.history.replaceState(null, '', `/login${search}`);
}

beforeEach(() => {
  vi.resetAllMocks();
  goTo('');
  api.fetchSession.mockResolvedValue(null);
  api.requestOtp.mockResolvedValue(SENT);
});

describe('the login', () => {
  it('asks for both fields before it calls the API', async () => {
    show(<LoginForm />);
    press('Log in');
    await describedAs('Phone number', 'Type a mobile number like 1712 345 678');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Type your password');
    expect(api.login).not.toHaveBeenCalled();
  });

  it('sends the phone in the form of the API and goes to the home of the role', async () => {
    api.login.mockResolvedValue({ user: { id: 3 }, home: '/rider' });
    show(<LoginForm />);
    type('Phone number', '01711-000003');
    type('Password', 'secret 12');
    press('Log in');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/rider'));
    expect(api.login.mock.calls[0][0]).toEqual({ phone: '+8801711000003', password: 'secret 12' });
  });

  it.each([
    ['?next=%2Fops%2Fcases%2F7', '/ops/cases/7'],
    ['?next=https%3A%2F%2Fevil.example', '/ops'],
    ['?next=%2F%09%2Fevil.example', '/ops'],
  ])('goes back to the page that was asked for, but only on this site: %s', async (search, target) => {
    goTo(search);
    api.login.mockResolvedValue({ user: { id: 1 }, home: '/ops' });
    show(<LoginForm staff />);
    type('Phone number', '1700 000 001');
    type('Password', 'secret 12');
    press('Sign in');
    await waitFor(() => expect(replace).toHaveBeenCalledWith(target));
  });

  it('says why it was refused, and that a login has ended', async () => {
    goTo('?reason=expired');
    api.login.mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Wrong phone or password'));
    show(<LoginForm />);
    expect(screen.getByText('Your login has ended')).toBeInTheDocument();
    type('Phone number', '1711 000 003');
    type('Password', 'wrong');
    press('Log in');
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong phone or password');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });
});

describe('sign-up', () => {
  const fillIn = () => {
    type('Full name', ' Nadia Ahmed ');
    type('Phone number', '1712345678');
    type('Password', 'secret 12');
  };

  it('sends the code only when the details are right, then makes the account and logs in', async () => {
    api.register.mockResolvedValue({ id: 40 });
    api.login.mockResolvedValue({ user: { id: 40 }, home: '/rider' });
    show(<RegisterForm />);
    press('Send me a code');
    await describedAs('Full name', 'Type the full name');
    expect(api.requestOtp).not.toHaveBeenCalled();

    fillIn();
    press('Send me a code');
    expect(await screen.findByText('We sent it by SMS to +880 1712 345 678')).toBeInTheDocument();
    expect(api.requestOtp).toHaveBeenCalledWith('+8801712345678', 'SIGN_UP');
    expect(screen.getByText(/Send again in/)).toBeInTheDocument();

    type(CODE, '48a2');
    press('Continue');
    await describedAs(CODE, 'Type all 6 digits of the code');
    type(CODE, '482 1590');
    press('Continue');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/rider'));
    // No licence number: the API refuses a rider who sends one.
    expect(api.register.mock.calls[0][0]).toEqual({ fullName: 'Nadia Ahmed', phone: '+8801712345678', password: 'secret 12', role: 'RIDER', otp: '482159' });
  });

  it('shows a wrong code under the boxes, and a phone that is taken beside the phone', async () => {
    show(<RegisterForm />);
    fillIn();
    press('Send me a code');
    await screen.findByLabelText(CODE);
    api.register.mockRejectedValueOnce(new ApiError(400, 'OTP_INVALID', 'Wrong code: 4 tries left'));
    type(CODE, '111111');
    press('Continue');
    await describedAs(CODE, 'Wrong code: 4 tries left');

    api.register.mockRejectedValueOnce(new ApiError(409, 'CONFLICT', 'Phone number is already registered'));
    press('Continue');
    await describedAs('Phone number', 'Phone number is already registered');
    // What was typed is still there.
    expect(screen.getByLabelText('Full name')).toHaveValue(' Nadia Ahmed ');
  });

  it('asks a driver for the licence number', async () => {
    show(<RegisterForm role="DRIVER" />);
    fillIn();
    press('Send me a code');
    await describedAs('Driving licence number', 'Type your licence number');
    type('Driving licence number', 'dk0123456l0001');
    press('Send me a code');
    type(await screen.findByLabelText(CODE).then(() => CODE), '482159');
    api.register.mockResolvedValue({ id: 41 });
    press('Continue');
    await waitFor(() => expect(api.register).toHaveBeenCalled());
    expect(api.register.mock.calls[0][0]).toMatchObject({ role: 'DRIVER', licenceNo: 'DK0123456L0001' });
  });

  it('waits when the API asks for it', async () => {
    api.requestOtp.mockRejectedValue(new ApiError(429, 'OTP_WAIT', 'Wait before asking for a new code', { retryAfterSeconds: 42 }));
    show(<RegisterForm />);
    fillIn();
    press('Send me a code');
    expect(await screen.findByRole('alert')).toHaveTextContent('Wait before asking for a new code');
    expect(screen.getByRole('button', { name: /Send me a code in 4\d s/ })).toBeDisabled();
    // The wait is for that number. A typing mistake does not cost a minute.
    type('Phone number', '1812 345 678');
    expect(screen.getByRole('button', { name: 'Send me a code' })).toBeEnabled();
    type('Phone number', '01712-345678');
    expect(screen.getByRole('button', { name: /Send me a code in 4\d s/ })).toBeDisabled();
  });
});

describe('a new password', () => {
  it('goes to the phone of the account, with the number of a logged-in user filled in', async () => {
    api.fetchSession.mockResolvedValue({ id: 3, fullName: 'Nadia', phone: '+8801711000003', email: null, role: 'RIDER' });
    api.resetPassword.mockResolvedValue(undefined);
    show(<ResetPasswordForm />);
    await waitFor(() => expect(screen.getByLabelText('Phone number')).toHaveValue('1711 000 003'));
    press('Send me a code');
    type(await screen.findByLabelText(CODE).then(() => CODE), '482159');
    type('New password', 'short');
    press('Save the new password');
    await describedAs('New password', 'Use at least 8 letters or numbers');
    expect(api.resetPassword).not.toHaveBeenCalled();
    type('New password', 'longer secret');
    press('Save the new password');
    expect(await screen.findByText('Password changed')).toBeInTheDocument();
    expect(api.resetPassword.mock.calls[0][0]).toEqual({ phone: '+8801711000003', otp: '482159', newPassword: 'longer secret' });

    // The cookies of the ended login go first: with them, the login page would send the user on to their home.
    press('Log in');
    await waitFor(() => expect(leaveFor).toHaveBeenCalledWith('/login'));
    expect(api.logout).toHaveBeenCalledOnce();
  });
});
