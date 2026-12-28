import { describe, expect, it } from 'vitest';
import {
  activeRideOf,
  canAskToShare,
  canCancel,
  canReportBreakdown,
  directionsLink,
  formatTk,
  isWaitingAtPickup,
  mapLink,
  nextPickup,
  nextStop,
  noShowSecondsLeft,
  pinDigits,
  rideNews,
  riderLabel,
  rideTotalTk,
  seatWords,
  seatsTakenWords,
  statusNews,
  stopFirst,
  stopsOf,
  takesJoinRequests,
  tripProgress,
} from './rides';
import { passenger, ride } from './testing';

const ARRIVED = '2026-12-06T10:00:00Z';
const onBoard = passenger({ status: 'PICKED_UP', arrived_at: ARRIVED });

describe('nextStop', () => {
  const pickup = { lat: 23.8, lng: 90.41 };
  const drop = { lat: 23.78, lng: 90.42 };
  const waiting = passenger({ id: 1, pickup, drop });

  it('is the pickup until the rider is on board, then the drop-off', () => {
    expect(nextStop(ride({ passengers: [waiting] }))).toEqual({
      passenger: waiting,
      kind: 'pickup',
      point: pickup,
      isHere: false,
    });
    const here = { ...waiting, arrived_at: ARRIVED };
    expect(nextStop(ride({ passengers: [here] }))?.isHere).toBe(true);
    const riding = { ...here, status: 'PICKED_UP' as const };
    expect(nextStop(ride({ passengers: [riding] }))).toMatchObject({
      kind: 'drop',
      point: drop,
    });
  });

  it('stays with the rider the driver has reached, then goes to who still waits', () => {
    const riding = passenger({ id: 1, status: 'PICKED_UP', pickup, drop });
    const far = passenger({ id: 2, pickup, drop });
    const here = passenger({ id: 3, arrived_at: ARRIVED, pickup, drop });
    const all = ride({ passengers: [riding, far, here] });
    expect(nextStop(all)?.passenger.id).toBe(3);
    expect(stopFirst(all).map((p) => p.id)).toEqual([3, 1, 2]);
    expect(nextStop(ride({ passengers: [riding, far] }))?.passenger.id).toBe(2);
  });

  describe('the order of a shared ride', () => {
    const at = (km: number) => ({ lat: 23.8 - km / 111, lng: 90.41 });
    const words = (all: ReturnType<typeof stopsOf>) =>
      all.map((s) => `${s.kind} ${s.passenger.id}`);
    const first = passenger({
      id: 1,
      status: 'PICKED_UP',
      arrived_at: ARRIVED,
      pickup: at(0),
      drop: at(5),
    });

    it('goes to the nearest stop, and never drops off before the pickup', () => {
      const joined = passenger({ id: 2, pickup: at(1), drop: at(3) });
      expect(words(stopsOf(ride({ passengers: [first, joined] })))).toEqual([
        'pickup 2',
        'drop 2',
        'drop 1',
      ]);
    });

    it('does not drive past a drop-off to a farther pickup', () => {
      const joined = passenger({ id: 2, pickup: at(6), drop: at(8) });
      expect(words(stopsOf(ride({ passengers: [first, joined] })))).toEqual([
        'drop 1',
        'pickup 2',
        'drop 2',
      ]);
    });

    it('counts from the last stop made', () => {
      const gone = passenger({
        id: 2,
        status: 'DROPPED',
        arrived_at: '2026-12-06T10:05:00Z',
        dropped_at: '2026-12-06T10:20:00Z',
        pickup: at(1),
        drop: at(6),
      });
      const far = passenger({
        id: 3,
        status: 'PICKED_UP',
        arrived_at: ARRIVED,
        pickup: at(0),
        drop: at(1),
      });
      expect(words(stopsOf(ride({ passengers: [far, first, gone] })))).toEqual([
        'drop 1',
        'drop 3',
      ]);
    });

    it('keeps the pickups in the order of the API', () => {
      const early = passenger({ id: 1, pickup: at(4), drop: at(5) });
      const late = passenger({ id: 2, pickup: at(1), drop: at(9) });
      expect(
        words(stopsOf(ride({ passengers: [early, late] }))).filter((w) =>
          w.startsWith('pickup'),
        ),
      ).toEqual(['pickup 1', 'pickup 2']);
    });

    it('adds up the seats and the fares, without who cancelled', () => {
      const shared = ride({
        seats_free: 1,
        passengers: [
          passenger({ id: 1, seats: 2, fare_bdt: 100 }),
          passenger({ id: 2, seats: 1, fare_bdt: 50.5 }),
          passenger({ id: 3, seats: 1, fare_bdt: 70, status: 'CANCELLED' }),
        ],
      });
      expect(seatsTakenWords(shared)).toBe('3 of 4 seats');
      expect(rideTotalTk(shared)).toBe(150.5);
    });
  });

  it('is nothing for a broken-down ride or when nobody is left', () => {
    expect(
      nextStop(ride({ status: 'AWAITING_HANDOVER', passengers: [waiting] })),
    ).toBeNull();
    expect(nextStop(ride({ passengers: [] }))).toBeNull();
  });

  it('links to directions from the driver, or to the place alone', () => {
    expect(directionsLink(drop, pickup)).toBe(
      'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=23.78,90.42;23.8,90.41',
    );
    expect(directionsLink(null, pickup)).toBe(mapLink(pickup));
  });
});

