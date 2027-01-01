# Audit — 2027-01-01

## State found
`wineries` is **not** scope-doc-only — it already had a real, tested Three.js build (41 passing
tests, live Pages demo) covering parcel/polygon vineyard layout, trellised vine rows with seasonal
canopy and fruit, a winery building, barrels, fermentation tanks, and a visible intake → crush →
pump → tank processing route, before this audit. The repo's own README already had an accurate
"Scope & what to build next" section quoting Lewis's 3-part ask (equipment/tools, processing,
labeling), explicitly naming pruning shears and harvest bins as the first open item.

## What this pass did
Per the task's instruction to fix genuine gaps rather than rebuild, added the two items the
README's own scope section named as open under part 1 (equipment/tools):

- `createPruningShears()` — a grounded bypass-pruner pair (handles, blades, pivot, spring), ~20 cm.
- `createHarvestBin({ cultivar, loaded })` — a grounded, ventilated stackable produce lug (~0.6 x
  0.3 x 0.4 m) optionally filled with the selected cultivar's illustrative grape color.

Both are reusable `THREE.Group` factories with full test coverage (2 new tests, 43 total passing),
placed in the interactive demo near the winery's processing yard, and documented in the README (API
section and the scope-and-what's-next section). Verified live via a local headless browser render
(the harvest bin is clearly visible on the processing pad next to the tanks) before pushing;
GitHub Pages build succeeded and the live URL returns 200.

## Still open (needs Lewis's call, not invented here)
1. **Tractor/sprayer** — the README's part-1 list named this "if relevant to vineyard operations";
   it's a much larger asset (a real vehicle, not a handheld prop) and scope/relevance should be
   confirmed before building it.
2. **Trellis fitting detail** — posts and straight tension wires exist; finer fittings (wire
   tensioners, clip/hook hardware) are still just plain cylinders, not yet detailed.
3. **Processing** (part 2: wash-down, barrel-room and bottling detail beyond the existing visual
   intake/crush/pump/tank route) and **labeling** (part 3: varietal, vintage, appellation) are both
   still fully unbuilt — this pass deliberately scoped to part 1 only, per the task brief. The
   README already flags that labeling specifically needs real Virginia-winery reference research,
   not invented conventions, before building anything.
4. **Seasonal tie-in** (noted pre-existing in the README) — the month control is illustrative only;
   a real tie-in to Weather's seasonal system and Surfaces' hillside terrain is a separate,
   cross-repo validation task not attempted here.
