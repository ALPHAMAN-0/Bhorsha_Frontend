import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ListState } from './list';

const list = (data?: string[]) => (
  <ListState query={{ data, error: null, isPending: !data, refetch: vi.fn() }} what="the rows" isEmpty={(rows) => rows.length === 0} empty="none">
    {(rows) => <p>{rows.join(', ')}</p>}
  </ListState>
);

describe('ListState', () => {
  it('hydrates as the server rendered it, also when another part of the page has loaded the rows already', async () => {
    const box = document.createElement('div');
    box.innerHTML = renderToString(list());
    expect(box.querySelector('[aria-busy]')).not.toBeNull();
    const mismatch = vi.fn();
    const root = await act(async () => hydrateRoot(box, list(['a', 'b']), { onRecoverableError: mismatch }));
    expect(mismatch).not.toHaveBeenCalled();
    expect(box.textContent).toBe('a, b');
    act(() => root.unmount());
  });
});
