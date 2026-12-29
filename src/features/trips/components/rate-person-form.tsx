'use client';

import { Star } from 'lucide-react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldSet, Textarea } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { useForm } from '@/lib/forms/use-form';
import { useRateRide } from '../hooks';
import { driverName, mySeat, RATING_COMMENT_MAX, ratingComment, riderName, type RideView } from '../types';

const DRIVER_TAGS = ['Safe driving', 'Clean car', 'On time', 'Polite'];
const CO_RIDER_TAGS = ['On time', 'Polite'];

/** One person of a finished trip: stars, a few chips and a comment. The API keeps one rating for each person and ride. */
function RatePersonForm({ rideId, rateeId, name, subtitle, tags }: { rideId: number; rateeId: number; name: string; subtitle: string; tags: string[] }) {
  const rate = useRateRide();
  const form = useForm(() => import('../forms').then((rules) => rules.ratingForm), { stars: 0, tags: [], comment: '' });
  const { stars, tags: chosen } = form.values;

  if (form.sent) {
    return (
      <Alert tone="success" title={`You gave ${name} ${stars} of 5 stars`}>
        Thank you. {name} does not see who gave how many stars, only the average.
      </Alert>
    );
  }
  return (
    <form
      className="space-y-4 rounded-xl border border-line bg-subtle p-4"
      {...form.sendTo((rating) => rate.mutateAsync({ ride_id: rideId, ratee_id: rateeId, score: rating.stars, comment: ratingComment(rating) }))}
    >
      <FieldSet label={`How was ${name}?`} hint={subtitle} error={form.problem('stars')}>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="relative cursor-pointer rounded-lg p-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus">
              <input
                type="radio"
                name="stars"
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                aria-label={value === 1 ? '1 star' : `${value} stars`}
                checked={stars === value}
                disabled={form.busy}
                onChange={() => form.set('stars', value)}
              />
              <Star className={cn('size-9', value <= stars ? 'fill-amber-400 text-amber-400' : 'fill-white text-field')} aria-hidden />
            </label>
          ))}
        </div>
      </FieldSet>
      <div role="group" aria-label="What was good?" className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isOn = chosen.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={isOn}
              disabled={form.busy}
              onClick={() => form.set('tags', isOn ? chosen.filter((one) => one !== tag) : [...chosen, tag])}
              className={cn(
                'rounded-full border-[1.5px] px-3.5 py-1.5 text-note font-semibold transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                isOn ? 'border-focus bg-brand-pale text-brand' : 'border-edge bg-white text-ink-soft hover:bg-subtle',
              )}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <Field label="Comment (optional)" error={form.problem('comment')}>
        <Textarea rows={2} maxLength={RATING_COMMENT_MAX} disabled={form.busy} {...form.text('comment')} />
      </Field>
      <ErrorAlert error={form.error} title="Your rating was not saved" />
      <Button type="submit" loading={form.busy}>
        Send rating
      </Button>
    </form>
  );
}

/** After a trip: the driver, and those who rode along. */
export function RateRide({ ride, viewerId }: { ride: RideView; viewerId?: number }) {
  const mine = mySeat(ride, viewerId);
  const coRiders = ride.passengers.filter(({ id, status }) => id !== mine?.id && (status === 'PICKED_UP' || status === 'DROPPED'));
  return (
    <div className="space-y-3">
      {ride.driver_id !== null && <RatePersonForm rideId={ride.id} rateeId={ride.driver_id} name={driverName(ride)} subtitle="Your driver" tags={DRIVER_TAGS} />}
      {coRiders.map((rider) => (
        <RatePersonForm key={rider.id} rideId={ride.id} rateeId={rider.rider_id} name={riderName(rider)} subtitle="Rode along with you" tags={CO_RIDER_TAGS} />
      ))}
    </div>
  );
}
