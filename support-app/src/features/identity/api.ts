import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { forgetToken, keepAlive, rememberToken, tryRenew } from '@/lib/api/keep-alive';
import type {
  CreateStaffInput,
  DriverFilters,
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
  Suspension,
  SessionUser,
  UpdateUserInput,
  User,
  UserFilters,
  VerifyDriverInput,
} from './types';

// ---- This app's session (app/api/session/route.ts) ----

async function readSession(): Promise<SessionUser | null> {
  const response = await fetch('/api/session', { cache: 'no-store' });
  const json = (await response.json().catch(() => null)) as { user?: SessionUser | null } | null;
  return json?.user ?? null;
}

export async function fetchSession(): Promise<SessionUser | null> {
  await keepAlive();
  return (await readSession()) ?? ((await tryRenew()) ? readSession() : null);
}

export async function login(input: LoginInput): Promise<{ user: SessionUser; home: string }> {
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
  await keepAlive().catch(() => undefined);
  await fetch('/api/session', { method: 'DELETE' });
  forgetToken();
}

// ---- Backend: auth, users and driver verification ----

/** Texts a 6-digit code to the phone (one a minute). */
export const requestOtp = (phone: string, purpose: OtpPurpose) => api.post<OtpSent>('/auth/otp', { phone, purpose });
export const register = (input: RegisterInput) => api.post<RegisteredUser>('/auth/register', input);
/** Sets a new password; every device of the account is logged out. */
export const resetPassword = (input: ResetPasswordInput) => api.post<{ message: string }>('/auth/password/reset', input);

export const getEmergencyContact = () => api.get<EmergencyContact | null>('/users/me/emergency-contact');
export const saveEmergencyContact = (input: EmergencyContactInput) =>
  api.put<EmergencyContact>('/users/me/emergency-contact', input);
export const getGender = () => api.get<GenderView>('/users/me/gender');
export const saveGender = (gender: Gender | null) => api.put<GenderView>('/users/me/gender', { gender });
export const listMySuspensions = () => api.get<Suspension[]>('/users/me/suspensions');
export const removeEmergencyContact = () => api.delete<{ removed: boolean }>('/users/me/emergency-contact');

export const listUsers = (filters: UserFilters) => api.page<User>('/users', filters);
export const getUser = (id: number) => api.get<User>(`/users/${id}`);
export const createStaff = (input: CreateStaffInput) => api.post<User>('/users', input);
export const updateUser = (id: number, input: UpdateUserInput) => api.patch<User>(`/users/${id}`, input);
/** Deactivates; users are never deleted. Answers 204. */
export const deactivateUser = (id: number) => api.delete(`/users/${id}`);

export const listDrivers = (filters: DriverFilters) => api.page<DriverReview>('/drivers', filters);
export const verifyDriver = (id: number, input: VerifyDriverInput) =>
  api.patch<DriverReview>(`/drivers/${id}/verify`, input);
