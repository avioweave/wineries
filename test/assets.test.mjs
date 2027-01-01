import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { generateVineyard } from '../src/layout.mjs';
import { createVineyardRow, createVineyard, createWinery, createPruningShears, createHarvestBin, CULTIVARS } from '../src/index.mjs';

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

test('processing yard has a supported intake conveyor feeding the hopper and crusher', () => {
  const winery=createWinery();
  const pad=new THREE.Box3().setFromObject(winery.getObjectByName('processing-pad'));
  const bin=winery.getObjectByName('intake-bin');
  const belt=winery.getObjectByName('conveyor-belt');
  const rails=winery.getObjectByName('conveyor-rails');
  const legs=winery.getObjectByName('conveyor-legs');
  const crusher=winery.getObjectByName('crusher-housing');
  const hopper=new THREE.Box3().setFromObject(winery.getObjectByName('crush-hopper'));
  assert.ok(bin?.isGroup && belt?.isMesh && rails?.isGroup && legs?.isInstancedMesh && crusher?.isMesh);
  winery.updateMatrixWorld(true);
  for(const object of [bin,belt,rails,legs,crusher]) {
    const bounds=new THREE.Box3().setFromObject(object);
    assert.ok(bounds.min.x>=pad.min.x-0.1 && bounds.max.x<=pad.max.x+0.1,`${object.name} leaves processing pad x`);
    assert.ok(bounds.min.z>=pad.min.z-0.1 && bounds.max.z<=pad.max.z+0.1,`${object.name} leaves processing pad z`);
  }
  const intake=new THREE.Box3().setFromObject(bin), conveyor=new THREE.Box3().setFromObject(belt), crush=new THREE.Box3().setFromObject(crusher);
  assert.ok(intake.min.z>hopper.max.z && conveyor.max.z>=intake.min.z-0.3);
  const grapes=winery.getObjectByName('intake-grapes');
  assert.ok(grapes?.isInstancedMesh && grapes.count>=18);
  const grapeBounds=new THREE.Box3().setFromObject(grapes);
  assert.ok(grapeBounds.max.y>0.9 && grapeBounds.max.y<intake.max.y+0.05, 'open intake visibly holds grapes below its rim');
  assert.ok(conveyor.min.z<hopper.max.z && conveyor.max.y>=hopper.min.y);
  assert.ok(crush.max.y>=hopper.min.y-0.15 && crush.min.y<1);
});

test('crush outlet connects through a pump to a fermentation tank within the yard',()=>{
  const winery=createWinery({x:24,z:-8}); winery.updateMatrixWorld(true);
  const pipe=winery.getObjectByName('transfer-line'), pump=winery.getObjectByName('transfer-pump');
  const crusher=winery.getObjectByName('crusher-housing'), tanks=winery.getObjectByName('tanks');
  assert.ok(pipe?.isGroup && pipe.children.length>=3 && pump?.isGroup);
  assert.ok(pipe.children.every(part=>part.isMesh && part.geometry.attributes.position.array.every(Number.isFinite)));
  const pipeBounds=new THREE.Box3().setFromObject(pipe), pad=new THREE.Box3().setFromObject(winery.getObjectByName('processing-pad'));
  assert.ok(pipeBounds.min.x>=pad.min.x && pipeBounds.max.x<=pad.max.x);
  assert.ok(pipeBounds.min.z>=pad.min.z && pipeBounds.max.z<=pad.max.z);
  const outlet=new THREE.Box3().setFromObject(pipe.getObjectByName('crusher-outlet'));
  const inlet=new THREE.Box3().setFromObject(pipe.getObjectByName('tank-feed'));
  assert.ok(outlet.intersectsBox(new THREE.Box3().setFromObject(crusher)), 'outlet starts at crusher');
  assert.ok(inlet.intersectsBox(new THREE.Box3().setFromObject(tanks)), 'pipe terminates at tank shell');
  assert.ok(new THREE.Box3().setFromObject(pump).intersectsBox(pipeBounds), 'pump joins transfer route');
});

