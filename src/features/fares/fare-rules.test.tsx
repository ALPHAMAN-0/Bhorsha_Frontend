import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import type { FareRule } from './types';

const api = vi.hoisted(() => ({ page: vi.fn(), patch: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ api }));
vi.mock('./components/fare-history', () => ({ FareHistory: () => null }));

import { FareRules } from './components/fare-rules';

const car: FareRule = {
  id: 1, vehicleType: 'CAR', baseTk: 80, perKmTk: 30, perMinTk: 0, baseDistanceM: 2000, ceilingBaseTk: 100, ceilingPerKmTk: 40,
  shareDiscountPercent: 25, effectiveFrom: '2026-12-01T00:00:00.000Z', effectiveTo: null, updatedBy: null,
};
const firstPrice = () => screen.getByLabelText('First 2 km (Tk)');
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save fare' }));

let inUse: FareRule;
beforeEach(() => {
  vi.resetAllMocks();
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  inUse = car;
  api.page.mockImplementation(async () => ({ items: [inUse], meta: { page: 1, limit: 3, total: 1 } }));
});

async function openTheForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FareRules />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Change the car fare' }));
}

describe('changing a fare', () => {
  it('saves only what was changed, and says so', async () => {
    api.patch.mockImplementation(async () => (inUse = { ...car, id: 2, baseTk: 85 }));
    await openTheForm();
    fireEvent.change(firstPrice(), { target: { value: '85' } });
    save();
    expect(await screen.findByText('The car fare is saved')).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledExactlyOnceWith('/fare-rules/1', { baseTk: 85 });
    expect(screen.queryByText(/has changed since/)).toBeNull();
  });

  it('never puts back a price that another Admin has just changed', async () => {
    api.patch.mockImplementationOnce(async () => {
      inUse = { ...car, id: 2, perKmTk: 35 };
      throw new ApiError(409, 'CONFLICT', 'This fare rule version was replaced by a newer one');
    });
    await openTheForm();
    fireEvent.change(firstPrice(), { target: { value: '85' } });
    save();
    expect(await screen.findByText('The car fare has changed since you opened this form')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save fare' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Show the new prices' }));
    expect(screen.getByLabelText('Each km after (Tk)')).toHaveValue('35');
    expect(firstPrice()).toHaveValue('80');
    fireEvent.change(firstPrice(), { target: { value: '85' } });
    save();
    await waitFor(() => expect(api.patch).toHaveBeenLastCalledWith('/fare-rules/2', { baseTk: 85 }));
  });
});
