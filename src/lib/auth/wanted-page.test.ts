import { describe, expect, it } from 'vitest';
import { wantedPage } from './wanted-page';

const origin = 'https://ride.example';
const wanted = (next: string) => wantedPage({ origin, search: `?reason=expired&next=${encodeURIComponent(next)}` });

describe('wantedPage', () => {
  it('is the page that was asked for before the login', () => {
    expect(wanted('/ops/cases/7')).toBe('/ops/cases/7');
    expect(wanted('/payments/return?status=success&ref=a%2Fb#top')).toBe('/payments/return?status=success&ref=a%2Fb#top');
    expect(wantedPage({ origin, search: '' })).toBeNull();
  });

  // A browser drops a tab or a line break from an address, and reads "\" as "/".
  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', '\t//evil.example', '/.//evil.example', '/a/..//evil.example', '//[', 'javascript:alert(1)', 'ops'])(
    'is never another site: %j',
    (next) => expect(wanted(next)).toBeNull(),
  );
});
