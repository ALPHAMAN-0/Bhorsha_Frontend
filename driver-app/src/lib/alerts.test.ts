import { describe, expect, it, vi } from 'vitest';
import { askToNotify, hideOffer, tellOffer } from './alerts';
import { offer } from './testing';

const phone = () => ({
  requestPermissions: vi.fn(async () => ({ display: 'granted' as const })),
  createChannel: vi.fn(async () => {}),
  schedule: vi.fn(async () => ({ notifications: [] })),
  cancel: vi.fn(async () => {}),
});

describe('the notification of a ride offer', () => {
  it('says what the ride pays, and goes away under the same id', async () => {
    const fake = phone();
    const ride = offer();
    await tellOffer(ride, fake);
    expect(fake.schedule).toHaveBeenCalledWith({
      notifications: [
        expect.objectContaining({
          id: 1,
          title: expect.stringContaining(String(ride.fareTk)),
        }),
      ],
    });
    await hideOffer(fake);
    expect(fake.cancel).toHaveBeenCalledWith({ notifications: [{ id: 1 }] });
  });

  it('asks only in the Android app, and a failure does not stop the driver', async () => {
    const web = phone();
    await askToNotify(web, false);
    expect(web.requestPermissions).not.toHaveBeenCalled();

    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = {
      ...phone(),
      requestPermissions: vi.fn(() => Promise.reject(new Error('no'))),
    };
    await expect(askToNotify(broken, true)).resolves.toBeUndefined();
  });
});
