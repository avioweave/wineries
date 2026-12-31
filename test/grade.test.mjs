import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { generateVineyardSite } from '../src/site.mjs';
import { createVineyard, createWinery, createGradedSite, createTerrainMesh } from '../src/index.mjs';

const polygon=[{x:-52,y:-55},{x:42,y:-52},{x:55,y:-16},{x:52,y:44},{x:17,y:49},{x:12,y:25},{x:-16,y:48},{x:-47,y:44}];
const layout=generateVineyardSite({polygon,rowSpacing:5,vineSpacing:3,postSpacing:11,headland:5,angle:-15});
const raw=(x,z)=>0.075*x+0.035*z+0.35*Math.sin(x/15)*Math.cos(z/18);
const oracle=(x,z)=>0.075*x+0.035*z;
const matrixPosition=(mesh,i)=>{const m=new THREE.Matrix4(),p=new THREE.Vector3();mesh.getMatrixAt(i,m);return p.setFromMatrixPosition(m);};

test('grade sampler levels the full winery footprint and connects the entire access corridor without changing 2D layout',()=>{
  const before=JSON.stringify(layout);
  const grade=createGradedSite({heightAt:oracle,winery:layout.winery});
  const {footprint:f,access:a}=layout.winery, pad=oracle(layout.winery.x,layout.winery.z);
  for(let x=f.minX;x<=f.maxX;x+=0.5)for(const z of [f.minY,f.maxY])assert.ok(Math.abs(grade(x,z)-pad)<1e-8);
  for(let z=f.minY;z<=f.maxY;z+=0.5)for(const x of [f.minX,f.maxX])assert.ok(Math.abs(grade(x,z)-pad)<1e-8);
  for(let x=a.from.x;x<=a.to.x;x+=0.5)for(const z of [a.from.y-a.width/2,a.from.y+a.width/2]){
    const t=(x-a.from.x)/(a.to.x-a.from.x), expected=pad+(oracle(a.to.x,z)-pad)*t;
    assert.ok(Math.abs(grade(x,z)-expected)<1e-8,`access edge ${x},${z}`);
  }
  assert.equal(JSON.stringify(layout),before);
  assert.equal(grade(-40,-40),oracle(-40,-40));
  assert.throws(()=>createGradedSite({heightAt:()=>Infinity,winery:layout.winery}),/finite/i);
});

test('graded trellis feet, vine roots, wires and canopies track independently sampled slope',()=>{
  const vineyard=createVineyard(layout,{heightAt:oracle,month:8});
  const row=layout.rows[0], group=vineyard.children[0];
  for(const [name,points,offset] of [['posts',row.posts,1.25],['vine-trunks',row.vines,0.7]]){
    const mesh=group.getObjectByName(name);
    points.forEach((p,i)=>assert.ok(Math.abs(matrixPosition(mesh,i).y-(oracle(p.x,p.y)+offset))<1e-5,`${name} ${i}`));
  }
  const first=matrixPosition(group.getObjectByName('trellis-wires'),0);
  assert.ok(Math.abs(first.y-(oracle(row.posts[0].x,row.posts[0].y)+oracle(row.posts[1].x,row.posts[1].y))/2-1.15)<1e-5);
  const canopy=matrixPosition(group.getObjectByName('vine-canopy'),0);
  assert.ok(Math.abs(canopy.y-1.58-oracle(canopy.x,canopy.z))<0.03);
  assert.ok(group.getObjectByName('end-braces').count===2);
});

test('winery and its processing machinery rest on one level pad, terrain conforms to grade',()=>{
  const grade=createGradedSite({heightAt:oracle,winery:layout.winery});
  const building=createWinery({...layout.winery,heightAt:grade});
  assert.ok(Math.abs(building.position.y-grade(layout.winery.x,layout.winery.z))<1e-8);
  const terrain=createTerrainMesh({polygon,heightAt:grade,step:2});
  const pos=terrain.geometry.attributes.position;
  assert.ok(pos.count>500);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    assert.ok(Math.abs(y-grade(x,z))<1e-5,`terrain ${i}`);
  }
  assert.ok(terrain.geometry.attributes.normal.array.every(Number.isFinite));
  assert.throws(()=>createVineyard(layout,{heightAt:()=>NaN}),/finite/i);
});
