import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api/client', () => ({ api: {} }));
import { fileProblem, fitPhoto, formatBytes, MAX_EVIDENCE_BYTES } from './evidence';

describe('fileProblem', () => {
  it('takes JPEG, PNG and PDF up to 2 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'application/pdf']) expect(fileProblem({ type, size: MAX_EVIDENCE_BYTES })).toBeNull();
  });

  it('refuses other types and a large PDF', () => {
    expect(fileProblem({ type: 'image/heic', size: 10 })).toMatch(/JPEG/);
    expect(fileProblem({ type: 'video/mp4', size: 10 })).toMatch(/JPEG/);
    expect(fileProblem({ type: 'application/pdf', size: MAX_EVIDENCE_BYTES + 1 })).toMatch(/2 MB/);
  });

  it('lets a large photo through: it is made smaller; and one without a type: the API checks it', () => {
    expect(fileProblem({ type: 'image/jpeg', size: 9_000_000 })).toBeNull();
    expect(fileProblem({ type: '', size: 10 })).toBeNull();
  });
});

describe('fitPhoto', () => {
  it('leaves small photos and PDFs as they are', async () => {
    const small = new File(['x'], 'a.png', { type: 'image/png' });
    expect(await fitPhoto(small)).toBe(small);
    const pdf = new File([new Uint8Array(MAX_EVIDENCE_BYTES + 1)], 'a.pdf', { type: 'application/pdf' });
    expect(await fitPhoto(pdf)).toBe(pdf);
  });
});

describe('formatBytes', () => {
  it('uses the unit people know', () => {
    expect([formatBytes(68), formatBytes(20_480), formatBytes(1_572_864)]).toEqual(['68 B', '20 KB', '1.5 MB']);
  });
});
