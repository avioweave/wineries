// Plan in the same metre-based {x,y} plane as generateVineyard. A conservative
// quarter-metre sampling grid keeps every continuous trellis span inside the
// buffered polygon, including at concave notches (not merely its endpoints).
const STEP = 0.25;
const VINE_RADIUS = 2.1; // cordon (1.5 m) plus largest stylized canopy lobe
export function parseSitePolygonJSON(text) {
  let raw;
  try { raw = JSON.parse(text); }
  catch (error) { throw new SyntaxError(`Invalid polygon JSON: ${error.message}`); }
  if (!Array.isArray(raw) || raw.length < 3) throw new RangeError('Polygon JSON needs at least three vertices');
  const points = raw.map(p => Array.isArray(p) ? {x:p[0],y:p[1]} : {x:p?.x,y:p?.y});
  if (points.some(p => typeof p.x !== 'number' || typeof p.y !== 'number' || !Number.isFinite(p.x) || !Number.isFinite(p.y)))
    throw new RangeError('Polygon vertices must have finite numeric x and y coordinates');
  if (points.length > 3 && points[0].x === points.at(-1).x && points[0].y === points.at(-1).y) points.pop();
  if (points.length < 3) throw new RangeError('Polygon JSON needs at least three distinct vertices');
  return points;
}
const segmentsIntersect = (a,b,c,d) => {
  const cross = (p,q,r) => (q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  const abC=cross(a,b,c),abD=cross(a,b,d),cdA=cross(c,d,a),cdB=cross(c,d,b);
  const on = (p,q,r) => r.x>=Math.min(p.x,q.x)-1e-9 && r.x<=Math.max(p.x,q.x)+1e-9 &&
    r.y>=Math.min(p.y,q.y)-1e-9 && r.y<=Math.max(p.y,q.y)+1e-9;
  return (abC*abD<0 && cdA*cdB<0) ||
    (Math.abs(abC)<1e-9 && on(a,b,c)) || (Math.abs(abD)<1e-9 && on(a,b,d)) ||
    (Math.abs(cdA)<1e-9 && on(c,d,a)) || (Math.abs(cdB)<1e-9 && on(c,d,b));
};
const pointInside = (p, polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
};
const edgeDistance = (p, polygon) => {
  let min = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    min = Math.min(min, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy));
  }
  return min;
};
const inRect = (p, r, padding = 0) => p.x >= r.minX - padding && p.x <= r.maxX + padding && p.y >= r.minY - padding && p.y <= r.maxY + padding;
const intervalsAtY = (polygon, y) => {
  const hits = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    if ((a.y > y) !== (b.y > y)) hits.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
  }
  return hits.sort((a, b) => a - b);
};
function placeWinery(polygon, accessWidth) {
  const ys = [0]; for (let k = 1; k <= 12; k++) ys.push(-k * 5, k * 5);
  for (const y of ys) {
    const hits = intervalsAtY(polygon, y);
    for (let k = hits.length - 2; k >= 0; k -= 2) {
      const boundary = hits[k + 1];
      for (let retreat = 0; retreat <= 12; retreat += 2) {
        const x = boundary - 23 - retreat;
        const footprint = { minX: x - 8, maxX: x + 16, minY: y - 10, maxY: y + 10 };
        const access = { from: { x: footprint.maxX, y }, to: { x: boundary - 0.55, y }, width: accessWidth };
        if (access.to.x <= access.from.x + 1) continue;
        let valid = true;
        for (let px = footprint.minX; px <= footprint.maxX + STEP / 2 && valid; px += STEP) {
          for (const py of [footprint.minY, footprint.maxY]) {
            const p = { x: px, y: py };
            if (!pointInside(p, polygon) || edgeDistance(p, polygon) < 0.4) valid = false;
          }
        }
        for (let py = footprint.minY; py <= footprint.maxY + STEP / 2 && valid; py += STEP) {
          for (const px of [footprint.minX, footprint.maxX]) {
            const p = { x: px, y: py };
            if (!pointInside(p, polygon) || edgeDistance(p, polygon) < 0.4) valid = false;
          }
        }
        for (let px = access.from.x; px <= access.to.x && valid; px += STEP) {
          for (const py of [y - accessWidth / 2, y + accessWidth / 2]) if (!pointInside({x:px,y:py}, polygon)) valid = false;
        }
        if (valid) return { x, z: y, footprint, access };
      }
    }
  }
  throw new RangeError('No winery footprint and access lane fit inside the site');
}

