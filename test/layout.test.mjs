import test from 'node:test';
import assert from 'node:assert/strict';
import { generateVineyard } from '../src/layout.mjs';

test('centers evenly spaced rows and vines inside a rectangular parcel', () => {
  const layout = generateVineyard({ width: 30, length: 42, rowSpacing: 6, vineSpacing: 4, headland: 3, postSpacing: 12 });
  assert.equal(layout.rows.length, 5);
  assert.deepEqual(layout.rows.map(row => row.center.x), [-12, -6, 0, 6, 12]);
  assert.deepEqual(layout.rows[0].vines.map(vine => vine.y), [-16, -12, -8, -4, 0, 4, 8, 12, 16]);
  assert.deepEqual(layout.rows[0].posts.map(post => post.y), [-18, -6, 6, 18]);
  assert.equal(layout.vineCount, 45);
});

test('rotates and translates row, vine and post coordinates together', () => {
  const layout = generateVineyard({ width: 10, length: 20, rowSpacing: 5, vineSpacing: 5, postSpacing: 10, angle: 90, origin: { x: 100, y: 50 } });
  assert.ok(Math.abs(layout.rows[0].center.x - 100) < 1e-9);
  assert.ok(Math.abs(layout.rows[0].center.y - 45) < 1e-9);
  assert.ok(Math.abs(layout.rows[0].posts[0].x - 110) < 1e-9);
  assert.ok(Math.abs(layout.rows[0].vines[0].x - 107.5) < 1e-9);
});

test('rejects layouts too large to materialize safely', () => {
  assert.throws(() => generateVineyard({ width: 301, length: 301, rowSpacing: 1, vineSpacing: 1 }), RangeError);
});

test('rejects invalid dimensions instead of generating broken geometry', () => {
  const base = { width: 30, length: 42, rowSpacing: 6, vineSpacing: 4, headland: 3 };
  for (const options of [
    { width: 0 }, { length: Infinity }, { rowSpacing: -1 }, { vineSpacing: 0 },
    { headland: -1 }, { headland: 16 }, { postSpacing: 0 }, { angle: NaN },
    { origin: { x: 0, y: Infinity } },
  ]) {
    assert.throws(() => generateVineyard({ ...base, ...options }), RangeError);
  }
});
