import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TripSelection } from '../components/location-picker';

const { reverseGeocodeMock, searchPlacesMock, currentPositionDetailedMock } = vi.hoisted(() => ({
  reverseGeocodeMock: vi.fn(),
  searchPlacesMock: vi.fn(),
  currentPositionDetailedMock: vi.fn(),
}));

vi.mock('next/dynamic', () => ({
  default: () =>
    function MockDhakaMap(props: {
      onPickPoint?: (point: { lat: number; lng: number }) => void;
      onDragPin?: (target: 'pickup' | 'dropoff', point: { lat: number; lng: number }) => void;
      onRoute?: (summary: { distanceKm: number; durationMin: number | null }) => void;
    }) {
      return (
        <div aria-label="Interactive road map">
          <button type="button" onClick={() => props.onPickPoint?.({ lat: 23.8069, lng: 90.3687 })}>Map tap</button>
          <button type="button" onClick={() => props.onDragPin?.('pickup', { lat: 23.794, lng: 90.4043 })}>Drag pickup pin</button>
          <button type="button" onClick={() => props.onDragPin?.('dropoff', { lat: 23.8728, lng: 90.3984 })}>Drag drop-off pin</button>
          <button type="button" onClick={() => props.onRoute?.({ distanceKm: 12.4, durationMin: 38 })}>OSRM route</button>
        </div>
      );
    },
}));

vi.mock('../geocoding', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../geocoding')>();
  return {
    ...actual,
    reverseGeocode: reverseGeocodeMock,
    searchPlaces: searchPlacesMock,
  };
});

vi.mock('@/lib/geo', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/geo')>();
  return {
    ...actual,
    currentPositionDetailed: currentPositionDetailedMock,
  };
});

import { LocationPicker } from '../components/location-picker';

function Harness() {
  const [selection, setSelection] = useState<TripSelection>({
    pickup: null,
    dropoff: null,
    distanceKm: 0,
    durationMin: null,
    source: 'straight-line',
  });
  return (
    <>
      <LocationPicker selection={selection} onChange={setSelection} autoLocatePickup={false} />
      <output aria-label="selection">
        {selection.pickup?.label ?? 'no pickup'} to {selection.dropoff?.label ?? 'no drop-off'} · {selection.distanceKm} km · {selection.source}
      </output>
    </>
  );
}

describe('LocationPicker map and search interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reverseGeocodeMock.mockImplementation(async (coords: { lat: number }) =>
      coords.lat > 23.86 ? 'Uttara Sector 7' : Math.abs(coords.lat - 23.794) < 0.001 ? 'Banani' : 'Mirpur 10 Circle',
    );
    searchPlacesMock.mockResolvedValue([{ label: 'Banani Road 11', lat: 23.7937, lng: 90.4066 }]);
    currentPositionDetailedMock.mockResolvedValue({ ok: true, coords: { lat: 23.7806, lng: 90.407 } });
  });

  it('sets pickup and drop-off by map tap, drags pins, reverse-geocodes, swaps and recalculates route', async () => {
    render(<Harness />);

    expect(screen.getByLabelText(/Interactive road map/i)).toBeInTheDocument();
    expect(screen.getByText(/Tap map to set Pickup \(A\)/i)).toBeInTheDocument();

    // Tap map sets the active pickup field, then reverse-geocode replaces the pin label.
    fireEvent.click(screen.getByRole('button', { name: 'Map tap' }));
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent('Mirpur 10 Circle to no drop-off'));

    // Switch active field to drop-off and tap again.
    fireEvent.click(screen.getByRole('radio', { name: /Drop-off pin \(B\)/i }));
    expect(screen.getByText(/Tap map to set Drop-off \(B\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Map tap' }));
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent(/Mirpur 10 Circle to Mirpur 10 Circle/));

    // Dragging either pin updates that endpoint and reverse-geocodes its label.
    fireEvent.click(screen.getByRole('button', { name: 'Drag pickup pin' }));
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent(/Banani to Mirpur 10 Circle/));
    fireEvent.click(screen.getByRole('button', { name: 'Drag drop-off pin' }));
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent(/Banani to Uttara Sector 7/));

    // OSRM route summary replaces straight-line distance.
    fireEvent.click(screen.getByRole('button', { name: 'OSRM route' }));
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent(/12.4 km · osrm-road/));

    // Swap exchanges pickup and drop-off.
    fireEvent.click(screen.getByRole('button', { name: /Swap pickup and drop-off/i }));
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent(/Uttara Sector 7 to Banani/));
  });

  it('searches both fields with debounce and offers current location for pickup', async () => {
    render(<Harness />);
    const comboboxes = screen.getAllByRole('combobox');

    fireEvent.focus(comboboxes[0]);
    expect(await screen.findByText(/Use my current location \(GPS\)/i)).toBeInTheDocument();
    fireEvent.change(comboboxes[0], { target: { value: 'Banani Road' } });
    expect(searchPlacesMock).not.toHaveBeenCalled();
    await waitFor(() => expect(searchPlacesMock).toHaveBeenCalled(), { timeout: 1500 });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Banani Road 11/i }));
    await waitFor(() => expect(comboboxes[0]).toHaveValue('Banani Road 11'));

    fireEvent.focus(comboboxes[1]);
    fireEvent.change(comboboxes[1], { target: { value: 'Uttara' } });
    fireEvent.mouseDown(await screen.findByRole('button', { name: /Uttara Sector 7/i }));
    await waitFor(() => expect(comboboxes[1]).toHaveValue('Uttara Sector 7'));

    fireEvent.mouseDown(screen.getAllByRole('button', { name: /Set pickup from current location/i })[0]);
    await waitFor(() => expect(currentPositionDetailedMock).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByLabelText('selection')).toHaveTextContent(/Mirpur 10 Circle to Uttara Sector 7/));
  });
});