describe('tripProgress', () => {
  const pickup = { lat: 23.8, lng: 90.4 };
  const drop = { lat: 23.7, lng: 90.4 };
  const rider = passenger({ status: 'PICKED_UP', pickup, drop });

  it('goes from the pickup to the drop-off', () => {
    expect(tripProgress(pickup, rider)).toBeCloseTo(0);
    expect(tripProgress({ lat: 23.75, lng: 90.4 }, rider)).toBeCloseTo(0.5);
    expect(tripProgress(drop, rider)).toBeCloseTo(1);
  });

  it('never goes below 0 when the way leads away first', () => {
    expect(tripProgress({ lat: 23.9, lng: 90.4 }, rider)).toBe(0);
  });

  it('is not known without the places, or for a trip back to the start', () => {
    expect(tripProgress(null, rider)).toBeNull();
    expect(tripProgress(pickup, passenger())).toBeNull();
    expect(tripProgress(pickup, { ...rider, drop: pickup })).toBeNull();
  });
});

describe('pinDigits', () => {
  it('keeps the first four digits, whatever else is typed or pasted', () => {
    expect(pinDigits('4 7-1a29')).toBe('4712');
    expect(pinDigits('PIN')).toBe('');
  });

  it('reads the digits of a Bangla keyboard', () => {
    expect(pinDigits('৪৭১০')).toBe('4710');
  });
});

describe('activeRideOf', () => {
  it('finds the running ride this driver drives', () => {
    const rides = [
      ride({ id: 3, status: 'COMPLETED' }),
      ride({ id: 2, status: 'IN_PROGRESS' }),
    ];
    expect(activeRideOf(rides, 5)?.id).toBe(2);
  });

  it('keeps showing a broken-down ride that waits for another driver', () => {
    expect(activeRideOf([ride({ status: 'AWAITING_HANDOVER' })], 5)?.id).toBe(
      10,
    );
  });

  it('ignores rides another driver has, and finished rides', () => {
    const rides = [
      ride({ id: 4, driver_id: 9 }),
      ride({ id: 3, status: 'CANCELLED' }),
    ];
    expect(activeRideOf(rides, 5)).toBeUndefined();
  });
});

describe('what the driver can do now', () => {
  it('"I have arrived" goes to the first rider not reached yet', () => {
    const second = passenger({ id: 2 });
    const reached = passenger({ arrived_at: ARRIVED });
    expect(nextPickup(ride({ passengers: [reached, second] }))?.id).toBe(2);
    expect(nextPickup(ride({ passengers: [reached] }))).toBeUndefined();
  });

  it('the PIN is asked only after the driver arrived', () => {
    expect(isWaitingAtPickup(passenger())).toBe(false);
    expect(isWaitingAtPickup(passenger({ arrived_at: ARRIVED }))).toBe(true);
    expect(isWaitingAtPickup(onBoard)).toBe(false);
  });

  it('the ride can be cancelled only while nobody is on board', () => {
    expect(canCancel(ride())).toBe(true);
    expect(
      canCancel(ride({ status: 'IN_PROGRESS', passengers: [onBoard] })),
    ).toBe(false);
    expect(canCancel(ride({ status: 'COMPLETED' }))).toBe(false);
  });

  it('a breakdown is reported only with someone on board', () => {
    expect(
      canReportBreakdown(
        ride({ status: 'IN_PROGRESS', passengers: [onBoard] }),
      ),
    ).toBe(true);
    expect(canReportBreakdown(ride())).toBe(false);
  });

  it('a broken-down ride offers none of these', () => {
    const waiting = ride({
      status: 'AWAITING_HANDOVER',
      is_shared: true,
      passengers: [onBoard, passenger({ id: 2 })],
    });
    expect(nextPickup(waiting)).toBeUndefined();
    expect(canCancel(waiting)).toBe(false);
    expect(canReportBreakdown(waiting)).toBe(false);
    expect(takesJoinRequests(waiting)).toBe(false);
  });

  it('only a solo car or CNG can be opened for sharing', () => {
    expect(canAskToShare(ride())).toBe(true);
    expect(canAskToShare(ride({ is_shared: true }))).toBe(false);
    expect(canAskToShare(ride({ vehicle_type: 'BIKE' }))).toBe(false);
  });

  it('riders can ask to join while a seat is free', () => {
    expect(takesJoinRequests(ride({ is_shared: true }))).toBe(true);
    expect(takesJoinRequests(ride({ is_shared: true, seats_free: 0 }))).toBe(
      false,
    );
    expect(takesJoinRequests(ride())).toBe(false);
  });
});

