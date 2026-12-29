import 'server-only';
import { io } from 'next/cache';
import { headers } from 'next/headers';
import { cache, type ReactNode } from 'react';
import type { SessionUser } from '@/lib/auth/cookies';
import { getSessionUser, getToken } from '@/lib/auth/session';
import { toSearch } from '@/lib/query-params';
import { callBackend } from './backend';
import type { PageMeta } from './client';
import { type Read, type Reader, SESSION_KEY } from './read';
import { type ServerAnswers, ServerData } from './server-data';

/** The API sleeps when nobody has used it for a while. The page does not wait for that: the browser asks again. */
const TIMEOUT_MS = 8_000;

/** Asks the API once for each page view, also when two parts of the page need the same. */
const answerOf = cache(async (path: string, token: string): Promise<{ data: unknown; meta: unknown }> => {
  const response = await callBackend({ headers: await headers() }, path, { method: 'GET', token, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response?.ok) throw new Error(`GET ${path}: ${response?.status ?? 'no answer'}`);
  return response.json();
});

const readerFor = (token: string): Reader => ({
  get: async <T,>(path: string, query = {}) => (await answerOf(`${path}${toSearch(query)}`, token)).data as T,
  page: async <T,>(path: string, query = {}) => {
    const { data, meta } = await answerOf(`${path}${toSearch(query)}`, token);
    return { items: data as T[], meta: meta as PageMeta };
  },
});

type Reads = Array<Read<unknown>>;

/** All at the same time. What fails is left out. */
async function readAll(reads: Reads, token: string): Promise<{ answers: ServerAnswers; at: number }> {
  const api = readerFor(token);
  const found = await Promise.all(
    reads.map(({ queryKey, load }) =>
      load(api).then(
        (data): ServerAnswers => [[queryKey, data]],
        () => [],
      ),
    ),
  );
  return { answers: found.flat(), at: Date.now() };
}

/**
 * Reads what its children show, on the server, and sends it with their HTML. Use it inside
 * <Suspense>: the frame of the page is static and is there at once, and this part is streamed into
 * it as soon as the API has answered. Without `reads`, they only get who is logged in.
 *
 * What it cannot read, the browser reads as if there were no Prefetch. So it is when the 15-minute
 * token has run out: only the browser can renew it (keep-alive.ts).
 */
export async function Prefetch({ reads = [], children }: { reads?: Reads | Promise<Reads> | ((user: SessionUser) => Reads); children: ReactNode }) {
  // Only for a real visit. A link that Next.js loads ahead stays a static file, and the menu has 15 of them.
  await io();
  const token = await getToken();
  const user = await getSessionUser();
  if (!token || !user) return children;
  const { answers, at } = await readAll(typeof reads === 'function' ? reads(user) : await reads, token);
  return (
    <ServerData at={at} answers={[[SESSION_KEY, user], ...answers]}>
      {children}
    </ServerData>
  );
}
