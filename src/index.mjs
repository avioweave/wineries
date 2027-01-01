import * as THREE from 'three';
export { generateVineyard, generateVineyardSite, parseSitePolygonJSON } from './layout.mjs';
export { createGradedSite, createTerrainMesh } from './grade.mjs';

// Art-direction presets only: offsets are illustrative, not cultivar phenology data.
export const CULTIVARS = Object.freeze({
  'Cabernet Sauvignon': Object.freeze({ fruitColor:0x352f52, leafColor:0x416e38, canopyScale:1.1, spring:'late' }),
  'Chardonnay': Object.freeze({ fruitColor:0xc4b56d, leafColor:0x7b9650, canopyScale:0.95, spring:'early' }),
  'Pinot Noir': Object.freeze({ fruitColor:0x663a62, leafColor:0x5e7d3a, canopyScale:0.88, spring:'normal' }),
  'Riesling': Object.freeze({ fruitColor:0xb6c380, leafColor:0x72964a, canopyScale:1.03, spring:'normal' })
});
export function resolveVineAppearance({ month = 7, cultivar = 'Cabernet Sauvignon' } = {}) {
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Object.hasOwn(CULTIVARS, cultivar)) throw new RangeError('Invalid month or cultivar');
  const profile = CULTIVARS[cultivar];
  let stage = month <= 2 || month === 12 ? 'dormant'
    : month <= 4 ? 'bud' : month <= 7 ? 'canopy' : month <= 9 ? 'fruit' : 'autumn';
  if (month === 4 && profile.spring === 'early') stage = 'canopy';
  if (month === 5 && profile.spring === 'late') stage = 'bud';
  return { month, cultivar, stage, ...profile };
}


