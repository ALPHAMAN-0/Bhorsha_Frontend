import { describe, expect, it } from 'vitest';
import { fromPage, oneOf, positiveInt, toSearch } from './query-params';

describe('the address of a page', () => {
  it('reads the same on the server as in the browser', () => {
    // Next.js gives a page an object: a list for a name that is there twice.
    const server = fromPage({ page: '2', role: ['RIDER', 'ADMIN'], empty: undefined });
    const browser = new URLSearchParams('page=2&role=RIDER&role=ADMIN');
    for (const name of ['page', 'role', 'empty', 'other']) expect(server.get(name)).toBe(browser.get(name));
  });

  it('ignores what is not allowed', () => {
    expect([positiveInt('7'), positiveInt(' 7 ')]).toEqual([7, 7]);
    expect([positiveInt('0'), positiveInt('-1'), positiveInt('1.5'), positiveInt('1e3'), positiveInt(null)]).toEqual(Array(5).fill(undefined));
    expect(oneOf('map', ['map', 'list'])).toBe('map');
    expect(oneOf('globe', ['map', 'list'])).toBeUndefined();
  });

  it('writes only what is set', () => {
    expect(toSearch({ status: undefined, note: '', page: 0, active: false, name: 'a&b' })).toBe('?page=0&active=false&name=a%26b');
    expect(toSearch({ status: undefined })).toBe('');
  });
});
