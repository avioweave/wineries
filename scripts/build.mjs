import { copyFileSync, mkdirSync } from 'node:fs';
const pairs = [
  ['../src/layout.mjs', '../docs/layout.mjs'],
  ['../src/site.mjs', '../docs/site.mjs'],
  ['../src/grade.mjs', '../docs/grade.mjs'],
  ['../src/index.mjs', '../docs/index.mjs'],
  ['../icon.svg', '../docs/icon.svg'],
  ['../node_modules/three/build/three.module.js', '../docs/vendor/three.module.js'],
  ['../node_modules/three/build/three.core.js', '../docs/vendor/three.core.js'],
  ['../node_modules/three/examples/jsm/controls/OrbitControls.js', '../docs/vendor/OrbitControls.js'],
  ['../node_modules/three/LICENSE', '../docs/vendor/three-LICENSE']
];
for (const [from, to] of pairs) {
  mkdirSync(new URL('.', new URL(to, import.meta.url)), { recursive: true });
  copyFileSync(new URL(from, import.meta.url), new URL(to, import.meta.url));
}
