import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const [source, mirror] of [['src/layout.mjs', 'docs/layout.mjs'], ['icon.svg', 'docs/icon.svg']]) {
  test(`${mirror} mirrors ${source} byte for byte`, () => {
    assert.deepEqual(readFileSync(new URL(`../${mirror}`, import.meta.url)), readFileSync(new URL(`../${source}`, import.meta.url)));
  });
}
