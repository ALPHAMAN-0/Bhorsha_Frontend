import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useHydrated } from '@/components/ui/use-hydrated';
import {
  createStaff,
  deactivateUser,
  fetchSession,
  getEmergencyContact,
  getGender,
  getUser,
  listDrivers,
  listUsers,
  login,
  logout,
  register,
  listMySuspensions,
  removeEmergencyContact,
  requestOtp,
  resetPassword,
  saveEmergencyContact,
  saveGender,
  updateUser,
  verifyDriver,
} from './api';
import type { DriverFilters, EmergencyContactInput, OtpPurpose, UpdateUserInput, UserFilters, VerifyDriverInput } from './types';

export const identityKeys = {
  session: ['session'] as const,
  emergencyContact: ['emergency-contact'] as const,
  gender: ['gender'] as const,
  suspensions: ['suspensions'] as const,
  users: ['users'] as const,
  userList: (filters: UserFilters) => ['users', 'list', filters] as const,
  user: (id: number) => ['users', id] as const,
  drivers: ['drivers'] as const,
  driverList: (filters: DriverFilters) => ['drivers', 'list', filters] as const,
};

/**
 * Who is logged in, from this app's session cookie. Every page's header reads it first, so the rest of
 * the page starts as if it were still loading (see useHydrated).
 */
export function useSession(enabled = true) {
  const hydrated = useHydrated();
  const { data, isPending, error, refetch } = useQuery({ queryKey: identityKeys.session, queryFn: fetchSession, staleTime: 5 * 60_000, enabled });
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
  const router = useRouter();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.clear();
      router.replace('/login');
      router.refresh();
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

export function useEmergencyContact() {
  return useQuery({ queryKey: identityKeys.emergencyContact, queryFn: getEmergencyContact });
}

export function useGender(enabled = true) {
  return useQuery({ queryKey: identityKeys.gender, queryFn: getGender, enabled, staleTime: 5 * 60_000 });
}

export function useSaveGender() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveGender,
    onSuccess: (view) => queryClient.setQueryData(identityKeys.gender, view),
  });
}

export function useMySuspensions() {
  return useQuery({ queryKey: identityKeys.suspensions, queryFn: listMySuspensions });
}

/** Saves the contact, or removes it when called with null. */
export function useSaveEmergencyContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: EmergencyContactInput | null) => {
      if (input) return saveEmergencyContact(input);
      await removeEmergencyContact();
      return null;
    },
    onSuccess: (contact) => queryClient.setQueryData(identityKeys.emergencyContact, contact),
  });
}

export function useUsers(filters: UserFilters, enabled = true) {
  return useQuery({
    queryKey: identityKeys.userList(filters),
    queryFn: () => listUsers(filters),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useUser(id: number, enabled = true) {
  return useQuery({ queryKey: identityKeys.user(id), queryFn: () => getUser(id), enabled });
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

export function useDeactivateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: identityKeys.users }),
  });
}

export function useDrivers(filters: DriverFilters) {
  return useQuery({
    queryKey: identityKeys.driverList(filters),
    queryFn: () => listDrivers(filters),
    placeholderData: keepPreviousData,
  });
}

export function useVerifyDriver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: VerifyDriverInput }) => verifyDriver(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: identityKeys.drivers }),
  });
}
