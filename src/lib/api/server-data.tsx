'use client';

import { type QueryClient, type QueryKey, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useState } from 'react';

const ReadAt = createContext<number | null>(null);

/** What the server has read: under which key, and the answer. */
export type ServerAnswers = Array<[QueryKey, unknown]>;

function keep(client: QueryClient, answers: ServerAnswers, at: number) {
  for (const [key, data] of answers) {
    if ((client.getQueryState(key)?.dataUpdatedAt ?? 0) < at) client.setQueryData(key, data, { updatedAt: at });
  }
}

/**
 * Around the part of a page whose data came with its HTML (Prefetch).
 *
 * The answers are kept while rendering, so the children write what the server wrote. TanStack's
 * HydrationBoundary waits for an effect when another part of the page has already asked for the same,
 * and React then finds two different texts.
 */
export function ServerData({ at, answers, children }: { at: number; answers: ServerAnswers; children: ReactNode }) {
  const client = useQueryClient();
  const [keptAt, setKeptAt] = useState<number | null>(null);
  if (keptAt !== at) {
    setKeptAt(at);
    keep(client, answers, at);
  }
  return <ReadAt value={at}>{children}</ReadAt>;
}

/** When the server read the data of this part of the page. Null: the browser reads it. */
export const useServerTime = (): number | null => use(ReadAt);
