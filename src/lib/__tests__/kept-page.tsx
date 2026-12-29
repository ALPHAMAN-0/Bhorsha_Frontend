import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';

/** For tests: a page the way Next keeps it. `leave` hides it with everything in it, `comeBack` shows it again. */
export function showKept(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const page = (mode: 'visible' | 'hidden') => (
    <QueryClientProvider client={client}>
      <Activity mode={mode}>{ui}</Activity>
    </QueryClientProvider>
  );
  const { rerender } = render(page('visible'));
  return { leave: () => rerender(page('hidden')), comeBack: () => rerender(page('visible')) };
}
