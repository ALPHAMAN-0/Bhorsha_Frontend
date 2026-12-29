/**
 * Mirrors the backend's identity module (bhorsha/src/modules/identity):
 * register, login, users and driver verification.
 */
import type { Availability, Verification } from '@/features/fleet/types';
import type { Role } from '@/lib/auth/roles';

export type { SessionUser } from '@/lib/auth/cookies';
export type { Role };

/** PublicUser (identity/user-response.ts). The password hash is never sent. */
export interface User {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  role: Role;
  isActive: boolean;
  suspendedUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The largest lengths of the DTOs. The inputs stop there. */
export const MAX = { fullName: 100, email: 254, licenceNo: 30, contactName: 100, relation: 40 } as const;

/** What a texted code is for (POST /auth/otp). */
export type OtpPurpose = 'SIGN_UP' | 'PASSWORD_RESET';

/** The same answer whether or not the phone has an account, so nobody can look phones up. */
export interface OtpSent {
  /** The phone with its middle hidden. */
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

export type RegisterInput = {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  role: 'RIDER' | 'DRIVER';
  licenceNo?: string;
  /** The 6-digit code texted to the phone. */
  otp: string;
};

export type ResetPasswordInput = { phone: string; otp: string; newPassword: string };

/** The person an SOS alerts (GET /users/me/emergency-contact). */
export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string | null;
}

export type EmergencyContactInput = { name: string; phone: string; relation?: string };

export interface RegisteredUser extends User {
  driverProfile: { licenceNo: string; verification: Verification; status: Availability } | null;
}

export type LoginInput = { phone: string; password: string };

export type CreateStaffInput = {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  role: 'ADMIN' | 'SUPPORT';
};

/** PATCH /users/{id}. The owner may change name and email; role, isActive and suspendedUntil are Admin only. */
export type UpdateUserInput = {
  fullName?: string;
  email?: string | null;
  role?: Role;
  isActive?: boolean;
  suspendedUntil?: string | null;
};

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export type UserFilters = { page: number; limit: number; role?: Role; status?: UserStatus };

/** A driver under review (GET /drivers, PATCH /drivers/{id}/verify). */
export interface DriverReview {
  userId: number;
  licenceNo: string;
  verification: Verification;
  status: Availability;
  rejectionReason: string | null;
  reviewedBy: number | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export type DriverFilters = { page: number; limit: number; verification?: Verification };

export type VerifyDriverInput = { verification: 'VERIFIED' | 'REJECTED'; rejectionReason?: string };

/** The status a user is in, the way GET /users filters it. */
export function userStatus(user: Pick<User, 'isActive' | 'suspendedUntil'>, now = Date.now()): UserStatus {
  if (!user.isActive) return 'DEACTIVATED';
  if (user.suspendedUntil && new Date(user.suspendedUntil).getTime() > now) return 'SUSPENDED';
  return 'ACTIVE';
}

export type Gender = 'FEMALE' | 'MALE' | 'OTHER';

/** GET /users/me/gender. Only used for women-only sharing, never shown to anyone. */
export interface GenderView {
  gender: Gender | null;
  women_only_sharing: { available: boolean; eligible: boolean };
}

/** What three strikes led to (GET /users/me/suspensions and GET /users/:id/suspensions). */
export interface Suspension {
  id: number;
  userId: number;
  reason: string;
  strikeCount: number;
  startsAt: string;
  endsAt: string;
  liftedAt: string | null;
  liftedReason: string | null;
  active: boolean;
  strikeIds: number[];
}