// World coordinates are metres: layout {x,y} maps to THREE {x,0,z}.
function woodGrainTexture() {
  const width = 32, height = 64, pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const grain = (x + Math.floor(2 * Math.sin(y * 0.35))) % 7;
    const tone = (x * 11 + y * 3) % 17;
    pixels.set([145 + tone - (grain === 0 ? 42 : 0), 105 + tone - (grain === 0 ? 27 : 0), 65 + tone, 255], (y * width + x) * 4);
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodGrainTexture(), roughness: 0.88 });
const bark = new THREE.MeshStandardMaterial({ color: 0x58402b, roughness: 1 });
const wire = new THREE.MeshStandardMaterial({ color: 0xb6ada0, metalness: 0.55, roughness: 0.45 });
const wall = new THREE.MeshStandardMaterial({ color: 0xe6d9b9, roughness: 0.9 });
function roofTileTexture() {
  const size = 64, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const row = Math.floor(y / 12), offsetX = (x + (row % 2) * 8) % 16;
    const mortar = y % 12 < 2 || offsetX < 2;
    const grain = (x * 13 + y * 19 + row * 11) % 24;
    const i = (y * size + x) * 4;
    pixels.set(mortar ? [67, 48, 45, 255] : [142 + grain, 77 + grain / 2, 55 + grain / 3, 255], i);
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 6); texture.needsUpdate = true;
  return texture;
}
const roofMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, map: roofTileTexture(), roughness: 0.78, side: THREE.DoubleSide });
const glass = new THREE.MeshStandardMaterial({ color: 0x8eb9bd, metalness: 0.22, roughness: 0.19, transparent: true, opacity: 0.83 });
const frame = new THREE.MeshStandardMaterial({ color: 0x3c342e, roughness: 0.72 });
const steel = new THREE.MeshStandardMaterial({ color: 0x9ba9a6, metalness: 0.78, roughness: 0.3 });
function mottledTexture() {
  const width = 32, height = 32, pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const value = 155 + ((x * 23 + y * 31 + x * y * 7) % 94);
    const i = (y * width + x) * 4;
    pixels.set([value, Math.min(255, value + 12), value - 10, 255], i);
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
const leafTexture = mottledTexture();
const foliage = {
  summer: new THREE.MeshStandardMaterial({ color: 0xffffff, map: leafTexture, roughness: 0.95 }),
  autumn: new THREE.MeshStandardMaterial({ color: 0xffffff, map: leafTexture, roughness: 0.96 })
};
const fruitMaterials = Object.fromEntries(Object.entries(CULTIVARS).map(([name, profile]) => [name,
  new THREE.MeshStandardMaterial({ color: profile.fruitColor, roughness: 0.72 })]));
const budMaterial = new THREE.MeshStandardMaterial({color:0xb5dc4e,roughness:0.85});
const berryGeometry = new THREE.SphereGeometry(0.038, 7, 6);
const fruitStemGeometry = new THREE.CylinderGeometry(0.009, 0.012, 0.16, 5);
const budGeometry = new THREE.IcosahedronGeometry(0.27, 0);
const postGeometry = new THREE.CylinderGeometry(0.15, 0.19, 2.5, 8);
const braceGeometry = new THREE.CylinderGeometry(0.085, 0.1, 1, 8);
const trunkGeometry = new THREE.CylinderGeometry(0.055, 0.095, 1.4, 7);
const canopyGeometry = new THREE.IcosahedronGeometry(1, 1);
const wireGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
const unit = new THREE.Vector3(0, 1, 0);
const transform = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
function instances(group, name, geometry, material, points, pose) {
  if (!points.length) return;
  const mesh = new THREE.InstancedMesh(geometry, material, points.length);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  points.forEach((p, i) => { pose(p, position, rotation, scale); transform.compose(position, rotation, scale); mesh.setMatrixAt(i, transform); });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
}
function sampledHeight(heightAt,x,z) {
  const y=heightAt(x,z);
  if(!Number.isFinite(y))throw new RangeError('Terrain height must be finite');
  return y;
}
function upright(p, y, sx, sy, sz, heightAt) {
  position.set(p.x, y + sampledHeight(heightAt,p.x,p.y), p.y); rotation.identity(); scale.set(sx, sy, sz);
}
function between(a, b, height, heightAt) {
  const start = new THREE.Vector3(a.x, height + sampledHeight(heightAt,a.x,a.y), a.y);
  const end = new THREE.Vector3(b.x, height + sampledHeight(heightAt,b.x,b.y), b.y);
  position.copy(start).add(end).multiplyScalar(0.5);
  scale.set(1, start.distanceTo(end), 1);
  rotation.setFromUnitVectors(unit, end.sub(start).normalize());
}
/** One reusable row at the absolute parcel coordinates provided by generateVineyard. */
export function createVineyardRow(row, { season = 'summer', month, cultivar = 'Cabernet Sauvignon', heightAt = () => 0 } = {}) {
  if (!row || !Array.isArray(row.vines) || !Array.isArray(row.posts) || row.posts.length < 2 || !['summer', 'autumn', 'winter'].includes(season)) throw new RangeError('Invalid vineyard row or season');
  const appearance = month === undefined ? null : resolveVineAppearance({month,cultivar});
  const stage = appearance?.stage || (season === 'winter' ? 'dormant' : season === 'autumn' ? 'autumn' : 'canopy');
  const group = new THREE.Group(); group.name = 'vineyard-row';
  instances(group, 'posts', postGeometry, wood, row.posts, p => upright(p, 1.25, 1, 1, 1, heightAt));
  const spans = row.posts.slice(1).flatMap((p, i) => [[row.posts[i], p, 1.15], [row.posts[i], p, 1.95]]);
  instances(group, 'trellis-wires', wireGeometry, wire, spans, ([a, b, h]) => between(a, b, h, heightAt));
  instances(group, 'vine-trunks', trunkGeometry, bark, row.vines, p => upright(p, 0.7, 1, 1, 1, heightAt));
  // Cordons are real horizontal branches supported at the lower wire.
  const first = row.posts[0], last = row.posts.at(-1);
  const distance = Math.hypot(last.x - first.x, last.y - first.y);
  const direction = { x: (last.x - first.x) / distance, y: (last.y - first.y) / distance };
  const braces = [[first, -1], [last, 1]];
  instances(group, 'end-braces', braceGeometry, wood, braces, ([post, sign]) => {
    const top = new THREE.Vector3(post.x, 1.85+sampledHeight(heightAt,post.x,post.y), post.y);
    const fx=post.x + direction.x * sign * 2, fz=post.y + direction.y * sign * 2;
    const foot = new THREE.Vector3(fx, 0.12+sampledHeight(heightAt,fx,fz), fz);
    position.copy(top).add(foot).multiplyScalar(0.5);
    scale.set(1, top.distanceTo(foot), 1);
    rotation.setFromUnitVectors(unit, top.sub(foot).normalize());
  });
  const branches = row.vines.flatMap(p => [-1, 1].map(sign => [p, { x: p.x + sign * direction.x * 1.5, y: p.y + sign * direction.y * 1.5 }]));
  instances(group, 'vine-cordons', wireGeometry, bark, branches, ([a, b]) => between(a, b, 1.35, heightAt));
  const profile = appearance || CULTIVARS[cultivar] || CULTIVARS['Cabernet Sauvignon'];
  if (stage === 'bud') {
    const buds = row.vines.flatMap(p => [-1.1,-0.55,0,0.55,1.1].map((along,j) => ({
      x:p.x+direction.x*along,z:p.y+direction.y*along,y:1.43+(j%2)*0.08
    })));
    instances(group, 'vine-buds', budGeometry, budMaterial, buds, p => {
      position.set(p.x,p.y+sampledHeight(heightAt,p.x,p.z),p.z);rotation.identity();scale.set(profile.canopyScale,0.8,profile.canopyScale);
    });
  }
  if (['canopy','fruit','autumn'].includes(stage)) {
    // Seven overlapping lobes on each woody cordon, not a single sphere at the trunk.
    const lobes = row.vines.flatMap((p, i) => [-1.35, -0.95, -0.5, 0, 0.5, 0.95, 1.35].map((along, j) => ({
      x: p.x + direction.x * along + direction.y * (j % 2 ? 0.12 : -0.1),
      z: p.y + direction.y * along - direction.x * (j % 2 ? 0.12 : -0.1),
      y: 1.58 + ((i + j * 3) % 4) * 0.12,
      size: (0.88 + ((i * 7 + j * 3) % 5) * 0.055) * profile.canopyScale,
      color: stage === 'autumn' ? [0xb56e32, 0x996334, 0xc18b42, 0x846737][(i + j) % 4] : profile.leafColor
    })));
    const leaves = instances(group, 'vine-canopy', canopyGeometry, foliage[stage === 'autumn' ? 'autumn' : 'summer'], lobes, p => {
      position.set(p.x, p.y+sampledHeight(heightAt,p.x,p.z), p.z); rotation.identity(); scale.set(0.55 * p.size, 0.36 * p.size, 0.57 * p.size);
    });
    lobes.forEach((p, i) => leaves.setColorAt(i, new THREE.Color(p.color).multiplyScalar(0.86 + (i % 4) * 0.055)));
    leaves.instanceColor.needsUpdate = true;
  }
  if (stage === 'fruit') {
    // Small conical bunches hang under both faces of the fruiting wire.
    const bunches = row.vines.flatMap(p => [-0.8, 0.8].flatMap(along => [-1, 1].map(side => ({
      x: p.x + direction.x * along + direction.y * side * 0.38,
      z: p.y + direction.y * along - direction.x * side * 0.38
    }))));
    instances(group, 'fruit-stems', fruitStemGeometry, bark, bunches, p => {
      position.set(p.x, 1.46+sampledHeight(heightAt,p.x,p.z), p.z); rotation.identity(); scale.setScalar(1);
    });
    const berries = bunches.flatMap((p, bunch) => [[7, 0.055, 1.35], [5, 0.05, 1.29], [3, 0.035, 1.23], [1, 0, 1.17]]
      .flatMap(([count, radius, height]) => Array.from({length:count}, (_, j) => {
        const theta = 2 * Math.PI * (j / count + (bunch % 3) / 9);
        const along = radius * Math.cos(theta), across = radius * Math.sin(theta);
        return {x:p.x + direction.x * along + direction.y * across,
          z:p.z + direction.y * along - direction.x * across, y:height};
      })));
    instances(group, 'vine-fruit', berryGeometry, fruitMaterials[cultivar], berries, p => {
      position.set(p.x,p.y+sampledHeight(heightAt,p.x,p.z),p.z); rotation.identity(); scale.setScalar(profile.canopyScale);
    });
  }
  group.userData = { vineCount: row.vines.length, postCount: row.posts.length, season, stage, cultivar, month };
  return group;
}
/** A THREE.Group of rows, preserving the metre-based layout and deterministic order. */
export function createVineyard(layout, options = {}) {
  if (!layout || !Array.isArray(layout.rows)) throw new TypeError('Expected generateVineyard layout');
  const group = new THREE.Group(); group.name = 'vineyard';
  for (const row of layout.rows) group.add(createVineyardRow(row, options));
  group.userData = { vineCount: layout.vineCount, rowCount: layout.rows.length };
  return group;
}
function mesh(group, name, geometry, material, xyz, shadow = true) {
  const item = new THREE.Mesh(geometry, material);
  item.name = name; item.position.set(...xyz); item.castShadow = shadow; item.receiveShadow = true; group.add(item);
  return item;
}
/** Winery with a gabled tiled roof, glazed doors, windows and exterior processing yard. */
export function createWinery({ x = 0, z = 0, month, cultivar = 'Cabernet Sauvignon', heightAt = () => 0 } = {}) {
  if (![x, z].every(Number.isFinite) || !Object.hasOwn(CULTIVARS, cultivar)) throw new RangeError('Winery location or cultivar must be valid');
  const loaded = month === undefined || resolveVineAppearance({month,cultivar}).stage === 'fruit';
  const group = new THREE.Group(); group.name = 'winery'; group.position.set(x, sampledHeight(heightAt,x,z), z);
  mesh(group, 'walls', new THREE.BoxGeometry(14, 5.2, 17), wall, [0, 2.6, 0]);
  // Triangular gables enclose the real pitched roof at both ends.
  const gableShape = new THREE.Shape(); gableShape.moveTo(-7, 0); gableShape.lineTo(7, 0); gableShape.lineTo(0, 2.9); gableShape.closePath();
  for (const end of [-1, 1]) mesh(group, `gable-${end}`, new THREE.ShapeGeometry(gableShape), wall, [0, 5.2, end * 8.52]).rotation.y = end === 1 ? 0 : Math.PI;
  const slope = Math.atan2(2.9, 7.6);
  for (const side of [-1, 1]) {
    const panel = mesh(group, side < 0 ? 'roof-left' : 'roof-right', new THREE.BoxGeometry(Math.hypot(7.6, 2.9), 0.22, 18.2), roofMaterial, [side * 3.8, 6.65, 0]);
    panel.rotation.z = -side * slope;
  }
  mesh(group, 'door-recess', new THREE.BoxGeometry(2.8, 3.5, 0.08), frame, [0, 1.78, 8.56]);
  mesh(group, 'entrance', new THREE.BoxGeometry(2.9, 3.55, 0.12), glass, [0, 1.78, 8.67]);
  mesh(group, 'door-mullion', new THREE.BoxGeometry(0.1, 3.65, 0.16), frame, [0, 1.8, 8.76]);
  mesh(group, 'door-header', new THREE.BoxGeometry(3.15, 0.16, 0.22), frame, [0, 3.62, 8.76]);
  for (const side of [-1, 1]) {
    mesh(group, `door-frame-${side}`, new THREE.BoxGeometry(0.12, 3.75, 0.2), frame, [side * 1.5, 1.88, 8.72]);
    mesh(group, `window-${side}`, new THREE.BoxGeometry(2.1, 1.7, 0.1), glass, [side * 4.75, 3.0, 8.62]);
    mesh(group, `lintel-${side}`, new THREE.BoxGeometry(2.3, 0.14, 0.19), frame, [side * 4.75, 3.92, 8.7]);
  }
  // Named aggregate holds multiple panes so callers can find glazing without relying on child order.
  const windows = group.getObjectByName('window--1'); windows.name = 'windows';
  const barrelGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1.25, 12);
  mesh(group, 'barrel-rack', new THREE.BoxGeometry(4.4, 0.2, 3.7), frame, [9.75, 0.2, 4.75]);
  const barrelPositions = [{x:9,y:4},{x:10.5,y:4},{x:9,y:5.5},{x:10.5,y:5.5}];
  instances(group, 'barrels', barrelGeometry, wood, barrelPositions, p => { position.set(p.x, 0.79, p.y); rotation.setFromAxisAngle(new THREE.Vector3(0,0,1), Math.PI / 2); scale.set(1,1,1); });
  const barrelHoopGeometry = new THREE.TorusGeometry(0.5, 0.035, 7, 16);
  instances(group, 'barrel-hoops', barrelHoopGeometry, steel, barrelPositions.flatMap(p => [-0.43, 0.43].map(dx => [p.x + dx, p.y])), ([px, pz]) => {
    position.set(px, 0.79, pz); rotation.setFromAxisAngle(new THREE.Vector3(0,1,0), Math.PI / 2); scale.set(1,1,1);
  });
  const tankGeometry = new THREE.CylinderGeometry(1.08, 1.08, 3.5, 16);
  const tankPositions = [{x:10,y:-4},{x:13,y:-4}];
  instances(group, 'tanks', tankGeometry, steel, tankPositions, p => { position.set(p.x, 1.8, p.y); rotation.identity(); scale.set(1,1,1); });
  const hoopGeometry = new THREE.TorusGeometry(1.1, 0.045, 8, 20);
  instances(group, 'tank-hoops', hoopGeometry, frame, tankPositions.flatMap(p => [0.75, 2.9].map(y => [p.x, y, p.y])), ([px, py, pz]) => {
    position.set(px, py, pz); rotation.setFromAxisAngle(new THREE.Vector3(1,0,0), Math.PI / 2); scale.set(1,1,1);
  });
  mesh(group, 'processing-pad', new THREE.BoxGeometry(9, 0.12, 15), new THREE.MeshStandardMaterial({ color: 0xa8a397, roughness: 0.92 }), [10.5, 0.02, 0], false);
  const hopperMetal = new THREE.MeshStandardMaterial({color:0x637e7a,metalness:0.65,roughness:0.38,side:THREE.DoubleSide});
  mesh(group, 'crush-hopper', new THREE.CylinderGeometry(1.2, 0.33, 1.25, 16, 1, true), hopperMetal, [10, 2.15, 0.6]);
  mesh(group, 'hopper-rim', new THREE.TorusGeometry(1.2, 0.065, 8, 24), steel, [10, 2.78, 0.6]).rotation.x = Math.PI/2;
  mesh(group, 'hopper-interior', new THREE.CylinderGeometry(1.08, 1.08, 0.04, 20), frame, [10, 2.59, 0.6]);
  const supportPoints = [{x:9.3,y:0},{x:10.7,y:0},{x:9.3,y:1.2},{x:10.7,y:1.2}];
  instances(group, 'hopper-supports', new THREE.CylinderGeometry(0.065, 0.075, 1.4, 7), steel, supportPoints, p => {
    position.set(p.x, 0.82, p.y); rotation.identity(); scale.set(1,1,1);
  });
  mesh(group, 'hopper-crossbar', new THREE.BoxGeometry(1.55, 0.14, 0.16), steel, [10, 1.52, 0.6]);
  if (loaded) instances(group, 'grape-load', new THREE.IcosahedronGeometry(0.18, 0), fruitMaterials[cultivar],
    [{x:9.55,y:0.45},{x:10,y:0.1},{x:10.35,y:0.65},{x:9.9,y:0.9},{x:10.45,y:0.15}], p => {
      position.set(p.x, 2.69, p.y); rotation.identity(); scale.set(1,1,1);
    });
  // An open intake bin feeds a raised, guarded belt into the crush hopper.
  const intake = new THREE.Group(); intake.name = 'intake-bin'; group.add(intake);
  const binMetal = new THREE.MeshStandardMaterial({color:0x47605a,metalness:0.35,roughness:0.56});
  mesh(intake,'bin-floor',new THREE.BoxGeometry(1.45,0.09,1.25),binMetal,[13.35,0.44,4.15]);
  for (const side of [-1,1]) mesh(intake,`bin-side-${side}`,new THREE.BoxGeometry(0.09,0.6,1.3),binMetal,[13.35+side*0.7,0.77,4.15]);
  mesh(intake,'bin-back',new THREE.BoxGeometry(1.45,0.6,0.09),binMetal,[13.35,0.77,4.8]);
  const intakeGrapes = Array.from({length:18},(_,i)=>({
    x:12.89+(i%6)*0.18, y:0.85+(i%2)*0.08, z:4.0+Math.floor(i/6)*0.22
  }));
  if (loaded) instances(intake,'intake-grapes',new THREE.IcosahedronGeometry(0.09,0),fruitMaterials[cultivar],intakeGrapes,p=>{
    position.set(p.x,p.y,p.z);rotation.identity();scale.setScalar(1);
  });
  const start=new THREE.Vector3(13.2,0.87,3.78), end=new THREE.Vector3(10.72,2.45,1.0);
  const conveyor=new THREE.Group(); conveyor.name='intake-conveyor'; conveyor.position.copy(start).add(end).multiplyScalar(0.5);
  const run=end.clone().sub(start); conveyor.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),run.clone().normalize()); group.add(conveyor);
  mesh(conveyor,'conveyor-belt',new THREE.BoxGeometry(0.82,0.1,run.length()),
    new THREE.MeshStandardMaterial({color:0x353b37,roughness:0.95}),[0,0,0]);
  const rails=new THREE.Group();rails.name='conveyor-rails';conveyor.add(rails);
  for(const side of [-1,1]) mesh(rails,`belt-guard-${side}`,new THREE.BoxGeometry(0.07,0.3,run.length()),steel,[side*0.45,0.19,0]);
  const legs=[{x:13.2,y:3.78,h:0.82},{x:11.65,y:2.02,h:1.8}];
  instances(group,'conveyor-legs',new THREE.CylinderGeometry(0.045,0.06,1,6),steel,legs,p=>{
    position.set(p.x,p.h/2,p.y);rotation.identity();scale.set(1,p.h,1);
  });
  mesh(group,'crusher-housing',new THREE.CylinderGeometry(0.83,0.72,0.96,16),steel,[10,0.97,0.6]);
  mesh(group,'crusher-drive',new THREE.CylinderGeometry(0.28,0.28,0.65,12),frame,[10.1,0.89,0.6]).rotation.z=Math.PI/2;
  // Exterior transfer line makes the crush-to-tank route visible, without simulating flow.
  const pump=new THREE.Group();pump.name='transfer-pump';group.add(pump);
  mesh(pump,'pump-body',new THREE.CylinderGeometry(0.27,0.27,0.68,12),binMetal,[12.3,0.77,-1.28]).rotation.z=Math.PI/2;
  mesh(pump,'pump-base',new THREE.BoxGeometry(0.8,0.15,0.75),frame,[12.3,0.24,-1.28]);
  const pipe=new THREE.Group();pipe.name='transfer-line';group.add(pipe);
  const pipeRun=(name,a,b)=>{
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
    const segment=mesh(pipe,name,new THREE.CylinderGeometry(0.075,0.075,from.distanceTo(to),8),steel,
      from.clone().add(to).multiplyScalar(0.5).toArray());
    segment.quaternion.setFromUnitVectors(unit,to.sub(from).normalize());
  };
  pipeRun('crusher-outlet',[10.75,0.87,0.6],[12.3,0.77,-1.28]);
  pipeRun('pump-feed',[12.3,0.77,-1.28],[12.3,0.85,-2.3]);
  pipeRun('tank-feed',[12.3,0.85,-2.3],[10.5,1.05,-3.1]);
  group.userData = { width: 14, length: 17, ridgeHeight: 8.1, unit: 'metre' };
  return group;
}

