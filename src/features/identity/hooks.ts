import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useHydrated } from '@/components/ui/use-hydrated';
import { clearTripPlan } from '@/features/rider/trip-plan';
import { leaveFor } from '@/lib/api/client';
import { SESSION_KEY } from '@/lib/api/read';
import { useRead } from '@/lib/api/use-read';
import { HOME_BY_ROLE, loginPageFor } from '@/lib/auth/roles';
import {
  createStaff,
  fetchSession,
  login,
  logout,
  register,
  removeEmergencyContact,
  requestOtp,
  resetPassword,
  saveEmergencyContact,
  saveGender,
  updateUser,
  verifyDriver,
} from './api';
import { emergencyContactRead, genderRead, mySuspensionsRead } from './reads';
import type { EmergencyContactInput, OtpPurpose, SessionUser, UpdateUserInput, VerifyDriverInput } from './types';

export const identityKeys = {
  session: SESSION_KEY,
  users: ['users'] as const,
  user: (id: number) => ['users', id] as const,
  drivers: ['drivers'] as const,
};

/**
 * Who is logged in, from this app's session cookie. Every page's header reads it first, so the rest of
 * the page starts as if it were still loading (see useHydrated).
 */
export function useSession() {
  const hydrated = useHydrated();
  const { data, isPending, error, refetch } = useQuery({ queryKey: identityKeys.session, queryFn: fetchSession, staleTime: 5 * 60_000 });
  return hydrated ? { data, isPending, error, refetch } : { data: undefined, isPending: true, error: null, refetch };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: ({ user }) => {
      queryClient.clear();
      queryClient.setQueryData(identityKeys.session, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearTripPlan();
      const user = queryClient.getQueryData<SessionUser>(identityKeys.session);
      leaveFor(user ? loginPageFor(HOME_BY_ROLE[user.role]) : '/login');
    },
  });
}

export function useRequestOtp() {
  return useMutation({
    mutationFn: ({ phone, purpose }: { phone: string; purpose: OtpPurpose }) => requestOtp(phone, purpose),
  });
}

export function useRegister() {
  return useMutation({ mutationFn: register });
}

export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword });
}

export const useEmergencyContact = () => useRead(emergencyContactRead);

export const useGender = () => useRead(genderRead, { staleTime: 5 * 60_000 });

export function useSaveGender() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveGender,
    onSuccess: (view) => queryClient.setQueryData(genderRead.queryKey, view),
  });
}

export const useMySuspensions = () => useRead(mySuspensionsRead);

/** Saves the contact, or removes it when called with null. */
export function useSaveEmergencyContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: EmergencyContactInput | null) => {
      if (input) return saveEmergencyContact(input);
      await removeEmergencyContact();
      return null;
    },
    onSuccess: (contact) => queryClient.setQueryData(emergencyContactRead.queryKey, contact),
  });
}

export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createStaff,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: identityKeys.users }),
  });
}

export function useUpdateUser(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUserInput) => updateUser(id, input),
    onSuccess: (user) => {
      queryClient.setQueryData(identityKeys.user(id), user);
      void queryClient.invalidateQueries({ queryKey: identityKeys.users });
      // The gateway refreshed the session cookie if this was your own profile.
      void queryClient.invalidateQueries({ queryKey: identityKeys.session });
    },
  });
}

export function useVerifyDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: VerifyDriverInput }) => verifyDriver(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: identityKeys.drivers }),
  });
}
