import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { useNow } from '@/features/ops/use-now';
import { ServerData, useServerTime } from './server-data';

const AT = Date.now();
const KEY = ['session'];
const ask = vi.fn(() => new Promise<string>(() => {}));

function Name() {
  const { data } = useQuery({ queryKey: KEY, queryFn: ask, staleTime: 60_000 });
  return <p>{data ?? 'loading'}</p>;
}
const Clock = () => <p>{useNow(1000) === useServerTime() ? 'same time' : 'another time'}</p>;

const inApp = (client: QueryClient, children: ReactNode) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

/** The page as the server writes it, then as the browser takes it over. */
async function load(page: ReactNode, inBrowser = new QueryClient()) {
  const box = document.createElement('div');
  box.innerHTML = renderToString(inApp(new QueryClient(), page));
  const html = box.textContent;
  const mismatch = vi.fn();
  const root = await act(async () => hydrateRoot(box, inApp(inBrowser, page), { onRecoverableError: mismatch }));
  expect(mismatch).not.toHaveBeenCalled();
  const text = box.textContent;
  act(() => root.unmount());
  return { html, text };
}

describe('ServerData', () => {
  it('puts the data in the first HTML, and the browser does not ask for it again', async () => {
    ask.mockClear();
    const page = (
      <ServerData at={AT} answers={[[KEY, 'Farhana']]}>
        <Name />
        <Clock />
      </ServerData>
    );
    expect(await load(page)).toEqual({ html: 'Farhanasame time', text: 'Farhanasame time' });
    expect(ask).not.toHaveBeenCalled();
  });

  it('also when another part of the page already waits for the same', async () => {
    const { html, text } = await load(
      <>
        <Name />
        <ServerData at={AT} answers={[[KEY, 'Farhana']]}>
          <Name />
        </ServerData>
      </>,
    );
    expect(html).toBe('loadingFarhana');
    // The other part gets it a moment later, without a request of its own.
    expect(text).toBe('FarhanaFarhana');
  });

  it('does not replace what the browser has read later', async () => {
    const browser = new QueryClient();
    browser.setQueryData(KEY, 'Farhana Islam', { updatedAt: AT + 1 });
    act(() => {
      renderToString(
        inApp(
          browser,
          <ServerData at={AT} answers={[[KEY, 'Farhana']]}>
            <Name />
          </ServerData>,
        ),
      );
    });
    expect(browser.getQueryData(KEY)).toBe('Farhana Islam');
  });
});
