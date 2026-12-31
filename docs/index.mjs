import * as THREE from 'three';
export { generateVineyard } from './layout.mjs';

// World coordinates are metres: layout {x,y} maps to THREE {x,0,z}.
const wood = new THREE.MeshStandardMaterial({ color: 0x987652, roughness: 0.88 });
const bark = new THREE.MeshStandardMaterial({ color: 0x58402b, roughness: 1 });
const wire = new THREE.MeshStandardMaterial({ color: 0xb6ada0, metalness: 0.55, roughness: 0.45 });
const wall = new THREE.MeshStandardMaterial({ color: 0xe6d9b9, roughness: 0.9 });
const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x8d4939, roughness: 0.78, side: THREE.DoubleSide });
const glass = new THREE.MeshStandardMaterial({ color: 0x8eb9bd, metalness: 0.22, roughness: 0.19, transparent: true, opacity: 0.83 });
const frame = new THREE.MeshStandardMaterial({ color: 0x3c342e, roughness: 0.72 });
const steel = new THREE.MeshStandardMaterial({ color: 0x9ba9a6, metalness: 0.78, roughness: 0.3 });
const foliage = {
  summer: new THREE.MeshStandardMaterial({ color: 0x4e783b, roughness: 0.95 }),
  autumn: new THREE.MeshStandardMaterial({ color: 0xa46232, roughness: 0.96 })
};
const postGeometry = new THREE.CylinderGeometry(0.085, 0.12, 2.5, 8);
const trunkGeometry = new THREE.CylinderGeometry(0.055, 0.095, 1.4, 7);
const canopyGeometry = new THREE.IcosahedronGeometry(1, 1);
const wireGeometry = new THREE.CylinderGeometry(0.015, 0.015, 1, 6);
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
function upright(p, y, sx, sy, sz) {
  position.set(p.x, y, p.y); rotation.identity(); scale.set(sx, sy, sz);
}
function between(a, b, height) {
  const start = new THREE.Vector3(a.x, height, a.y);
  const end = new THREE.Vector3(b.x, height, b.y);
  position.copy(start).add(end).multiplyScalar(0.5);
  scale.set(1, start.distanceTo(end), 1);
  rotation.setFromUnitVectors(unit, end.sub(start).normalize());
}
/** One reusable row at the absolute parcel coordinates provided by generateVineyard. */
export function createVineyardRow(row, { season = 'summer' } = {}) {
  if (!row || !Array.isArray(row.vines) || !Array.isArray(row.posts) || row.posts.length < 2 || !['summer', 'autumn', 'winter'].includes(season)) throw new RangeError('Invalid vineyard row or season');
  const group = new THREE.Group(); group.name = 'vineyard-row';
  instances(group, 'posts', postGeometry, wood, row.posts, p => upright(p, 1.25, 1, 1, 1));
  const spans = row.posts.slice(1).flatMap((p, i) => [[row.posts[i], p, 1.15], [row.posts[i], p, 1.95]]);
  instances(group, 'trellis-wires', wireGeometry, wire, spans, ([a, b, h]) => between(a, b, h));
  instances(group, 'vine-trunks', trunkGeometry, bark, row.vines, p => upright(p, 0.7, 1, 1, 1));
  // Cordons are real horizontal branches supported at the lower wire.
  const first = row.posts[0], last = row.posts.at(-1);
  const distance = Math.hypot(last.x - first.x, last.y - first.y);
  const direction = { x: (last.x - first.x) / distance, y: (last.y - first.y) / distance };
  const branches = row.vines.flatMap(p => [-1, 1].map(sign => [p, { x: p.x + sign * direction.x * 0.7, y: p.y + sign * direction.y * 0.7 }]));
  instances(group, 'vine-cordons', wireGeometry, bark, branches, ([a, b]) => between(a, b, 1.35));
  if (season !== 'winter') instances(group, 'vine-canopy', canopyGeometry, foliage[season], row.vines, p => upright(p, 1.65, 0.52, 0.52, 1.45));
  group.userData = { vineCount: row.vines.length, postCount: row.posts.length, season };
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
export function createWinery({ x = 0, z = 0 } = {}) {
  if (![x, z].every(Number.isFinite)) throw new RangeError('Winery location must be finite');
  const group = new THREE.Group(); group.name = 'winery'; group.position.set(x, 0, z);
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
  instances(group, 'barrels', barrelGeometry, wood, [{x:9,y:4},{x:10.5,y:4},{x:9,y:5.5},{x:10.5,y:5.5}], p => { position.set(p.x, 0.64, p.y); rotation.setFromAxisAngle(new THREE.Vector3(0,0,1), Math.PI / 2); scale.set(1,1,1); });
  const tankGeometry = new THREE.CylinderGeometry(1.08, 1.08, 3.5, 16);
  instances(group, 'tanks', tankGeometry, steel, [{x:10,y:-4},{x:13,y:-4}], p => { position.set(p.x, 1.8, p.y); rotation.identity(); scale.set(1,1,1); });
  mesh(group, 'processing-pad', new THREE.BoxGeometry(9, 0.12, 15), new THREE.MeshStandardMaterial({ color: 0xa8a397, roughness: 0.92 }), [10.5, 0.02, 0], false);
  group.userData = { width: 14, length: 17, ridgeHeight: 8.1, unit: 'metre' };
  return group;
}
