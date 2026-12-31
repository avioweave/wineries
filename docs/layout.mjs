export { generateVineyardSite, parseSitePolygonJSON } from './site.mjs';

// Dimensions are metres. The parcel is centered on origin; rows run along its length.
export function generateVineyard({ width, length, rowSpacing, vineSpacing, headland = 0, postSpacing = 12, angle = 0, origin = { x: 0, y: 0 } }) {
  const positive = [width, length, rowSpacing, vineSpacing, postSpacing];
  const finite = [headland, angle, origin?.x, origin?.y];
  if (positive.some(n => !Number.isFinite(n) || n <= 0) ||
      finite.some(n => !Number.isFinite(n)) || headland < 0 ||
      width <= 2 * headland || length <= 2 * headland + vineSpacing) {
    throw new RangeError('Vineyard dimensions must be finite and leave room for vines');
  }
  const usableWidth = width - 2 * headland;
  const usableLength = length - 2 * headland;
  const rowCount = Math.floor(usableWidth / rowSpacing) + 1;
  const vineCount = Math.floor((usableLength - vineSpacing) / vineSpacing) + 1;
  if (rowCount * vineCount > 50000 || rowCount * (Math.ceil(usableLength / postSpacing) + 1) > 50000) {
    throw new RangeError('Vineyard exceeds the 50,000-point limit');
  }
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const position = (x, y) => ({ x: origin.x + x * cos - y * sin, y: origin.y + x * sin + y * cos });
  const rows = Array.from({ length: rowCount }, (_, i) => {
    const x = (i - (rowCount - 1) / 2) * rowSpacing;
    const vines = Array.from({ length: vineCount }, (_, j) => position(x, (j - (vineCount - 1) / 2) * vineSpacing));
    const segments = Math.max(1, Math.ceil(usableLength / postSpacing));
    const posts = Array.from({ length: segments + 1 }, (_, j) => position(x, -usableLength / 2 + j * usableLength / segments));
    return { center: position(x, 0), vines, posts };
  });
  return { rows, vineCount: rowCount * vineCount };
}