describe('statusNews', () => {
  it('tells a driver whom the API set offline', () => {
    expect(statusNews('ONLINE', 'OFFLINE', 'ONLINE')).toMatch(
      /^You are offline now/,
    );
    // Online since before the page was opened: nothing was pressed here.
    expect(statusNews('ONLINE', 'OFFLINE', null)).not.toBeNull();
  });

  it('is quiet when the driver chose it, and when nothing changed', () => {
    expect(statusNews('ONLINE', 'OFFLINE', 'OFFLINE')).toBeNull();
    expect(statusNews('OFFLINE', 'OFFLINE', 'ONLINE')).toBeNull();
    expect(statusNews(undefined, 'OFFLINE', null)).toBeNull();
    expect(statusNews('OFFLINE', 'ONLINE', 'ONLINE')).toBeNull();
  });
});

describe('rideNews', () => {
  const cancelled = (cancel_reason: string, passengers = [passenger()]) => [
    ride({ status: 'CANCELLED', cancel_reason, passengers }),
  ];

  it('tells the driver when the rider cancelled', () => {
    expect(rideNews(ride(), cancelled('RIDER_CANCELLED'))).toBe(
      'Your rider cancelled the ride.',
    );
  });

  it('tells when the rider agreed to share', () => {
    const dola = passenger({ rider_first_name: 'Dola' });
    const alone = ride({ is_shared: false, passengers: [dola] });
    expect(rideNews(alone, [{ ...alone, is_shared: true }])).toBe(
      'Dola said yes. Other riders can join now.',
    );
    expect(rideNews(alone, [alone])).toBeNull();
  });

  it('tells who joined or left a shared ride', () => {
    const nusrat = passenger({ rider_first_name: 'Nusrat' });
    const tanvir = passenger({ id: 2, rider_first_name: 'Tanvir' });
    const alone = ride({ passengers: [nusrat] });
    const both = ride({ passengers: [nusrat, tanvir] });
    expect(rideNews(alone, [both])).toBe('Tanvir joined your ride.');
    expect(
      rideNews(both, [
        ride({ passengers: [nusrat, { ...tanvir, status: 'CANCELLED' }] }),
      ]),
    ).toBe('Tanvir cancelled.');
    expect(rideNews(both, [both])).toBeNull();
  });

  it('says nothing about what the driver did themselves', () => {
    expect(rideNews(ride(), cancelled('DRIVER_CANCELLED'))).toBeNull();
    expect(
      rideNews(
        ride(),
        cancelled('RIDER_CANCELLED', [passenger({ status: 'NO_SHOW' })]),
      ),
    ).toBeNull();
    expect(rideNews(ride(), [ride({ status: 'COMPLETED' })])).toBeNull();
    expect(rideNews(ride(), [])).toBeNull(); // offered to other drivers again
  });
});

describe('no-show countdown', () => {
  const at = (time: string) => new Date(time).getTime();

  it('counts down 5 minutes from the arrival', () => {
    expect(noShowSecondsLeft(ARRIVED, at('2026-12-06T10:00:00Z'))).toBe(300);
    expect(noShowSecondsLeft(ARRIVED, at('2026-12-06T10:03:55.500Z'))).toBe(65);
  });

  it('is 0 once the 5 minutes are over', () => {
    expect(noShowSecondsLeft(ARRIVED, at('2026-12-06T10:05:00Z'))).toBe(0);
    expect(noShowSecondsLeft(ARRIVED, at('2026-12-06T10:09:00Z'))).toBe(0);
  });
});

describe('labels', () => {
  it('formats taka with 2 decimals, and seats', () => {
    expect(formatTk(152.5)).toBe('Tk 152.50');
    expect([1, 2].map(seatWords)).toEqual(['1 seat', '2 seats']);
  });

  it('shows the rider first name and rating, or new rider', () => {
    expect(
      riderLabel(passenger({ rider_first_name: 'Nusrat', rider_rating: 4.5 })),
    ).toBe('Nusrat · ★ 4.5');
    expect(
      riderLabel(passenger({ rider_first_name: 'Tanvir', rider_rating: null })),
    ).toBe('Tanvir · new rider');
    expect(riderLabel(passenger())).toBe('Rider #3 · new rider');
  });

  it('links a stop to OpenStreetMap', () => {
    expect(mapLink({ lat: 23.78, lng: 90.41 })).toBe(
      'https://www.openstreetmap.org/?mlat=23.78&mlon=90.41#map=17/23.78/90.41',
    );
  });
});
