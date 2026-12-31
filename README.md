# AvioWeave Wineries

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Vineyards and wineries for browser flight sims: rows, trellising, the processing/labeling side of winemaking.

**First working slice:** a dependency-free, deterministic vineyard row generator and [interactive parcel planner](https://avioweave.github.io/wineries/). Part of the [AvioWeave](https://github.com/avioweave) family.

## Use

Node.js 20+ is sufficient; there are no runtime packages to install.

```sh
npm run check              # copy runtime assets to docs/ and run tests
python3 -m http.server 8000 # visit http://localhost:8000/docs/
```

Import the geometry generator from `src/layout.mjs` in your own scene (or use `docs/layout.mjs` for the Pages-ready module):

```js
import { generateVineyard } from './src/layout.mjs';
const layout = generateVineyard({
  width: 72, length: 100, rowSpacing: 8, vineSpacing: 5,
  headland: 5, postSpacing: 15, angle: -15,
  origin: { x: 0, y: 0 },
});
console.log(layout.rows[0].vines, layout.rows[0].posts, layout.vineCount);
```

All dimensions and coordinates are metres. A centered rectangle holds equally spaced rows; posts include both row ends, with at most `postSpacing` metres between them. Vines are centered within each row and kept at least half a vine spacing from the row ends. `angle` rotates counterclockwise in degrees; `origin` translates the parcel. Invalid dimensions or more than 50,000 vines/posts throw `RangeError`. Rows contain `center`, `vines`, and `posts` points, each `{ x, y }`. The same input returns the same output. The planner's JSON download includes parameters and geometry. `npm run build` mirrors the source module and favicon into `docs/`; commit the mirrored assets for GitHub Pages (`main:/docs`).

This is a conceptual 2D layout, **not** a planting plan. It does not model terrain/slope, soil, access lanes, canopy growth, or building placement.

## Vision
- Vineyard rows, trellis systems, seasonal vine states (budbreak through harvest and dormancy),
  tying into Weather's seasonal system and Surfaces' hillside terrain
- Winery buildings and processing equipment: crush pad, fermentation tanks, barrel room, bottling
  line, label design conventions (varietal, vintage, appellation — Virginia has real wineries
  worth using as honest reference, not guessing at conventions)

> **Working codename — not yet confirmed by Lewis.**
