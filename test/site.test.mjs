import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVineyard, generateVineyardSite, parseSitePolygonJSON } from '../src/layout.mjs';
import * as THREE from 'three';
import { createWinery } from '../src/index.mjs';

const polygon = [
  {x:-50,y:-55},{x:40,y:-50},{x:55,y:-15},{x:52,y:42},
  {x:16,y:48},{x:12,y:24},{x:-15,y:48},{x:-45,y:43}
];
const input = { polygon, rowSpacing:8, vineSpacing:4, postSpacing:12, headland:3, angle:-13, accessWidth:4 };
const inside = (p, poly) => {
  let hit = false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[i], b=poly[j];
    if((a.y>p.y)!==(b.y>p.y) && p.x < (b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) hit=!hit;
  }
  return hit;
};
const edgeDistance = (p, poly) => Math.min(...poly.map((a,i) => {
  const b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
}));
const inRect=(p,r,padding=0)=>p.x>=r.minX-padding&&p.x<=r.maxX+padding&&p.y>=r.minY-padding&&p.y<=r.maxY+padding;

test('polygon site clips entire row segments and vine footprints within the headland', () => {
  const site=generateVineyardSite(input);
  assert.ok(site.rows.length>2 && site.vineCount>20);
  assert.equal(site.vineCount,site.rows.reduce((n,r)=>n+r.vines.length,0));
  assert.deepEqual(site,generateVineyardSite(input));
  for(const row of site.rows){
    assert.ok(row.posts.length>=2 && row.vines.length>0);
    for(const p of [...row.posts,...row.vines]){
      assert.ok(inside(p,polygon),`point outside ${JSON.stringify(p)}`);
      assert.ok(edgeDistance(p,polygon)>=input.headland+0.7-1e-5,`footprint violates headland ${JSON.stringify(p)}`);
    }
    for(const vine of row.vines)for(let i=0;i<24;i++){
      const a=i*Math.PI/12,p={x:vine.x+1.8*Math.cos(a),y:vine.y+1.8*Math.sin(a)};
      assert.ok(inside(p,polygon)&&edgeDistance(p,polygon)>=input.headland-1e-5,'whole vine canopy must stay behind headland');
    }
    for(let i=1;i<row.posts.length;i++)for(let t=0;t<=1;t+=0.025){
      const p={x:row.posts[i-1].x+(row.posts[i].x-row.posts[i-1].x)*t,y:row.posts[i-1].y+(row.posts[i].y-row.posts[i-1].y)*t};
      assert.ok(inside(p,polygon) && edgeDistance(p,polygon)>=input.headland+0.6,`wire outside safe corridor ${JSON.stringify(p)}`);
    }
  }
});

test('winery footprint and access corridor remain inside parcel and clear of vines',()=>{
  const site=generateVineyardSite(input);
  const {footprint,access}=site.winery;
  assert.ok(Number.isFinite(site.winery.x)&&Number.isFinite(site.winery.z));
  for(let x=footprint.minX;x<=footprint.maxX;x+=0.25)for(const y of [footprint.minY,footprint.maxY]) assert.ok(inside({x,y},polygon));
  for(let y=footprint.minY;y<=footprint.maxY;y+=0.25)for(const x of [footprint.minX,footprint.maxX]) assert.ok(inside({x,y},polygon));
  assert.ok(access.to.x>access.from.x && access.width>=4);
  for(const row of site.rows)for(const p of [...row.vines,...row.posts]){
    assert.ok(!inRect(p,footprint,0.8),'plant or post overlaps winery');
    assert.ok(!(p.x>=access.from.x-0.8 && p.x<=access.to.x+0.8 && Math.abs(p.y-access.from.y)<=access.width/2+0.8),'plant or post blocks access');
  }
});

test('rectangular estate keeps the whole winery, yard, and continuous access inside its outline',()=>{
  const rectangle=[{x:-36,y:-50},{x:36,y:-50},{x:36,y:50},{x:-36,y:50}];
  const site=generateVineyardSite({polygon:rectangle,rowSpacing:3,vineSpacing:2,headland:5,angle:-15,postSpacing:15});
  const {footprint,access,x,z}=site.winery;
  assert.ok(site.vineCount>0);
  assert.ok(footprint.minX<=x-8 && footprint.maxX>=x+16);
  assert.ok(footprint.minY<=z-10 && footprint.maxY>=z+10);
  for(let px=footprint.minX;px<=footprint.maxX;px+=0.25)for(const py of [footprint.minY,footprint.maxY]) assert.ok(inside({x:px,y:py},rectangle));
  for(let py=footprint.minY;py<=footprint.maxY;py+=0.25)for(const px of [footprint.minX,footprint.maxX]) assert.ok(inside({x:px,y:py},rectangle));
  for(let px=access.from.x;px<=access.to.x;px+=0.25)for(const py of [z-access.width/2,z+access.width/2]) assert.ok(inside({x:px,y:py},rectangle));
  assert.equal(access.from.x,footprint.maxX);
  for(const row of site.rows)for(const p of row.vines) assert.ok(!inRect(p,footprint,2.1));
});

test('all delivered winery machinery fits the reserved estate footprint',()=>{
  for(const site of [generateVineyardSite(input), generateVineyardSite({
    polygon:[{x:-36,y:-50},{x:36,y:-50},{x:36,y:50},{x:-36,y:50}],
    rowSpacing:3,vineSpacing:2,headland:5,angle:-15
  })]){
    const winery=createWinery({x:site.winery.x,z:site.winery.z,cultivar:'Riesling'});
    winery.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(winery),f=site.winery.footprint;
    assert.ok(bounds.min.x>=f.minX && bounds.max.x<=f.maxX);
    assert.ok(bounds.min.z>=f.minY && bounds.max.z<=f.maxY);
    for(const p of [{x:bounds.min.x,y:bounds.min.z},{x:bounds.max.x,y:bounds.max.z}]){
      assert.ok(inside(p,site.polygon));
    }
  }
});

test('rejects self-intersecting nonadjacent polygon edges but keeps concave rings legal',()=>{
  const crossing=[...polygon];crossing[5]={x:0,y:-70};
  assert.throws(()=>generateVineyardSite({...input,polygon:crossing}),/intersect/i);
  assert.throws(()=>generateVineyardSite({...input,polygon:[{x:0,y:0},{x:50,y:50},{x:0,y:50},{x:50,y:0}]}),/intersect/i);
  assert.throws(()=>generateVineyardSite({...input,polygon:[{x:0,y:0},{x:50,y:0},{x:50,y:50},{x:0,y:50},{x:30,y:0}]}),/intersect/i);
  assert.ok(generateVineyardSite(input).vineCount>0);
});

test('custom JSON accepts object or coordinate-pair vertices and removes a closing duplicate',()=>{
  assert.deepEqual(parseSitePolygonJSON(JSON.stringify(polygon)),polygon);
  assert.deepEqual(parseSitePolygonJSON(JSON.stringify([...polygon.map(p=>[p.x,p.y]),[polygon[0].x,polygon[0].y]])),polygon);
  assert.throws(()=>parseSitePolygonJSON('not json'),/invalid polygon JSON/i);
  assert.throws(()=>parseSitePolygonJSON(JSON.stringify([{x:0,y:0},{x:1,y:'bad'},{x:2,y:2}])),/finite/i);
});

test('legacy rectangular layout API remains unchanged',()=>{
  const prior=generateVineyard({width:24,length:40,rowSpacing:6,vineSpacing:4,headland:2});
  assert.equal(prior.vineCount,prior.rows.reduce((n,r)=>n+r.vines.length,0));
  assert.equal(prior.winery,undefined);
});
