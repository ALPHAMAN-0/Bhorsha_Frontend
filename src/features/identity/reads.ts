import type { Read } from '@/lib/api/read';
import type { EmergencyContact, GenderView, Suspension } from './types';

/** These three are about the person who is logged in. */
export const emergencyContactRead: Read<EmergencyContact | null> = {
  queryKey: ['emergency-contact'],
  load: (api) => api.get('/users/me/emergency-contact'),
};

export const genderRead: Read<GenderView> = {
  queryKey: ['gender'],
  load: (api) => api.get('/users/me/gender'),
};

export const mySuspensionsRead: Read<Suspension[]> = {
  queryKey: ['suspensions'],
  load: (api) => api.get('/users/me/suspensions'),
};
