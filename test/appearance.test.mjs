import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { generateVineyard } from '../src/layout.mjs';
import { createVineyardRow, resolveVineAppearance, CULTIVARS } from '../src/index.mjs';

const row=generateVineyard({width:24,length:40,rowSpacing:8,vineSpacing:5,headland:3}).rows[0];

test('month drives northern-hemisphere dormant, bud, canopy, fruit and autumn geometry',()=>{
  const stages = {1:'dormant',3:'bud',6:'canopy',8:'fruit',10:'autumn',12:'dormant'};
  for(const [month,stage] of Object.entries(stages)){
    const group=createVineyardRow(row,{month:Number(month),cultivar:'Pinot Noir'});
    assert.equal(group.userData.stage,stage);
    assert.equal(resolveVineAppearance({month:Number(month),cultivar:'Pinot Noir'}).stage,stage);
    assert.equal(!!group.getObjectByName('vine-buds'),stage==='bud');
    if(stage==='bud'){
      const buds=group.getObjectByName('vine-buds');
      assert.ok(buds.geometry.parameters.radius>=0.24 && buds.count>=row.vines.length*5);
    }
    assert.equal(!!group.getObjectByName('vine-fruit'),stage==='fruit');
    assert.equal(!!group.getObjectByName('vine-canopy'),['canopy','fruit','autumn'].includes(stage));
    assert.equal(group.getObjectByName('posts').count,row.posts.length);
  }
});

test('four cultivar presets vary fruit and leaf form/tint and stylized shoulder timing',()=>{
  assert.deepEqual(Object.keys(CULTIVARS).sort(),['Cabernet Sauvignon','Chardonnay','Pinot Noir','Riesling'].sort());
  const profiles=Object.keys(CULTIVARS).map(cultivar=>resolveVineAppearance({month:8,cultivar}));
  assert.equal(new Set(profiles.map(p=>p.fruitColor)).size,4);
  assert.ok(new Set(profiles.map(p=>p.canopyScale)).size>1);
  assert.ok(new Set(profiles.map(p=>p.leafColor)).size>1);
  assert.notEqual(resolveVineAppearance({month:5,cultivar:'Cabernet Sauvignon'}).stage,
    resolveVineAppearance({month:5,cultivar:'Chardonnay'}).stage);
  for(const cultivar of Object.keys(CULTIVARS)){
    const group=createVineyardRow(row,{month:8,cultivar});
    const fruit=group.getObjectByName('vine-fruit');
    assert.ok(fruit?.isInstancedMesh && fruit.count>=row.vines.length*6);
    assert.equal(fruit.material.color.getHex(),CULTIVARS[cultivar].fruitColor);
    assert.ok(fruit.instanceMatrix.array.every(Number.isFinite));
    const canopy=group.getObjectByName('vine-canopy');
    assert.ok(canopy.instanceColor && canopy.material.map?.isDataTexture);
  }
});

test('every month resolves to an explicit and deterministic visual stage',()=>{
  for(let month=1;month<=12;month++){
    const first=resolveVineAppearance({month,cultivar:'Riesling'});
    assert.ok(['dormant','bud','canopy','fruit','autumn'].includes(first.stage));
    assert.deepEqual(first,resolveVineAppearance({month,cultivar:'Riesling'}));
    const group=createVineyardRow(row,{month,cultivar:'Riesling'});
    assert.equal(group.userData.stage,first.stage);
  }
});

test('legacy season option works and invalid month or cultivar is rejected',()=>{
  assert.equal(createVineyardRow(row,{season:'winter'}).getObjectByName('vine-canopy'),undefined);
  assert.ok(createVineyardRow(row,{season:'autumn'}).getObjectByName('vine-canopy'));
  for(const month of [0,13,1.5,NaN])assert.throws(()=>resolveVineAppearance({month}),RangeError);
  assert.throws(()=>resolveVineAppearance({month:7,cultivar:'toString'}),RangeError);
});
