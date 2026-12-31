import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Pages demo exposes a canvas, spacing controls and local runtime paths', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(html, /<canvas\s+id="plan"/);
  for (const id of ['width', 'length', 'rowSpacing', 'vineSpacing', 'headland', 'angle']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /from '\.\/layout\.mjs'/);
  assert.match(html, /href="\.\/icon\.svg"/);
});
