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
  assert.match(html, /if\(name==='close' && winery\)/);
  assert.match(html, /winery\.position\.x/);
  assert.match(html, /controls\.target\.set\(winery\.position\.x\+10,1\.8\+winery\.position\.y,winery\.position\.z\+0\.6\)/);
  assert.match(html, /camera\.position\.set\(winery\.position\.x\+19,10\+winery\.position\.y,winery\.position\.z\+18\)/);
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

test('demo treats its rectangular parcel as the entire estate, including winery and access',()=>{
  const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  assert.match(html,/nextLayout=generateVineyardSite\(\{polygon,/);
  assert.match(html,/winery=createWinery\(\{x:layout\.winery\.x,z:layout\.winery\.z,month:parameters\.month,cultivar:parameters\.cultivar,heightAt:gradeSampler\}\)/);
  assert.match(html,/drawParcel\(layout\.polygon,layout\.winery\.access,gradeSampler/);
  assert.doesNotMatch(html,/parameters\.width\/2\+14/, 'winery cannot be placed outside the parcel');
});

test('demo accepts custom polygon JSON and reports parsing or placement failures in the page',()=>{
  const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  assert.match(html,/option value="custom"/);
  assert.match(html,/id="polygonJson"/);
  assert.match(html,/id="siteError"[^>]*role="alert"/);
  assert.match(html,/parseSitePolygonJSON\(/);
  assert.match(html,/siteError'\)\.textContent/);
  assert.match(html,/download'\)\.disabled/);
});

test('demo defaults to dense metre-scale row and vine spacing',()=>{
  const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  assert.match(html,/id="rowSpacing"[^>]*value="3"/);
  assert.match(html,/id="vineSpacing"[^>]*value="2"/);
  assert.match(html,/mode==='rectangle'\?`\$\{parameters\.width\} × \$\{parameters\.length\} m`/);
});

test('demo month and cultivar controls drive 3D vine meshes', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="month"[^>]*type="range"[^>]*min="1"[^>]*max="12"/);
  assert.match(html, /id="cultivar"/);
  assert.match(html, /data-view="vine"/);
  assert.match(html, /if\(name==='vine'\)/);
  assert.match(html, /controls\.minDistance\s*=\s*3/);
  assert.match(html, /\.vines\[Math\.floor\([^\]]+\)\]/, 'close view aims at an individual vine');
  assert.match(html, /camera\.position\.set\(p\.x\+5,3\.2\+gradeSampler\(p\.x,p\.y\),p\.y\+7\)/, 'close view is within a few metres of fruit');
  for(const name of ['Cabernet Sauvignon','Chardonnay','Pinot Noir','Riesling']) assert.match(html,new RegExp(name));
  assert.match(html, /createVineyard\(layout,\{month:[^}]*cultivar:/);
  assert.match(html, /createWinery\(\{x:layout\.winery\.x,z:layout\.winery\.z,month:parameters\.month,cultivar:parameters\.cultivar,heightAt:gradeSampler\}\)/);
});

test('demo offers optional graded terrain while keeping the flat default',()=>{
  const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  assert.match(html,/id="grade"/);
  assert.match(html,/createGradedSite/);
  assert.match(html,/createTerrainMesh/);
  assert.match(html,/heightAt:gradeSampler/);
});
