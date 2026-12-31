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
  assert.ok(posts.geometry.parameters.radiusTop >= 0.14, 'posts readable at scene scale');
  assert.ok(posts.material.map?.isDataTexture, 'timber has sampled grain');
  assert.ok(wires.geometry.parameters.radiusTop >= 0.045, 'wires readable at scene scale');
  assert.equal(row.getObjectByName('end-braces')?.count, 2, 'trellis ends carry diagonal braces');
  assert.equal(trunks.count, layout.rows[0].vines.length);
  assert.ok(leaves.count >= layout.rows[0].vines.length * 5, 'foliage clusters span each cordon');
  assert.ok(leaves.instanceColor, 'cluster foliage has varied instance colour');
  assert.ok(leaves.material.map?.isDataTexture, 'leaf surface has sampled texture');
  const leafMatrix = new THREE.Matrix4(), leafPos = new THREE.Vector3();
  leaves.getMatrixAt(0, leafMatrix); leafPos.setFromMatrixPosition(leafMatrix);
  assert.ok(leafPos.distanceTo(new THREE.Vector3(layout.rows[0].vines[0].x, 1.6, layout.rows[0].vines[0].y)) < 1.5);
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

test('winery has textured roof, anchored crush equipment and fitted tank hoops', () => {
  const winery = createWinery({ x: 42, z: 4 });
  assert.ok(winery.getObjectByName('roof-left').material.map?.isDataTexture);
  const hopper = winery.getObjectByName('crush-hopper');
  const supports = winery.getObjectByName('hopper-supports');
  const rack = winery.getObjectByName('barrel-rack');
  const hoops = winery.getObjectByName('tank-hoops');
  assert.ok(hopper?.isMesh && supports?.count === 4 && rack?.isMesh && hoops?.count >= 4);
  winery.updateMatrixWorld(true);
  const hopperBounds = new THREE.Box3().setFromObject(hopper);
  const padBounds = new THREE.Box3().setFromObject(winery.getObjectByName('processing-pad'));
  assert.ok(hopperBounds.min.y > padBounds.max.y && hopperBounds.max.y < 4);
  const crossbar = winery.getObjectByName('hopper-crossbar');
  assert.ok(crossbar?.isMesh, 'hopper is carried by a crossbar');
  const crossbarBounds = new THREE.Box3().setFromObject(crossbar);
  assert.ok(crossbarBounds.min.y < hopperBounds.min.y && crossbarBounds.max.y >= hopperBounds.min.y);
  assert.ok(crossbarBounds.max.x > hopperBounds.min.x && crossbarBounds.min.x < hopperBounds.max.x);
  assert.ok(hopperBounds.min.x > padBounds.min.x && hopperBounds.max.x < padBounds.max.x);
  assert.ok(hopperBounds.min.z > padBounds.min.z && hopperBounds.max.z < padBounds.max.z);
  const tankBounds = new THREE.Box3().setFromObject(winery.getObjectByName('tanks'));
  const hoopBounds = new THREE.Box3().setFromObject(hoops);
  assert.ok(hoopBounds.min.x >= tankBounds.min.x - 0.2 && hoopBounds.max.x <= tankBounds.max.x + 0.2);
});
