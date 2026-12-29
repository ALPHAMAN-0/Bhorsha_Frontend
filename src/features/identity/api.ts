import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { forgetToken, keepAlive, rememberToken, tryRenew } from '@/lib/api/keep-alive';
import { whenAwake } from '@/lib/api/wake';
import type {
  CreateStaffInput,
  DriverReview,
  EmergencyContact,
  EmergencyContactInput,
  Gender,
  GenderView,
  LoginInput,
  OtpPurpose,
  OtpSent,
  RegisteredUser,
  RegisterInput,
  ResetPasswordInput,
  SessionUser,
  UpdateUserInput,
  User,
  VerifyDriverInput,
} from './types';

// ---- This app's session (app/api/session/route.ts) ----

async function readSession(): Promise<SessionUser | null> {
  const response = await fetch('/api/session', { cache: 'no-store' });
  const json = (await response.json().catch(() => null)) as { user?: SessionUser | null } | null;
  return json?.user ?? null;
}

export const fetchSession = (): Promise<SessionUser | null> =>
  whenAwake(async () => {
    await keepAlive();
    return (await readSession()) ?? ((await tryRenew()) ? readSession() : null);
  });

export const login = (input: LoginInput) => whenAwake(() => sendLogin(input));

async function sendLogin(input: LoginInput): Promise<{ user: SessionUser; home: string }> {
  const response = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      json?.error?.code ?? 'LOGIN_FAILED',
      json?.error?.message ?? 'Login failed',
      json?.error?.details ?? null,
      json?.meta?.requestId,
    );
  }
  rememberToken(json.expiresInSeconds);
  return json;
}

export async function logout(): Promise<void> {
  // Ending the session at the API needs a token that still works; without one the cookies still go.
  await keepAlive(true).catch(() => undefined);
  await fetch('/api/session', { method: 'DELETE' });
  forgetToken();
}

// ---- Backend: auth, users and driver verification ----

// The first call of a visitor often meets a sleeping API, so these wait for it like a login.
/** Texts a 6-digit code to the phone (one a minute). */
export const requestOtp = (phone: string, purpose: OtpPurpose) => whenAwake(() => api.post<OtpSent>('/auth/otp', { phone, purpose }));
export const register = (input: RegisterInput) => whenAwake(() => api.post<RegisteredUser>('/auth/register', input));
/** Sets a new password; every device of the account is logged out. */
export const resetPassword = (input: ResetPasswordInput) =>
  whenAwake(() => api.post<{ message: string }>('/auth/password/reset', input));

export const saveEmergencyContact = (input: EmergencyContactInput) =>
  api.put<EmergencyContact>('/users/me/emergency-contact', input);
export const saveGender = (gender: Gender | null) => api.put<GenderView>('/users/me/gender', { gender });
export const removeEmergencyContact = () => api.delete<{ removed: boolean }>('/users/me/emergency-contact');

export const createStaff = (input: CreateStaffInput) => api.post<User>('/users', input);
export const updateUser = (id: number, input: UpdateUserInput) => api.patch<User>(`/users/${id}`, input);

export const verifyDriver = (id: number, input: VerifyDriverInput) =>
  api.patch<DriverReview>(`/drivers/${id}/verify`, input);
