import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getMock, postMock, putMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  putMock: vi.fn(),
}));

vi.mock('@/lib/api/client', () => ({
  api: {
    get: getMock,
    post: postMock,
    put: putMock,
  },
}));

import {
  UNCONFIRMED_ENDPOINTS,
  appealStrike,
  getSafetySummary,
  reportFloodedRoad,
  reportProblem,
  saveEmergencyContact,
  startRidePayment,
} from '../api';

describe('rider API helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue({});
    postMock.mockResolvedValue({});
    putMock.mockResolvedValue({});
  });

  it('loads the safety summary from the isolated safety endpoint', async () => {
    await getSafetySummary();
    expect(getMock).toHaveBeenCalledWith('/users/me/safety');
  });

  it('saves an emergency contact with a PUT request', async () => {
    const input = {
      name: 'Salma Hossain',
      phone: '+8801712345678',
      relation: 'Sister',
    };
    await saveEmergencyContact(input);
    expect(putMock).toHaveBeenCalledWith('/users/me/emergency-contact', input);
  });

  it('posts a flood report as coordinates plus a road and depth note', async () => {
    const input = {
      road: 'Mirpur Road, near Technical',
      waterLevel: 'KNEE_DEEP' as const,
      note: 'Only big vehicles can pass.',
      lat: 23.778,
      lng: 90.365,
    };
    await reportFloodedRoad(input);
    expect(postMock).toHaveBeenCalledWith('/flood-reports', {
      lat: 23.778,
      lng: 90.365,
      note: 'Mirpur Road, near Technical — Knee deep — Only big vehicles can pass.',
    });
  });

  it('maps a problem report to the backend field names', async () => {
    await reportProblem({
      category: 'EXTRA_MONEY',
      rideId: 37,
      note: 'Asked for more than the locked fare.',
    });
    expect(postMock).toHaveBeenCalledWith('/cases', {
      category: 'EXTRA_MONEY',
      ride_id: 37,
      note: 'Asked for more than the locked fare.',
    });
  });

  it('omits empty optional fields from a problem report', async () => {
    await reportProblem({ category: 'DROVE_TOO_FAST' });
    expect(postMock).toHaveBeenCalledWith('/cases', { category: 'DROVE_TOO_FAST' });
  });

  it('posts an appeal to the strike that is being appealed', async () => {
    await appealStrike({ strikeId: 12, reason: 'Traffic made me late for pickup.' });
    expect(postMock).toHaveBeenCalledWith('/strikes/12/appeals', {
      reason: 'Traffic made me late for pickup.',
    });
  });

  it('starts payment for the selected ride and method', async () => {
    await startRidePayment(37, { method: 'CASH' });
    expect(postMock).toHaveBeenCalledWith('/rides/37/payment', { method: 'CASH' });
  });

  it('keeps every unconfirmed route in one place for backend confirmation', () => {
    expect(UNCONFIRMED_ENDPOINTS.reportProblem).toBe('/cases');
    expect(UNCONFIRMED_ENDPOINTS.floodReports).toBe('/flood-reports');
    expect(UNCONFIRMED_ENDPOINTS.emergencyContact).toBe('/users/me/emergency-contact');
    expect(UNCONFIRMED_ENDPOINTS.safetySummary).toBe('/users/me/safety');
    expect(UNCONFIRMED_ENDPOINTS.appealStrike(7)).toBe('/strikes/7/appeals');
    expect(UNCONFIRMED_ENDPOINTS.startRidePayment(9)).toBe('/rides/9/payment');
  });

  it('passes backend failures through instead of hiding them', async () => {
    const failure = new Error('Backend rejected the report');
    postMock.mockRejectedValueOnce(failure);
    await expect(
      reportFloodedRoad({ road: 'Mirpur Road', waterLevel: 'ROAD_CLOSED', lat: 23.778, lng: 90.365 }),
    ).rejects.toBe(failure);
  });
});
