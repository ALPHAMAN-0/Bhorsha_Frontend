import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { OpsSocketProvider, useOpsSocket } from './ops-socket';

const { useLiveSocket } = vi.hoisted(() => ({ useLiveSocket: vi.fn() }));
vi.mock('./use-live-socket', () => ({ useLiveSocket }));

function Part({ onConnect, onEvent }: { onConnect: () => void; onEvent: (event: string, payload: unknown) => void }) {
  return <p>{useOpsSocket({ onConnect, onEvent }).status}</p>;
}

afterEach(cleanup);

it('gives every part of the page the events of one connection, until the part is gone', () => {
  useLiveSocket.mockReturnValue({ status: 'live', error: null });
  const alerts = { onConnect: vi.fn(), onEvent: vi.fn() };
  const map = { onConnect: vi.fn(), onEvent: vi.fn() };
  const page = (withMap: boolean) => (
    <OpsSocketProvider>
      <Part {...alerts} />
      {withMap && <Part {...map} />}
    </OpsSocketProvider>
  );
  const { rerender, container } = render(page(true));
  expect(container.textContent).toBe('livelive');
  expect(useLiveSocket).toHaveBeenCalledTimes(1);
  expect(useLiveSocket.mock.lastCall?.[0]).toBe('ops');

  const send = (event: string) =>
    act(() => {
      const options = useLiveSocket.mock.lastCall?.[1];
      options.onConnect();
      options.onEvent(event, { id: 1 });
    });
  send('sos:alert');
  for (const part of [alerts, map]) {
    expect(part.onConnect).toHaveBeenCalledTimes(1);
    expect(part.onEvent.mock.calls).toEqual([['sos:alert', { id: 1 }]]);
  }

  rerender(page(false));
  send('ride:updated');
  expect(alerts.onEvent).toHaveBeenCalledTimes(2);
  expect(map.onEvent).toHaveBeenCalledTimes(1);
});
