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

## Scope & what to build next (read this first)

**Lewis's own words** (Dec 2026): *"Another set would be wineries"* — said in the same breath as his
apiaries ask (*"work in apiaries and all the stuff people use for the tools, processing, and labeling"*),
meaning the SAME three-part structure applies here: **equipment/tools**, **processing**, and **labeling**,
not just pretty vineyard rows. The repo name is his own choice, not a placeholder awaiting confirmation.

**What exists today (already built, see "Use" above):** a 2D vineyard row/trellis LAYOUT planner only —
row spacing, vine spacing, headland, post spacing, angle, exported as geometry. This is the *site-planning*
piece. **The real remaining scope, by analogy with apiaries' explicit ask:**

1. **Equipment/tools** — trellis posts and wire (already partially covered by the layout's post output,
   but not yet modeled as real 3D hardware), pruning shears, harvest bins, a tractor/sprayer if relevant to
   vineyard operations.
2. **Processing** — the winery building side: crush pad, fermentation tanks, barrel room, bottling line.
   This is explicitly the piece Lewis named ("the processing/labeling side of winemaking") and it is NOT
   yet built — the current repo only has the outdoor row layout, no winery building/equipment models at all.
3. **Labeling** — real label conventions: varietal, vintage, appellation. Lewis explicitly flagged that
   **Virginia has real wineries worth using as honest reference, not guessing at conventions** — so this
   needs actual research into Virginia winery labeling practice, not invented formatting.

**Seasonal tie-in (secondary, not urgent):** vine states from budbreak through harvest and dormancy,
tying into Weather's seasonal system and Surfaces' hillside terrain — worth knowing about, not a blocker
for the equipment/processing/labeling work above.
