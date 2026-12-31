import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const [source, mirror] of [['src/layout.mjs', 'docs/layout.mjs'], ['src/site.mjs', 'docs/site.mjs'], ['src/grade.mjs', 'docs/grade.mjs'], ['icon.svg', 'docs/icon.svg'], ['src/index.mjs', 'docs/index.mjs'], ['node_modules/three/build/three.module.js', 'docs/vendor/three.module.js'], ['node_modules/three/examples/jsm/controls/OrbitControls.js', 'docs/vendor/OrbitControls.js']]) {
  test(`${mirror} mirrors ${source} byte for byte`, () => {
    assert.deepEqual(readFileSync(new URL(`../${mirror}`, import.meta.url)), readFileSync(new URL(`../${source}`, import.meta.url)));
  });
}
