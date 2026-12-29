import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ServerStarting, WakeApi } from './server-starting';

const fetchMock = vi.fn<typeof fetch>();
const after = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.useRealTimers());

it('a login page wakes the API up, and says so until it answers', async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValue(new Response(null, { status: 204 }));
  render(
    <>
      <ServerStarting />
      <WakeApi />
    </>,
  );
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  await after(0);
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/awake', { cache: 'no-store' });
  expect(screen.getByRole('status')).toHaveTextContent('The server is starting. This takes about a minute');
  await after(5_000);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('the welcome page wakes it up without a word', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
  render(
    <>
      <ServerStarting />
      <WakeApi quiet />
    </>,
  );
  await after(10_000);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('says nothing when the API is awake', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  render(
    <>
      <ServerStarting />
      <WakeApi />
    </>,
  );
  await after(10_000);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});
