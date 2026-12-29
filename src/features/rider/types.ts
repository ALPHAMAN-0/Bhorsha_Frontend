/** What a rider chooses in the forms of the rider pages. The rules for it are in forms.ts, which brings Zod with it. */

/** Alone, or with others for less. Women only is a shared ride that no man can join. */
export const RIDE_OPTIONS = ['SOLO', 'SHARED', 'WOMEN_ONLY'] as const;
export type RideOption = (typeof RIDE_OPTIONS)[number];