const shearMaterials = {
  handle: new THREE.MeshStandardMaterial({ name: 'shear-handle', color: 0xc24a26, roughness: 0.72 }),
  blade: new THREE.MeshStandardMaterial({ name: 'shear-blade', color: 0xb9c3c6, metalness: 0.85, roughness: 0.3 }),
  pivot: new THREE.MeshStandardMaterial({ name: 'shear-pivot', color: 0x2c2c2c, metalness: 0.6, roughness: 0.45 }),
};
/** Handheld bypass pruning shears, grounded at y=0, lying flat, about 20 cm long. */
export function createPruningShears() {
  const shears = new THREE.Group(); shears.name = 'pruning-shears';
  const arm = (name, angle, bladeColorIsSteel) => {
    const side = new THREE.Group(); side.name = name; side.rotation.y = angle; shears.add(side);
    mesh(side, `${name}-handle`, new THREE.CapsuleGeometry(0.008, 0.078, 4, 8), shearMaterials.handle, [0, 0.009, -0.075]).rotation.x = Math.PI / 2;
    mesh(side, `${name}-blade`, new THREE.ConeGeometry(0.012, 0.08, 10), shearMaterials.blade, [0, 0.013, 0.045]).rotation.x = -Math.PI / 2;
    return side;
  };
  arm('shear-arm-a', 0.12, true);
  arm('shear-arm-b', -0.12, false);
  mesh(shears, 'shear-pivot', new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12), shearMaterials.pivot, [0, 0.009, 0]).rotation.x = Math.PI / 2;
  mesh(shears, 'shear-spring', new THREE.TorusGeometry(0.014, 0.0025, 6, 14), shearMaterials.pivot, [0, 0.009, -0.04]).rotation.x = Math.PI / 2;
  return shears;
}

