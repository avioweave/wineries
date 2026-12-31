import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Pages demo exposes an orbitable Three.js scene, spacing controls and local runtime paths', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(html, /<canvas\s+id="scene"/);
  assert.match(html, /OrbitControls/);
  assert.match(html, /createVineyard\(layout/);
  assert.match(html, /createWinery\(/);
  assert.match(html, /shadowMap\.enabled\s*=\s*true/);
  assert.match(html, /data-view="close"/);
  assert.match(html, /if\(name==='close'\)/);
  assert.match(html, /winery\.position\.x/);
  assert.match(html, /location\.hash\.slice\(1\)/);
  assert.match(html, /else if\(name==='side'\)camera\.position\.set\([^;]*reach[^;]*reach/);
  assert.doesNotMatch(html, /getContext\('2d'\)/);
  for (const id of ['width', 'length', 'rowSpacing', 'vineSpacing', 'headland', 'angle']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /from '\.\/layout\.mjs'/);
  assert.match(html, /href="\.\/icon\.svg"/);
});

test('demo selects an irregular site and places winery from reserved footprint', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="parcelShape"/);
  assert.match(html, /generateVineyardSite\(/);
  assert.match(html, /winery\.x/);
  assert.match(html, /layout\.polygon/);
  assert.match(html, /URLSearchParams\(location\.search\)/);
});

test('demo month and cultivar controls drive 3D vine meshes', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="month"[^>]*type="range"[^>]*min="1"[^>]*max="12"/);
  assert.match(html, /id="cultivar"/);
  assert.match(html, /data-view="vine"/);
  assert.match(html, /if\(name==='vine'\)/);
  for(const name of ['Cabernet Sauvignon','Chardonnay','Pinot Noir','Riesling']) assert.match(html,new RegExp(name));
  assert.match(html, /createVineyard\(layout,\{month:[^}]*cultivar:/);
});
