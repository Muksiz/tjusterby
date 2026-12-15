# High-detail assets (first person and driving)

A second set of the game's assets, built for what you see from the ground: from eye height in first person and from a
driver's seat. **The old assets are untouched** and stay what the map view draws; nothing here is loaded until it is used.

Status: **one small area as a proof** (the `suburb` area: 6 buildings, 3 road pieces, 26 trees and the ground cover
between them). Wait for approval of its look before more is built. Open it at `/compare.html` on the dev server.

## What is here

| File | What |
| --- | --- |
| `palette.js` | The art style's rules and shared colours (no three.js) |
| `texgen.js` | Seeded, tileable surface textures as plain arrays (siding, tile and sheet roofs, asphalt, stone, planks, brick, bark) and the normal map of a height field |
| `materials.js` | The set's materials (`standardMat`, so snow, fog, night and shadows work), made on first use |
| `hdkit.js` | `Builder`: triangles collected per material, planar UVs in map units; wall frames and `wallWithHoles` |
| `building.js` | Houses: `buildHouse(record, materials)` for gambrel, frontman, bungalow, the plain red cottage and the garage |
| `road.js` | Roads: a cross-section swept along the street's own line (crowned asphalt, shoulder, verge, worn paint; kerbs and pavements for a `gata`) |
| `vegetation.js` | Trees: spruce, pine and birch in the old crowns' own frame; foliage atlas |
| `groundcover.js` | Grass tufts, wild flowers, garden shrubs (pure scatter) |
| `swap.js`, `swapmath.js` | The swap between the sets (below) |
| `area.js`, `area/suburb.json` | One real area, drawn with either set; the snapshot is made by `bun scripts/hd-area.js` |
| `compare.js` (+ `/compare.html`) | The side-by-side page |

## The rules every asset follows

- **Same place.** A model is built from the old asset's own record (a house's `[kind, x, z, w, d, h, a, wall, roof, rh,
  style]`, a tree's `{x, z, kind, s, a}`, a road's line with its heights), in the old model's own frame: same footprint,
  same walls' depth under the ground (`SKIRT`), same eaves and ridge height, same heading, same paint. `tests/hd.test.js`
  checks each against the old model's own geometry.
- **Same colours.** The wall and roof paint is the record's; the textures are greyscale that the paint tints, so one
  material serves every colour. Leaf colours are the old palette (`LEAVES`) per instance, so the seasons work.
- **One style.** "Warm Nordic realism, painted": real forms (windows set into the wall, boards, tiles, branches), matte
  weathered surfaces, no pure white or black, one texture density (`TEXEL`), nothing over 512 px, big forms as geometry and
  fine grain as normal maps.
- **Few draw calls.** A builder merges every house of a chunk into one mesh per material (at most 12); trees are one
  instanced mesh per kind and part; the road is three meshes.

## The swap: no popping

Both sets are drawn in the band where they overlap, each through a screen-door dissolve (`swap.js`, a `swap` hook in
`world/material.js`): a pixel shows the high-detail set when an interleaved-gradient dither is under
`hd(d) = blend × (1 − smoothstep(near, far, d))`, d the pixel's distance from the camera in the ground plane, else the
old set. Exactly one set owns each pixel (no blending, no sorting), the share moves smoothly, and raising `hd` only ever turns
pixels from old to new (tested). `blend` is the transition's own dial: the dive from the map down to the eyes raises it
from 0 to 1, the rise back lowers it. Nothing is done per object per frame.

## Levels of detail and loading only what is near

- Inside the set, `swapmath.levelOf` picks a level by distance with a hysteresis (no flicker at a boundary): the full
  model close by, the old asset beyond `far`. (More levels come with the full set: the plain house box, a billboard tree.)
- The game builds the set per chunk (`chunksNear`/`chunkKept`: those within reach of the camera, dropped only past reach plus
  a slack), one `Builder` per chunk, only while first person or driving is on, and never at startup.

## Not done yet (after approval)

The other 17 house styles, the blocks, barns, the other road types (the code for kerbs and pavements is written and tested
but this area has none), signs and lamps, vehicles, the plain-house LOD, hooking the swap to the dive in `firstperson.js`,
per-chunk streaming in the game, and the old terrain's grass/verge blend.
