/**
 * The page somebody wanted before the login (?next=). Null when it is not a page of this site: a link
 * to the login must not lead to a copy of it on another one.
 *
 * Only a parsed address says where it leads. The browser reads "/\host", and "/" with a tab before
 * "/host", as another site.
 */
export function wantedPage({ search, origin }: Pick<Location, 'search' | 'origin'>): string | null {
  const next = new URLSearchParams(search).get('next');
  if (!next?.startsWith('/')) return null;
  try {
    const url = new URL(next, origin);
    // The path of "/.//host" is "//host", which would be another site again.
    return url.origin === origin && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}