const binPlastic = new THREE.MeshStandardMaterial({ name: 'bin-harvest-plastic', color: 0xe0a82c, roughness: 0.65 });
/** Stackable vineyard harvest lug/bin, grounded at y=0, about 0.6 x 0.3 x 0.4 m, optionally loaded with grapes. */
export function createHarvestBin({ cultivar = 'Cabernet Sauvignon', loaded = true } = {}) {
  if (!Object.hasOwn(CULTIVARS, cultivar)) throw new RangeError('Unknown cultivar');
  const bin = new THREE.Group(); bin.name = 'harvest-bin';
  mesh(bin, 'bin-floor', new THREE.BoxGeometry(0.6, 0.03, 0.4), binPlastic, [0, 0.015, 0]);
  for (const [name, x] of [['bin-side--1', -0.285], ['bin-side-1', 0.285]]) mesh(bin, name, new THREE.BoxGeometry(0.03, 0.28, 0.4), binPlastic, [x, 0.155, 0]);
  for (const [name, z] of [['bin-end--1', -0.185], ['bin-end-1', 0.185]]) mesh(bin, name, new THREE.BoxGeometry(0.6, 0.28, 0.03), binPlastic, [0, 0.155, z]);
  // Ventilation ribs on both long sides read as a real stackable produce lug, not a plain box.
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) mesh(bin, 'bin-vent-rib', new THREE.BoxGeometry(0.032, 0.02, 0.38), binPlastic,
    [side * 0.285, 0.07 + i * 0.06, 0]);
  for (const side of [-1, 1]) mesh(bin, 'bin-handle', new THREE.TorusGeometry(0.045, 0.009, 6, 14), binPlastic, [side * 0.285, 0.23, 0]).rotation.z = Math.PI / 2;
  if (loaded) {
    const grapes = Array.from({ length: 24 }, (_, i) => ({
      x: -0.22 + (i % 6) * 0.088, y: 0.2 + (Math.floor(i / 6) % 2) * 0.03, z: -0.13 + Math.floor(i / 6) * 0.09,
    }));
    instances(bin, 'bin-grapes', new THREE.IcosahedronGeometry(0.03, 0), fruitMaterials[cultivar], grapes, p => {
      position.set(p.x, p.y, p.z); rotation.identity(); scale.setScalar(1);
    });
  }
  return bin;
}
