import * as z from 'zod/mini';
import { VEHICLE_TYPES } from '@/features/fleet/types';
import { reason } from '@/lib/forms/fields';
import { ZONE_KINDS, ZONE_REASON_MAX, type ZoneRule } from './types';
import { endError, type ZoneDraft, type ZoneEdit, zoneChanges, zoneErrors } from './zones';

const vehicles = z.array(z.enum(VEHICLE_TYPES)).check(z.minLength(1, 'Choose at least one vehicle type'));

/** Shows what is wrong between fields together with the problems of single fields, not one round later. */
const across = <Values>(problems: (values: Values) => Partial<Record<string, string>>) =>
  z.check<Values>(
    ({ value, issues }) => {
      for (const [field, message] of Object.entries(problems(value))) issues.push({ code: 'custom', path: [field], message, input: value, continue: true });
    },
    { when: () => true },
  );

export const zoneForm = z
  .object({
    kind: z.enum(ZONE_KINDS),
    vehicles,
    shape: z.enum(['circle', 'polygon']),
    points: z.string(),
    radius: z.string(),
    starts: z.string(),
    ends: z.string(),
    reason: reason(3, ZONE_REASON_MAX),
  })
  .check(across<ZoneDraft>((draft) => zoneErrors(draft)));

/** A zone that has ended may still get a better reason, so its times count only when they change. */
export const changeZoneForm = (zone: ZoneRule) =>
  z
    .object({
      vehicles,
      starts: z.string().check(z.minLength(1, 'Choose a start')),
      ends: z.string().check(z.minLength(1, 'Choose an end')),
      reason: reason(3, ZONE_REASON_MAX),
    })
    .check(
      across<ZoneEdit>((edit) => {
        if (!edit.starts || !edit.ends) return {};
        const { starts_at, ends_at } = zoneChanges(zone, edit);
        const ends = starts_at || ends_at ? endError(edit) : undefined;
        return ends ? { ends } : {};
      }),
    );
