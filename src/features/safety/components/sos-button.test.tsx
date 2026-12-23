import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendRideSos, sendSos } from '../api';
import { SosButton } from './sos-button';

vi.mock('../api', () => {
  const answer = async () => ({
    sent_at: '2026-12-24T02:00:00+06:00',
    lat: null,
    lng: null,
    tracking_url: 'https://api.example.com/api/v1/track/abc',
    sms: { status: 'SENT', to: '+88018****0099' },
  });
  return { sendSos: vi.fn(answer), sendRideSos: vi.fn(answer) };
});

type Answer = (position: { coords: { latitude: number; longitude: number } }) => void;
/** The readings the browser was asked for: a test answers them, or leaves the permission question open. */
let readings: Answer[] = [];

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
beforeEach(() => {
  vi.useFakeTimers();
  readings = [];
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: (ok: Answer) => void readings.push(ok) },
  });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
function open(rideId?: number) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SosButton rideId={rideId} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'SOS' }));
}
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Send SOS now' }));
const mirpur = { coords: { latitude: 23.8069, longitude: 90.3687 } };

describe('SosButton', () => {
  it('goes out without a position when nobody answers the permission question', async () => {
    open();
    send();
    await pass(2_500);
    expect(sendSos).not.toHaveBeenCalled();
    await pass(600);
    expect(sendSos).toHaveBeenCalledWith({});
    expect(screen.getByText('The safety team has your alert')).toBeTruthy();
  });

  it('goes out at once when the phone knows where it is', async () => {
    open(7);
    send();
    await pass(1);
    readings.forEach((answer) => answer(mirpur));
    await pass(1);
    expect(sendRideSos).toHaveBeenCalledWith(7, { lat: 23.8069, lng: 90.3687 });
  });

  it('takes the position from when the dialog opened when a newer one does not come in time', async () => {
    open();
    readings[0]?.(mirpur);
    await pass(60_000);
    send();
    await pass(3_100);
    expect(sendSos).toHaveBeenCalledWith({ lat: 23.8069, lng: 90.3687 });
  });
});
