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
| `building.js` | Houses: `buildHouse(record, materials)` for the plain red cottage, the garage (shut, or open with its car), the barn, the plain blocks and (with `styles.js`) every style in the old catalogue |
| `styles.js` | The 19 catalogue styles (stuga … punkt, terrass) and the extra shapes they use (`hip`, `flat`, `balcony`, `ramp` …) |
| `manager.js` | `createHd`: cuts the world into 64-unit cells, builds the ones round the camera nearest first (a few ms a frame), raises the swap's dial only when all cells inside the swap radius are built, frees far cells; nothing is built while the camera is up on the map. Hooked into `world/index.js` |
| `road.js` | Roads: a cross-section swept along the street's own line (crowned asphalt, shoulder, verge, worn paint; gravel roads and cobbled streets in their own tones; kerbs and pavements for a `gata`, which the real map has none of) |
| `sign.js`, `signface.js` | Road signs: round posts, a plate with a rolled rim, the face painted on a canvas (the old signs' size and place) |
| `car.js` | The cars: `trafficCar` (the old car's frame, a paint geometry that takes each car's colour and a rest geometry) and `parkedCar` (the one in an open garage) |
| `vegetation.js` | Trees: spruce, pine and birch in the old crowns' own frame; foliage atlas |
| `groundcover.js` | Grass tufts, wild flowers, garden shrubs (pure scatter) |
| `vehicles.js` | The single vehicles with a new model, by their old group's `userData.hdKind` (`buss`, `lastbil`, `dragbil`, `dumper`): each builds, once, a Map(material → geometry) per old part (`root`, `trailer`, `bed`) in that part's own frame; `manager.js twinVehicle` adds them as meshes in the old part's group, so they move, steer, articulate and tip with it |
| `bus.js` | The city bus: a lofted rounded body, glass band, doors, raked windscreen, wheels with arches; leaves the old lamps and route displays uncovered |
| `lorry.js`, `dumper.js`, `truck.js` | The tanker's tractor unit and tank trailer, and the dump truck's chassis and tipping bed (built by Codex; `truck.js` is their shared kit: cab, frame, axles, tanks). The old hydraulic ram, lamps, winter gear and load stay the old parts |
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

- `manager.js` streams the set: `CELL` 64 map units; the camera wakes it below `ACTIVE` (150) above the ground; cells within
  `BUILD` are built nearest first within a 3 ms/frame budget, kept to `KEEP`, freed after 20 s up on the map. The swap
  dial (`blend`) rises only when every cell inside `FAR` is built and drops at once otherwise, so the old set simply stays
  while the new one is coming. Near 24 units everything is new, beyond 60 everything is old, a dissolve in between.
- Cars: each instanced mesh of the old car (traffic, parked ones) gets a twin of the new car that shares its instance matrices and colours, so nothing is moved per car; the old mesh gets a copy of its material that dissolves (the other users of the shared material keep theirs). The scan for new such meshes runs every 3 s.
- The old set is the far level of detail: beyond `FAR` it is what is drawn, so the set has no mid levels of its own.
- Low quality never loads the set. Lovisa never does either (`enabled` is true only on the main board).
- Not yet: more levels inside the set (a plain house box, billboard trees).

Open `/compare.html?view=vehicles` for the Näste tanker. The subject menu also offers the tractor unit, both dump truck sponsors, the bus, car, signs and individual buildings. Each vehicle pair shares its lamps and moving accessories on an empty floor, leaving the village road clear. The tanker uses the imported enamel and artwork. The dump truck caches each club’s cab and bed geometry on first use. `bun scripts/hd-vehicle-sheet.js` dumps the lorry and dumper models to OBJ files in `out/hd-vehicles/`.

## Showroom

`bun scripts/hd-showroom.js` makes `area/showroom.json`, one house per catalogue style; open
`/compare.html?area=showroom&view=house:N` (N from 0) to look at each.

## Not done yet

The traffic lights' posts (their lamps change state every frame), the tractor, low-loader, excavator, trains, rubbish truck and the other special vehicles (the cars, the bus, the tanker and the dump truck have a new model; the rest keep the old one), kerbs and pavements (the real map has no `gata`), and the old
terrain's grass/verge blend. HD road pieces overlap at junctions; tunnel pieces are not skipped. The old shadows are still the
old assets' (the new ones cast none of their own for cars and signs).