/** Irregular simple polygon site; rows/points share generateVineyard's coordinate contract. */
export function generateVineyardSite({ polygon, rowSpacing, vineSpacing, postSpacing = 12, headland = 3, angle = 0, accessWidth = 4 } = {}) {
  if (!Array.isArray(polygon) || polygon.length < 3 || polygon.some(p => !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) ||
      [rowSpacing, vineSpacing, postSpacing, accessWidth].some(n => !Number.isFinite(n) || n <= 0) ||
      !Number.isFinite(headland) || headland < 0 || !Number.isFinite(angle)) throw new RangeError('Invalid polygon site dimensions');
  const area = polygon.reduce((n, p, i) => n + p.x * polygon[(i + 1) % polygon.length].y - p.y * polygon[(i + 1) % polygon.length].x, 0) / 2;
  if (polygon.some((p,i) => Math.hypot(p.x-polygon[(i+1)%polygon.length].x,p.y-polygon[(i+1)%polygon.length].y)<1e-6)) throw new RangeError('Polygon edges must have nonzero length');
  for(let i=0;i<polygon.length;i++)for(let j=i+2;j<polygon.length;j++){
    if(i===0 && j===polygon.length-1) continue;
    if(segmentsIntersect(polygon[i],polygon[(i+1)%polygon.length],polygon[j],polygon[(j+1)%polygon.length]))
      throw new RangeError('Polygon boundary edges intersect');
  }
  if (Math.abs(area) < 1) throw new RangeError('Polygon must have nonzero area');
  const winery = placeWinery(polygon, accessWidth);
  const radians = angle * Math.PI / 180, c = Math.cos(radians), s = Math.sin(radians);
  const local = p => ({ x: p.x * c + p.y * s, y: -p.x * s + p.y * c });
  const world = (x, y) => ({ x: x * c - y * s, y: x * s + y * c });
  const vertices = polygon.map(local);
  const minX = Math.min(...vertices.map(p=>p.x)), maxX = Math.max(...vertices.map(p=>p.x));
  const minY = Math.min(...vertices.map(p=>p.y)), maxY = Math.max(...vertices.map(p=>p.y));
  if ((maxX-minX)/rowSpacing * (maxY-minY)/STEP > 200000) throw new RangeError('Site exceeds scan limit');
  const safe = (p) => pointInside(p, polygon) && edgeDistance(p, polygon) >= headland + VINE_RADIUS + STEP / 2 &&
    !inRect(p, winery.footprint, VINE_RADIUS + STEP) &&
    !(p.x >= winery.access.from.x - VINE_RADIUS - STEP && p.x <= winery.access.to.x + VINE_RADIUS + STEP && Math.abs(p.y - winery.access.from.y) <= accessWidth/2 + VINE_RADIUS + STEP);
  const rows = [];
  for (let x = minX + rowSpacing / 2; x <= maxX; x += rowSpacing) {
    let start = null, end = null;
    const flush = () => {
      if (start === null || end - start < vineSpacing) { start = null; return; }
      const vines = [];
      for (let y = start + vineSpacing / 2; y <= end - vineSpacing / 2 + 1e-7; y += vineSpacing) vines.push(world(x,y));
      if (!vines.length) { start = null; return; }
      const n = Math.ceil((end-start)/postSpacing);
      const posts = Array.from({length:n+1},(_,i)=>world(x,start+(end-start)*i/n));
      rows.push({ center:world(x,(start+end)/2), vines, posts });
      start = null;
    };
    const count = Math.ceil((maxY-minY)/STEP);
    for (let i=0; i<=count; i++) {
      const y = minY + i * STEP;
      if (safe(world(x,y))) { if (start === null) start = y; end = y; }
      else if (start !== null) flush();
    }
    if (start !== null) flush();
  }
  const vineCount = rows.reduce((n,row)=>n+row.vines.length,0);
  if (vineCount > 50000 || rows.reduce((n,row)=>n+row.posts.length,0)>50000) throw new RangeError('Site exceeds point limit');
  return { rows, vineCount, polygon:polygon.map(p=>({x:p.x,y:p.y})), winery };
}
