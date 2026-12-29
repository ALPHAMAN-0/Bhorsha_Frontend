import type { QueryKey } from '@tanstack/react-query';
import type { Page, Query } from './client';

/** Reading from the API. The browser goes through this app's own routes (client.ts), the server straight to the API (prefetch.tsx). */
export interface Reader {
  get<T>(path: string, query?: Query): Promise<T>;
  page<T>(path: string, query?: Query): Promise<Page<T>>;
}

/**
 * One thing that a page reads, and the key it is kept under. The server (Prefetch) and the browser
 * (useRead) use the same one, so the browser finds what the server has read.
 */
export interface Read<T> {
  queryKey: QueryKey;
  load: (api: Reader) => Promise<T>;
}

/** Who is logged in (useSession). */
export const SESSION_KEY = ['session'] as const;
