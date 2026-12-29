import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ServerStarting, WakeApi } from './server-starting';

vi.mock('@/features/realtime/config', () => ({ API_ORIGIN: 'https://api.example' }));

/** The API answers with `status` to the server of this app. */
let status = 204;
const fetchMock = vi.fn(async (url: string) => (url === '/api/awake' ? new Response(null, { status }) : Response.error()));
const asked = (url: string) => fetchMock.mock.calls.filter(([to]) => to === url).length;
const after = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const show = (quiet = false) =>
  render(
    <>
      <ServerStarting />
      <WakeApi quiet={quiet} />
    </>,
  );

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.useRealTimers());

it('a login page wakes the API up, and says so until it answers', async () => {
  status = 503;
  show();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  await after(0);
  expect(screen.getByRole('status')).toHaveTextContent('The server is starting. This takes about a minute');
  await after(5_000);
  expect(asked('/api/awake')).toBe(2);
  // The host may refuse this server for a while, but not the visitor.
  expect(asked('https://api.example/api/v1')).toBe(1);
  status = 204;
  await after(5_000);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  await after(20_000);
  expect(asked('/api/awake')).toBe(3);
});

it('the welcome page wakes it up without a word', async () => {
  show(true);
  await after(20_000);
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith('https://api.example/api/v1', { mode: 'no-cors', credentials: 'omit', cache: 'no-store' });
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('says nothing when the API is awake', async () => {
  status = 204;
  show();
  await after(20_000);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});