test('yard intake uses the selected visual cultivar without changing the winery placement API',()=>{
  for(const cultivar of ['Cabernet Sauvignon','Chardonnay','Pinot Noir','Riesling']){
    const winery=createWinery({x:24,z:-8,cultivar});
    assert.equal(winery.position.x,24);assert.equal(winery.position.z,-8);
    assert.equal(winery.getObjectByName('intake-grapes').material.color.getHex(),
      winery.getObjectByName('grape-load').material.color.getHex());
  }
  assert.notEqual(createWinery({cultivar:'Chardonnay'}).getObjectByName('intake-grapes').material.color.getHex(),
    createWinery({cultivar:'Pinot Noir'}).getObjectByName('intake-grapes').material.color.getHex());
  assert.throws(()=>createWinery({cultivar:'toString'}),RangeError);
});

test('yard crop load follows illustrative month while equipment remains year-round',()=>{
  for(const month of [1,8,10]){
    const winery=createWinery({month,cultivar:'Riesling'});
    const fruit=month===8;
    assert.equal(!!winery.getObjectByName('intake-grapes'),fruit);
    assert.equal(!!winery.getObjectByName('grape-load'),fruit);
    for(const name of ['intake-bin','conveyor-belt','crusher-housing','transfer-line','tanks']) assert.ok(winery.getObjectByName(name),name);
  }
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

test('pruning shears are a grounded pair of bypass blades with handles, pivot and spring', () => {
  assert.equal(typeof createPruningShears, 'function');
  const shears = createPruningShears();
  assert.ok(shears instanceof THREE.Group);
  for (const name of ['shear-arm-a', 'shear-arm-b', 'shear-pivot', 'shear-spring']) assert.ok(shears.getObjectByName(name), name);
  for (const name of ['shear-arm-a-handle', 'shear-arm-a-blade', 'shear-arm-b-handle', 'shear-arm-b-blade']) assert.ok(shears.getObjectByName(name), name);
  shears.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(shears);
  assert.ok(b.min.y >= -0.001, 'shears rest on the ground');
  assert.ok(b.max.x - b.min.x < 0.05, 'narrow when viewed from directly above the pivot axis');
  const span = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z);
  assert.ok(span > 0.12 && span < 0.25, 'about 20 cm overall length');
  const finishes = new Set();
  shears.traverse(o => { if (o.isMesh) { assert.ok(o.castShadow); assert.ok(o.receiveShadow); finishes.add(o.material.name); } });
  for (const name of ['shear-handle', 'shear-blade', 'shear-pivot']) assert.ok(finishes.has(name), name);
});

test('harvest bin is a grounded, ventilated stackable lug optionally loaded with grapes', () => {
  assert.equal(typeof createHarvestBin, 'function');
  const bin = createHarvestBin();
  assert.ok(bin instanceof THREE.Group);
  for (const name of ['bin-floor', 'bin-side--1', 'bin-side-1', 'bin-end--1', 'bin-end-1']) assert.ok(bin.getObjectByName(name), name);
  const ribs = []; bin.traverse(o => { if (o.name === 'bin-vent-rib') ribs.push(o); });
  assert.equal(ribs.length, 8, 'ventilation ribs on both long sides');
  bin.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(bin);
  assert.ok(b.min.y >= -0.001, 'bin rests on the ground');
  assert.ok(b.max.x - b.min.x > 0.5 && b.max.x - b.min.x < 0.7, 'about 0.6 m long');
  const grapes = bin.getObjectByName('bin-grapes');
  assert.ok(grapes?.isInstancedMesh && grapes.count === 24);
  const grapeBounds = new THREE.Box3().setFromObject(grapes);
  assert.ok(grapeBounds.max.y <= b.max.y + 0.001, 'grapes stay below the bin rim');
  const empty = createHarvestBin({ loaded: false });
  assert.equal(empty.getObjectByName('bin-grapes'), undefined);
  for (const cultivar of ['Chardonnay', 'Pinot Noir']) {
    const loadedBin = createHarvestBin({ cultivar });
    assert.equal(loadedBin.getObjectByName('bin-grapes').material.color.getHex(), CULTIVARS[cultivar].fruitColor);
  }
  assert.throws(() => createHarvestBin({ cultivar: 'toString' }), RangeError);
});

