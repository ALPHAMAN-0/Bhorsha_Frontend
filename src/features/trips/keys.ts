import type { QuoteInput, RideFilters } from './types';

export const tripKeys = {
  all: ['trips'] as const,
  quote: (input: QuoteInput) => ['trips', 'quote', input] as const,
  myRidesRoot: ['trips', 'my'] as const,
  myRides: (page: number, limit: number) => ['trips', 'my', page, limit] as const,
  allRidesRoot: ['trips', 'all'] as const,
  allRides: (filters: RideFilters) => ['trips', 'all', filters] as const,
  ride: (id: number) => ['trips', 'ride', id] as const,
  cancelFee: (id: number) => ['trips', 'ride', id, 'cancel-fee'] as const,
  driverLocation: (id: number) => ['trips', 'ride', id, 'driver-location'] as const,
  handover: (id: number) => ['trips', 'ride', id, 'handover'] as const,
  sharePrompt: (id: number) => ['trips', 'ride', id, 'share-prompt'] as const,
  chat: (id: number) => ['trips', 'ride', id, 'chat'] as const,
  nearbyOffersRoot: ['sharing', 'nearby'] as const,
  nearbyOffers: (lat: number, lng: number, radiusKm: number) =>
    ['sharing', 'nearby', lat, lng, radiusKm] as const,
  joinRequests: ['sharing', 'join-requests'] as const,
};
