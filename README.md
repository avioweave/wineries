# AvioWeave Wineries

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Vineyards and wineries for browser flight sims: rows, trellising, the processing/labeling side of winemaking.

**Working 3D slice:** deterministic vineyard layout plus reusable Three.js groups for trellised vines with clustered foliage and a winery building with tiled gabled roof, glazed entrance, barrel rack, supported intake conveyor, crusher/hopper, transfer pump/pipe and banded tanks. [Explore the interactive scene](https://avioweave.github.io/wineries/). Part of the [AvioWeave](https://github.com/avioweave) family.

## Use

Node.js 20+ and Three.js `>=0.170.0` are required for the mesh builders; the layout generator remains dependency-free. `npm install` installs the pinned demo/test version. Three.js is a peer dependency for consumers.

```sh
npm install
npm run check              # mirror source, Three.js runtime, controls and icon into docs/; run tests
python3 -m http.server 8000 # visit http://localhost:8000/docs/
```

```js
import { generateVineyardSite, createVineyard, createVineyardRow, createWinery, createPruningShears, createHarvestBin } from '@avioweave/wineries';
const polygon = [{x:-36,y:-50},{x:36,y:-50},{x:36,y:50},{x:-36,y:50}];
const layout = generateVineyardSite({
  polygon, rowSpacing: 3, vineSpacing: 2, headland: 5,
  postSpacing: 15, angle: -15, accessWidth: 4,
});
scene.add(createVineyard(layout, { month: 8, cultivar: 'Chardonnay' }));
// Legacy season option remains supported: { season: 'summer'|'autumn'|'winter' }.
scene.add(createWinery({ x: layout.winery.x, z: layout.winery.z, month: 8, cultivar: 'Chardonnay' }));
// Or compose one row independently: scene.add(createVineyardRow(layout.rows[0]));
const shears = createPruningShears(); // grounded THREE.Group, ~20 cm bypass pruner pair
shears.position.set(layout.winery.x + 13, 0, layout.winery.z + 7);
scene.add(shears);
const bin = createHarvestBin({ cultivar: 'Chardonnay', loaded: true }); // grounded, ventilated stackable lug, ~0.6 x 0.3 x 0.4 m
bin.position.set(layout.winery.x + 13.8, 0, layout.winery.z + 6.6);
scene.add(bin);
```

`createVineyard` and `createVineyardRow` return `THREE.Group` objects with instanced, shadow-ready post, wire, trunk, cordon and optional canopy meshes. `createWinery` returns a separate group with walls, two sloping roof meshes, gables, windows, door and outdoor equipment. Its optional `cultivar` changes the illustrative grape load in the bin and hopper (default Cabernet Sauvignon); optional `month` shows that load only for the illustrative fruit stage, leaving equipment in place year-round. With no month specified, the legacy preview remains loaded. It does not model a real production process. The open bin, sloping guarded conveyor, hopper, crusher housing, pump, transfer pipe and tank make a readable **visual** intake-to-fermentation route, not operable processing equipment. Set your renderer's `shadowMap.enabled` and add lights/ground as in `docs/index.html`. Layout `{x,y}` maps to Three.js `{x,0,z}`; the winery location uses `{x,z}` in metres. Layout objects remain plain JSON; use `createVineyard` again after changing a season or layout. Neither builder places terrain unless you explicitly create it. `createPruningShears()` returns a grounded, standalone bypass-pruner pair (~20 cm); `createHarvestBin({ cultivar, loaded })` returns a grounded, ventilated stackable produce lug (~0.6 x 0.3 x 0.4 m) optionally filled with the cultivar's illustrative grape color. Both are lightweight equipment props independent of the vineyard/winery placement APIs above — position them yourself.

### Optional graded 3D site

The default builders and JSON plan stay flat and unchanged. Supply a deterministic `heightAt(x,z)` function (metres) to both mesh builders and create terrain from **the same function**. For a winery, first transform the native sampler to a level platform and smoothly joined access ramp:

```js
import { createGradedSite, createTerrainMesh, createVineyard, createWinery } from '@avioweave/wineries';
const native = (x,z) => 0.08*x + 0.025*z; // example east/north grade in m/m
const heightAt = createGradedSite({ heightAt: native, winery: layout.winery });
scene.add(createTerrainMesh({ polygon: layout.polygon, heightAt, step: 0.8 }));
scene.add(createVineyard(layout, { heightAt, month: 8 }));
scene.add(createWinery({ ...layout.winery, heightAt, month: 8 }));
```

Posts and trunks stand vertical from sampled ground, wires follow their post endpoints, and vine buds/canopy/fruit sample their own horizontal coordinates. The winery and attached processing equipment remain level on the platform; the access surface follows the ramp. `createTerrainMesh` tessellates a rectangular ground around the polygon; the boundary is a plan constraint, not a terrain clipping mask. Use the demo grade slider or `?parcel=irregular&grade=10#side` to inspect it in lit WebGL. The 2D planner continues to reserve whole polygon footprints, rows and corridor before any height is applied. This grade model does **not** check slope suitability, retaining walls, drainage, accessibility, earthwork volume, or agricultural/road standards.

The demo uses `generateVineyardSite` for **all three modes**, including the default rectangle: the visible boundary is the whole estate, with the winery/yard and contiguous access inside it. The width/length sliders describe that estate, not only the planted block. For a standalone planting block without an estate or winery, the original `generateVineyard({width,length,rowSpacing,vineSpacing,...})` API still returns only rows and vine count; it does not reserve or position a winery. For an irregular parcel, `generateVineyardSite({ polygon, rowSpacing, vineSpacing, postSpacing, headland, angle, accessWidth })` accepts an ordered **simple** polygon of `{x,y}` metre coordinates; crossing nonadjacent boundary edges are rejected. It conservatively clips whole trellis segments and vine footprints to the parcel's headland, reserves an axis-aligned 24 × 20 m winery/yard footprint and a 4 m (default) straight access lane to the right-hand boundary, and returns the normal `rows`/`vineCount` layout plus `{polygon, winery:{x,z,footprint,access}}`. It throws if the footprint and lane cannot fit. The demo includes both a concave preset and a **Custom JSON vertices** editor. Paste `[{"x":-50,"y":-55}, ...]` or `[[-50,-55], ...]` in boundary order; an optional repeated closing vertex is removed by `parseSitePolygonJSON(text)`. Invalid JSON, self-intersections and sites too small for the winery/access show explicit errors; download is disabled until corrected. Width/length sliders do not apply to a custom polygon. This is a conceptual geometric clearance model, not a survey or driveway design.

The month control uses a **stylized northern-hemisphere progression**: dormant winter, spring buds, summer canopy, late-summer fruit and autumn foliage. Fruit uses small tapered four-bunch-per-vine clusters with individual berries and stems instead of oversized bead chains; the `#vine` camera brings them into view. `CULTIVARS` contains Cabernet Sauvignon, Chardonnay, Pinot Noir and Riesling visual palettes, canopy scales and illustrative spring timing; `resolveVineAppearance({month,cultivar})` exposes the stage. These timing offsets and colors are art direction, **not** phenology observations, harvest forecasts, planting suitability or agronomic advice. Use `createVineyard(layout,{month:1..12,cultivar})` to rebuild meshes for the selected month; the demo has a vine-close camera for inspecting buds and fruit.

All layout dimensions and coordinates are metres. The standalone `generateVineyard` API centers equally spaced rows in its rectangular planting block; the site planner instead clips rows and reserves the building/access within its boundary. Posts include both row ends, with at most `postSpacing` metres between them. Vines are centered within each row and kept at least half a vine spacing from the row ends. `angle` rotates counterclockwise in degrees; `origin` translates the parcel. Invalid dimensions or more than 50,000 vines/posts throw `RangeError`. Rows contain `center`, `vines`, and `posts` points, each `{ x, y }`. The same input returns the same output. The demo's JSON download preserves parameters and layout. `npm run build` mirrors source, vendor Three.js (MIT license included), controls and favicon into `docs/` for GitHub Pages (`main:/docs`).

This is a stylized 3D asset set, **not** a planting or processing engineering specification. Graded terrain and access are illustrative geometry only; there is no agronomic clearance or tank process simulation.

## Scope & what to build next (read this first)

**Lewis's own words** (Dec 2026): *"Another set would be wineries"* — said in the same breath as his
apiaries ask (*"work in apiaries and all the stuff people use for the tools, processing, and labeling"*),
meaning the SAME three-part structure applies here: **equipment/tools**, **processing**, and **labeling**,
not just pretty vineyard rows. The repo name is his own choice, not a placeholder awaiting confirmation.

**What exists today (already built, see "Use" above):** the deterministic parcel layout and
reusable Three.js geometry for real trellis posts and wires, vine trunks and cordons, seasonal canopy,
a stylized winery building, outdoor barrels and fermentation tanks. The interactive Pages scene renders
these pieces together. **The remaining scope, by analogy with apiaries' explicit ask:**

1. **Equipment/tools** — pruning shears (`createPruningShears()`) and a stackable harvest lug/bin (`createHarvestBin()`)
   are now scene-verified, placed in the demo near the winery's processing yard. Still open: a tractor/sprayer if
   relevant to vineyard operations, and refining trellis fittings beyond the current posts and straight tension wires.
2. **Processing** — extend the current visual intake → crush → pump → tank route with wash-down, barrel-room and bottling details. The exterior bin/conveyor/hopper/pipe are geometry only, not a validated production or sanitation design.
3. **Labeling** — real label conventions: varietal, vintage, appellation. Lewis explicitly flagged that
   **Virginia has real wineries worth using as honest reference, not guessing at conventions** — so this
   needs actual research into Virginia winery labeling practice, not invented formatting.

**Seasonal tie-in:** The current month control is illustrative only. A future data-backed tie-in to
Weather's seasonal system and Surfaces' hillside terrain would require separate validation.
