// pnpm size (after pnpm build): the scripts and styles each page asks for, gzipped.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
const out = process.argv[2] ?? 'out';
const pages = [
  '',
  ...readdirSync(out, { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() &&
        existsSync(join(out, d.name, 'index.html')) &&
        !d.name.startsWith('_') &&
        d.name !== '404',
    )
    .map((d) => d.name),
];
const zip = (f) => gzipSync(readFileSync(join(out, f))).length;
const kb = (n) => (n / 1024).toFixed(1).padStart(7);
console.log('page'.padEnd(12), ' JS kB', ' CSS kB', ' files');
for (const page of pages) {
  const html = readFileSync(join(out, page, 'index.html'), 'utf8');
  const js = new Set(
    [...html.matchAll(/<script(?![^>]*noModule)[^>]*src="([^"]+)"/gi)].map(
      (m) => m[1],
    ),
  );
  const css = new Set(
    [
      ...html.matchAll(
        /<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"|<link[^>]*href="([^"]+)"[^>]*rel="stylesheet"/g,
      ),
    ].map((m) => m[1] ?? m[2]),
  );
  const sum = (s) => [...s].reduce((n, f) => n + zip(f.split('?')[0]), 0);
  console.log(
    `/${page}`.padEnd(12),
    kb(sum(js)),
    kb(sum(css)),
    String(js.size + css.size).padStart(5),
  );
}
