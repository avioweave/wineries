import * as THREE from 'three';

/** Deterministic metres-in/metres-out site grade. The pad is level; the reserved
 * access corridor ramps continuously from its outer edge to the native grade.
 * This is a visualization, not cut/fill or road engineering. */
export function createGradedSite({heightAt, winery} = {}) {
  if (typeof heightAt !== 'function' || !winery?.footprint || !winery?.access) throw new TypeError('Expected heightAt and planned winery');
  const {footprint:f,access:a,x,z}=winery;
  const native=(px,pz)=>{
    const value=heightAt(px,pz);
    if (!Number.isFinite(value)) throw new RangeError('Terrain height must be finite');
    return value;
  };
  const pad=native(x,z), rampLength=a.to.x-a.from.x;
  if (!(rampLength>0)) throw new RangeError('Access must have positive length');
  const smooth=t=>{const v=Math.max(0,Math.min(1,t));return v*v*(3-2*v);};
  return (px,pz)=>{
    const base=native(px,pz);
    // 3 m shoulder blends natural ground to the platform, continuous at all edges.
    const dx=Math.max(f.minX-px,0,px-f.maxX), dz=Math.max(f.minY-pz,0,pz-f.maxY);
    const padWeight=1-smooth(Math.hypot(dx,dz)/3);
    const rampX=Math.max(a.from.x,Math.min(a.to.x,px));
    const ramp=pad+(native(a.to.x,pz)-pad)*(rampX-a.from.x)/rampLength;
    const laneDx=Math.max(a.from.x-px,0,px-a.to.x);
    const laneDz=Math.max(0,Math.abs(pz-a.from.y)-a.width/2);
    const laneWeight=1-smooth(Math.hypot(laneDx,laneDz)/2);
    return base*(1-Math.max(padWeight,laneWeight))+
      (padWeight>=laneWeight?pad:ramp)*Math.max(padWeight,laneWeight);
  };
}

/** Lit, tessellated ground matching the sampler used by the assets. */
export function createTerrainMesh({polygon,heightAt,step=2}={}) {
  if (!Array.isArray(polygon) || polygon.length<3 || polygon.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)) ||
    typeof heightAt!=='function' || !Number.isFinite(step) || step<0.5) throw new RangeError('Invalid terrain specification');
  const xs=polygon.map(p=>p.x), zs=polygon.map(p=>p.y);
  const minX=Math.min(...xs)-8,maxX=Math.max(...xs)+8,minZ=Math.min(...zs)-8,maxZ=Math.max(...zs)+8;
  const nx=Math.ceil((maxX-minX)/step), nz=Math.ceil((maxZ-minZ)/step);
  if(nx*nz>100000)throw new RangeError('Terrain grid exceeds limit');
  const geometry=new THREE.PlaneGeometry(maxX-minX,maxZ-minZ,nx,nz);
  geometry.rotateX(-Math.PI/2);geometry.translate((minX+maxX)/2,0,(minZ+maxZ)/2);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=heightAt(p.getX(i),p.getZ(i));
    if(!Number.isFinite(y))throw new RangeError('Terrain height must be finite');
    p.setY(i,y);
  }
  p.needsUpdate=true;geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x718358,roughness:1,side:THREE.DoubleSide}));
  mesh.name='graded-terrain';mesh.receiveShadow=true;return mesh;
}
