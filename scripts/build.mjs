import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
for (const [from, to] of [['../src/layout.mjs', '../docs/layout.mjs'], ['../icon.svg', '../docs/icon.svg']]) {
  copyFileSync(new URL(from, import.meta.url), new URL(to, import.meta.url));
}
