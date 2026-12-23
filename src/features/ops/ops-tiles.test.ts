import { describe, expect, it } from 'vitest';
import { canVisit } from '@/lib/auth/roles';
import { opsPages } from './ops-tiles';

const hrefs = (role?: 'ADMIN' | 'SUPPORT') => opsPages(role).map(({ href }) => href);

describe('the tiles of the ops home', () => {
  it('say what each page is for', () => {
    expect(opsPages('ADMIN').filter(({ text }) => !text)).toEqual([]);
  });

  it('show a Support Officer only the pages that they may open, also while the role is not known', () => {
    expect(hrefs('ADMIN').filter((href) => !hrefs('SUPPORT').includes(href))).toEqual(['/ops/users', '/ops/drivers', '/ops/fare-rules']);
    expect(hrefs('SUPPORT').every((href) => canVisit('SUPPORT', href))).toBe(true);
    expect(hrefs()).toEqual(hrefs('SUPPORT'));
  });
});
