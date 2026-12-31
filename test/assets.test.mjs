import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { generateVineyard } from '../src/layout.mjs';
import { createVineyardRow, createVineyard, createWinery } from '../src/index.mjs';

const spec = { width: 32, length: 42, rowSpacing: 8, vineSpacing: 4, headland: 3, postSpacing: 9, angle: 17, origin: { x: 12, y: -5 } };
const layout = generateVineyard(spec);
const objects = group => { const a=[]; group.traverse(o => { if (o.isMesh) a.push(o); }); return a; };

test('row has spatial posts, taut wires, rooted vines and seasonal canopy in metres', () => {
  const row = createVineyardRow(layout.rows[0], { season: 'summer' });
  assert.ok(row instanceof THREE.Group);
  const posts = row.getObjectByName('posts');
  const wires = row.getObjectByName('trellis-wires');
  const trunks = row.getObjectByName('vine-trunks');
  const leaves = row.getObjectByName('vine-canopy');
  assert.equal(posts.count, layout.rows[0].posts.length);
  assert.equal(wires.count, 2 * (layout.rows[0].posts.length - 1));
  assert.equal(trunks.count, layout.rows[0].vines.length);
  assert.equal(leaves.count, layout.rows[0].vines.length);
  assert.equal(row.getObjectByName('vine-cordons').count, layout.rows[0].vines.length * 2);
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  trunks.getMatrixAt(0, m); p.setFromMatrixPosition(m);
  assert.ok(p.distanceTo(new THREE.Vector3(layout.rows[0].vines[0].x, 0.7, layout.rows[0].vines[0].y)) < 1e-5);
  assert.ok(objects(row).every(o => o.material instanceof THREE.Material && o.geometry instanceof THREE.BufferGeometry));
  assert.equal(createVineyardRow(layout.rows[0], { season: 'winter' }).getObjectByName('vine-canopy'), undefined);
});

test('vineyard preserves layout placement deterministically, with finite world geometry', () => {
  const a = createVineyard(layout), b = createVineyard(layout);
  assert.equal(a.children.length, layout.rows.length);
  assert.equal(a.userData.vineCount, layout.vineCount);
  assert.deepEqual(a.children.map(r => r.getObjectByName('posts').instanceMatrix.array), b.children.map(r => r.getObjectByName('posts').instanceMatrix.array));
  a.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(a);
  assert.ok([bounds.min.x,bounds.min.y,bounds.min.z,bounds.max.x,bounds.max.y,bounds.max.z].every(Number.isFinite));
  assert.ok(bounds.min.y >= -0.01 && bounds.max.y > 1.5);
});

test('winery has solid pitched roof, glazed entrance and attached processing equipment', () => {
  const winery = createWinery({ x: 42, z: 4 });
  assert.ok(winery instanceof THREE.Group);
  for (const name of ['walls','roof-left','roof-right','entrance','door-recess','windows','barrels','tanks']) assert.ok(winery.getObjectByName(name)?.isMesh || winery.getObjectByName(name)?.isInstancedMesh, name);
  assert.ok(winery.getObjectByName('door-recess').position.z > 8.5 && winery.getObjectByName('entrance').position.z > winery.getObjectByName('door-recess').position.z);
  assert.ok(objects(winery).every(o => o.material instanceof THREE.Material && o.geometry.attributes.position.array.every(Number.isFinite)));
  winery.updateMatrixWorld(true);
  const roof = winery.getObjectByName('roof-left');
  const box = new THREE.Box3().setFromObject(roof);
  assert.ok(box.max.y > 7 && box.min.y > 4);
  assert.ok(new THREE.Box3().setFromObject(winery.getObjectByName('tanks')).max.x > 42);
  assert.deepEqual(createWinery({ x: 42, z: 4 }).children.map(o=>o.position.toArray()), winery.children.map(o=>o.position.toArray()));
});
