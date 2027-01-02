# Optimisation tricks

What to think about when writing code for this game, so it keeps a smooth frame rate in every browser. The game is
JavaScript on the main thread plus three.js (`WebGPURenderer`, with WebGL 2 in Firefox and Safari), and both halves
matter: on a fast GPU most frames are limited by the main thread, and the traffic is its biggest user.

## Measure first

- `bun run benchmark` builds the game and runs `tests/browser/performance.pw.js` in Chromium (WebGPU and WebGL 2, on the
  machine's own GPU) and Firefox, with the frame rate uncapped, at 1600×900. It prints fps, the 95th-percentile frame
  time, `cpuMs` (the main thread's time a frame), draw calls and triangles for three views on Hög and Låg, plus a 3×
  debug-traffic run. It takes about ten minutes. Agents don't run it (CLAUDE.md): suggest it to the user, with that
  warning, before and after a change that could cost frames.
- In the game, `window.__world` (dev server, or `?bench` on a build) has `fps`, `cpuMs`, `info` (draw calls,
  triangles) and `budget` (the frame budget's step, below). `?nobudget` turns the frame budget off for a fair
  comparison. `BENCH_QUERY='&nobudget' bun run benchmark` runs the whole benchmark with such a switch; each row it
  prints says what it ran with (`query`).
- For where the main thread's time goes, the user can profile the dev server in the browser's DevTools (Performance
  panel). Look at self time per line, not only per function: the hot lines this game has had were path lookups, grid
  queries and loops over every car.
- `cpuMs` against the frame time says what limits it: if `1000 / fps` is about `cpuMs`, the main thread is the limit
  and fewer pixels won't help; if `cpuMs` is well below it, the GPU is, or the browser itself (the page's CSS, its
  compositor: see the case below).
- **Change one thing at a time, and from the state the player is in.** Toggle a single setting in a running page and
  measure before and after; then confirm it on a fresh load. A comparison of two runs that differ in more than one
  thing (a different start, a different quality, the UI's look) can blame the wrong cause, as it did once here.

## The main thread (simulation)

- **Never loop over every car inside a per-vehicle or per-point loop.** Ask the grid: `nearCars(x, z, r)` and
  `nearMovers(x, z, r)` in `vehicles.js` (43-unit cells, rebuilt each frame by `gridCars`/`gridMovers`, results in list
  order). Pick `r` from the test's own distance bound (reach + both half lengths + lateral limit) so the answer is the
  same as the full loop. `nearCars` returns a shared array: don't call it again while iterating its result; copy it
  first if you must (as `pathClear` does).
- **Query once per call, not once per step.** A look ahead that samples 16 points should fetch the candidates once for
  the whole sweep (`pathClear`), then filter per point.
- **Cheapest test first.** Bounding box or squared distance before the per-point loop (`c.abox` round a car's look
  ahead), `dx * dx + dz * dz < r * r` before `Math.hypot`, a flag check before a function call.
- **Don't recompute what changes slowly.** Background cars away from the camera look round themselves 30 times a second
  (`setFocus`, `THINK_HZ`) while movement still runs every frame. New logic that is expensive and only steers a car can
  run on that schedule too: inside the `c.think` branch of `updateCars`, using `tdt` (the time since the last look) for
  its clocks.
- **Path lookups:** `Path.index` keeps a hint and checks it and its neighbours before searching. Walking along a path
  is cheapest with `fill` (a point every unit) or `indexFrom`; `side(s, 0)` skips the direction. Prefer these to many
  separate `at`/`dir` calls at nearby `s`.
- **No garbage in the frame loop.** Avoid object and array literals, closures, `.map/.filter/.some` with new
  callbacks, spread, `[...set]` and template strings in code that runs every frame for every vehicle. Reuse module-level
  scratch arrays (`_pc`, `_q`, `_a`), typed arrays (`c.ahead`) and objects. GC pauses show as stutter (p95), not as a
  lower average.
- **Pass an `out`.** `Path.at`, `dir` and `side` make a new array when no `out` is given: fine at build time, not in a
  per-vehicle loop. A callback handed down per vehicle (the beam's `ground`) is one function made once, reading the
  current vehicle from variables set just before the call, not a new closure per vehicle.
- **Write only what changed.** A hidden instance stays hidden without being written again (`c.hid`); a car's front lamps
  are in one of four meshes, and the others are only zeroed when it moves between them (`c.lampAt`). Meshes that stand
  where another does share its `instanceMatrix` (the cars' rear lamps and beams use the body's), so it is written and
  uploaded once.
- **Keep objects one shape.** Give every car or vehicle object all its fields when it is made (`cars.push({...})`) rather
  than adding them later, never `delete` a field, and keep arrays dense and of one type. Hot functions then stay
  monomorphic and fast in V8 and SpiderMonkey alike.
- **Cache per-frame constants.** Read `controls.target`, `camera.position`, the view size and the like once per frame
  into locals; compute `Math.cos(rotation.y)` once per vehicle per frame.
- **Rare work off the frame.** Things that change on game events (a road built, a season) belong in event handlers,
  not checked every frame. Heavy one-off builds go to the chunk worker pool (`chunkpool.js`) or are time-budgeted like
  the terrain and tree LOD (`BUILD_BUDGET_MS`).
- **Slice what must stay on the main thread, and mind the player at speed.** Driving at 200 km/h needs a new fine
  terrain chunk about every second. Its heights (`yAt`) can only be read on the main thread, about 8 ms for a fine
  chunk: sent whole, that dropped a frame each time (the stutter on the motorway). `terrain.js` samples them a few rows
  at a time (`sampling`), then sends them to the worker. Work that can't be split must fit in a frame's slack.
- **One streaming allowance a frame, shared (`stream.js`).** What is built round the camera as it moves (the terrain's heights, the forest's chunks, the ground plants' tiles) once had a budget each (3 + 2 + 2.5
  ms and a tile), and at speed all of them had work at once: their sum dropped frames. They now ask one stream before
  each piece of work, which they keep small, and start it only if its expected cost (`createCost`, the
  largest lately) fits what is left: 4 ms a frame in first person, 8 on the map. A new system that builds as the camera
  moves takes `stream` too.
- **Moving things the camera follows.** Don't ease the camera's place after a fast-moving object's: the distance it lags
  depends on the frame's length, so every uneven frame jerks the object on screen. Move the camera with it exactly and
  ease only its angle (`walk.js chaseStep`). Height is the exception: the road's line has corners (a grade that changes
  at a point), and at 200 km/h a car glued to it is jolted at each. The car rides on critically damped springs that
  know the road's slope (`settle`, `spring`: exact for any frame length, no lag up a grade), and the camera on a softer
  one of its own over the car's (`CHASE.rise`, `ride`). Check such a change by driving it headless: the motorway at
  200 km/h with `driveStep` and `chaseStep` on `scripts/lib/mainmap.js`'s map, and the frame-to-frame jerk of the camera's
  height (the walk tests do it over a corner of grade). And keep the shadow map drawn every frame round it (the frame budget's
  `keepShadows`): drawn every second frame, its shadow jumps off it and back.
- **Prove a refactor changes nothing.** For a change that must keep the traffic's behaviour, hash what it decides (the
  lights' phases, the cars' positions) over a minute of seeded traffic before and after (`mainBoard()`, `Math.random`
  and `performance.now` stubbed before the build). Mind that three draws a UUID from `Math.random` for every object it
  makes: a change that makes fewer objects shifts the seeded sequence, so give UUIDs a stream of their own (by the call
  stack's `generateUUID`) before blaming the change.
- **Keep it deterministic for tests.** Tests and `debugStep` step at 0.1 s and 1/30 s, where every car looks every
  step, and with no focus set (`setFocus` r 0) everything runs every frame, so performance shortcuts don't change test
  results. A new shortcut that does change them needs a test of its own, as `tests/thinkrate.test.js`.

## The main thread (three.js and the DOM)

- **Draw calls cost CPU in three (≈3–5 µs each, and again in the shadow pass).** Use `InstancedMesh` for many copies
  of one model (`kit.js instanced`), merge static meshes that share a material, and keep the number of separate meshes
  small. On Hög a frame has about 400–500 draw calls; check `__world.info.calls` after adding something. A small
  model placed many times, each a group of a few meshes, adds up: the traffic lights were 39 posts of 4 meshes, 156
  draw calls and 10 % of the wide view's frame; as instanced meshes they are 5 (`lights.js postMeshes`). A part that
  switches look (a lamp lit or dark) is an instance moved between two instanced meshes, not a material per copy.
- **Keep hidden instances out of `count`.** An instance scaled to zero still runs its whole model through the vertex
  shader. The background cars had 449 places in the meshes of all five models, most of them empty: 10 of the 16 million
  triangles in a frame. `packCars` (`vehicles.js`) now copies those on show to the front of their own model's buffer.
- **Shadow casters are drawn twice.** `castShadow` only on things big enough to see a shadow of; small props, lamps,
  glass and particles don't cast. Every caster is in the shadow pass, which runs every frame (every second frame on a
  tight budget). The rest are passed by there at a bit test: casters are also on `CASTER_LAYER`, the only layer the sun's
  shadow camera sees (`scenewalk.js`; worth 5–7 % of the frame). `castShadow` is all you set: the layer follows it.
- **The matrix walk is ours (`scenewalk.js`).** The main scene's world matrices are worked out once a frame by
  `walkMatrices`, not by three (whose walk runs on every render, so twice a frame with the shadow pass, and goes into
  every hidden object and every group, `matrixWorldAutoUpdate` or not). It passes by hidden objects and everything under
  them, and the frozen static groups. So: hide what isn't shown (`visible = false`) rather than scaling it to zero or
  leaving it far away; and if you render the main scene yourself, call `walkMatrices(scene)` first. A hidden object's
  `matrixWorld` is last frame's: use `getWorldPosition` or `updateWorldMatrix(true, false)` before reading it.
- **Static objects: no matrix work.** Groups whose objects all stand where their geometry is (`roads`, `ground`,
  `forest`, `houses`, the sea...) are frozen (`STILL` in `index.js`) and the walk skips them. Don't give their children
  a position, rotation or scale; build the geometry in place instead. If something there must move, it is caught within
  2 s and the group is walked as before (until then it stands where it was), but that costs every frame again. For other
  static objects that are placed once, set `matrixAutoUpdate = false` after `updateMatrix()`: with it on, three marks
  the object moved every frame, and everything under it is worked out again.
- **Instanced matrices: write once per frame, upload once.** `setMatrixAt` per instance, then a single
  `instanceMatrix.needsUpdate = true`. Only flag the buffers that changed; hide instances by a zero-scale matrix rather
  than rebuilding the mesh.
- **Frustum culling is per mesh.** One `InstancedMesh` over the whole map is never culled, so its every instance is
  drawn in both passes. That is fine for cheap models; for heavy ones, split by area (as `roads.js` does in 512-unit
  squares), but mind the extra draw calls.
- **Don't force layout.** Never read `clientWidth`, `offsetTop` or `getBoundingClientRect()` after writing styles in
  the same frame: use the sizes kept by `resize()` (`VW`, `VH`) and the cached canvas rect (`rectOf()`). Write a style
  only when its value changes (`overlay.js` keeps the last `transform` and `opacity` of each label). Animate with
  `transform` and `opacity` only.
  The first-person places read their view's height through `viewHeight(el)` (`src/world/viewheight.js`), which a
  `ResizeObserver` keeps up to date.
- **UI at its own pace.** The panel updates at 10 Hz (`main.js`), not every frame, through helpers that skip unchanged
  text. Keep it that way: never touch the DOM for every vehicle every frame.

## The GPU

- **No `backdrop-filter`, no glass.** Firefox redraws any backdrop filter over the WebGL canvas on a slow path every
  frame: the frosted-glass panels held Hög under 30 fps on any GPU (about 190 without), whatever the blur radius, even
  with `saturate` alone, and every browser pays for blurring a map that changes every frame. The UI's surfaces are
  solid (`--panel`, `--box` in `style.css`; `tests/perf-opt.test.js` checks). The same goes for `filter: blur()` or
  `mix-blend-mode` on anything over the map: plain alpha is cheap, anything that reads the pixels behind is not.
- **MSAA on Hög, chosen at load.** Its cost was small on a fast GPU (within noise in the full benchmark in both
  browsers; one quick Firefox test 207 → 187 fps), more on a weak one, where Låg turns it off. Three switches it only
  on a new renderer, so changing the quality offers a reload (`main.js qualityNote`).
- **Pixel ratio is the biggest GPU knob.** Hög caps it at 2, Låg at 1, and the frame budget lowers it further on a slow
  GPU. New full-screen effects scale with it: keep them few and cheap.
- **The frame budget (`budget.js`).** When the frame rate stays under 48 fps it steps down: shadow map every second
  frame, far cars looking 15 times a second, shadow map 2048², then 85/70/55 % resolution (those GPU steps only when
  the GPU is the limit). A step that brings nothing is undone and skipped for a minute. Only a failed first step
  pauses all reductions, to avoid degrading quality on a capped display. If you add something expensive that can be reduced, add
  it as a step there rather than as another setting.
- **Shaders:** branch less, sample fewer textures, and do per-object work in the vertex stage. Dynamic uniforms used in
  `fx` hooks call `.setGroup(renderGroup)` so they upload once per pass (`material.js`). Keep the material count down:
  each distinct material is a pipeline and a state change.
- **No `mix()` or `smoothstep()` of plain numbers in TSL.** Firefox's WebGPU can't work them out: it refuses the shader, and
  what is painted with it isn't drawn, with only an error in the console. Work such a number out in JavaScript, or write it as
  sums and products. Chromium and WebGL 2 don't show the fault (`tests/webgpu-materials.test.js` looks for it).
- **Give back what the GPU holds.** Geometries, materials, textures and render targets stay until `dispose()`, and removing
  a mesh from the scene does not free them. Easy to forget: an `InstancedMesh`'s own buffers, textures only a shader node
  uses, the shadow casters' materials, what a module keeps in a cache. Key a cache on objects with a `WeakMap`.
- **Skip what is off, in the shader too.** `select()` and `mix()` work out both sides. An effect that is mostly off (wet roads,
  the sun's reflection in glass) goes in a `Fn` with an `If` on its uniform (`glints.js`). Take texture samples that need
  derivatives outside the `If`.
- **Parallax occlusion mapping costs by the pixel** (`parallax.js`: up to 14 texture reads in each). Use it only on surfaces that
  are laid flat, seen close by and mostly small on the screen; it fades out with the distance, is skipped in an `If` beyond it and is off
  on Låg. In the march read textures with `.grad()`, whose derivatives are taken before the branch. Where stones are
  small and shallow (`gravelmat.js`), ask for fewer `steps` and read the heights with `.level()` rather than `.grad()`: together with
  a branch round the other reads that cut the gravel's added frame time by two thirds.
- **Nothing moving, nothing to do.** Animation of what is asleep, hidden or far off is skipped before the work, not after, and
  a buffer that did not change is not uploaded again.
- **Triangles:** most of the frame's 2–4 million are terrain, forest and houses, already in LOD chunks. New models: a
  few hundred triangles for anything that appears hundreds of times; detail close up only (as the
  houses' near trim).
- **Transparency:** transparent meshes are sorted and drawn back to front, and overdraw is expensive on phones. Prefer
  opaque or alpha-tested (`alphaTest`) materials.
- **Textures:** power-of-two sizes, mipmaps on, the smallest that looks right; use canvas textures once, not
  redrawn every frame.

## Data and loading

- Map data is already built offline: road lines are simplified with Ramer–Douglas–Peucker and rounded
  (`scripts/worldmap/roads.js`, `scripts/mapimport/geom.js simplify`), and `height.bin` is delta-encoded row to row
  before deflate (`ground.js packHeights`). Do the same for new map data: simplify lines to the tolerance the game
  shows, delta-encode smooth grids, deflate, and decode with `DecompressionStream`.
- Work that must happen while the player drives is written as a generator and spread over frames (`slices.js`); measure its longest single step, not its total. The main map's too: it is built while the player walks about at home, so a new step in `createWorld` that takes more than a few ms needs its own `await rest()` or a `…Steps` generator.
- Lovisa stays unloaded until the player travels there, by train or along the E18 (CLAUDE.md). The same goes for any big optional feature:
  `import()` it when it is first needed.
- A detailed first-person place (`fpplaces.js`) has the machine to itself: the map is unloaded (at home: paused) while it is shown, and it gets its own frame budget. Give it a `setBudget` that thins its shadows, and don't keep anything of the map alive from it. Its budget takes `RES_STEPS`, the resolution first. The first step of a list must be one that helps: one that brings nothing pauses all the others, and with the map's steps, which begin with the shadow map, the resolution was never lowered in the data center.
- Only the place the player is in stays loaded, except that the house and the map stay loaded together, the one not in use hidden and paused (`src/story/keeper.js`; about 0.9 GB more while at home). Leaving any other, `src/story/main.js` drops it and calls `forgetDrawn` (`material.js`), since three keeps a record of everything drawn until its material is disposed of. Don't put getters (`get x() {}`, `defineProperty`) on objects that belong to a world when a plain value does: V8 shares an object's shape between worlds, and the shape held on to the getter's closure and with it the whole world before. Check a change with heap snapshots (home, a level, home again) or `HeapProfiler.collectGarbage` and `Runtime.getHeapUsage` over CDP: `backingStorageSize` should come back to what it was.
- The simhall (`bathworld.js`) stays affordable by drawing only the rooms seen through the doors and windows (`roomsSeen` in `bathsight.js`), one mesh a material a room, with tiles in the shader rather than in the mesh, light baked into one volume texture, one mirror picture, for one height of water only (with just the rooms that show in it, and without the furniture of the rooms beyond), a room picture taken a face a frame, and a shadow map drawn again only when the sun has moved or a room comes into view that it does not reach (it shrinks again only in the next room, so that shadows keep their sharpness as one turns). Whatever is hidden at first (steam, glows, spray) starts visible, so that its shader is made behind the veil and not at the first turn of the head. Furniture in rooms 45 m off (22 on Låg) is left out. The town outside (`assets/bath/town.js`) is drawn only when a room with a window is on show. Its houses are merged into one mesh a sixth of the horizon, their joinery apart and only within 270 m; beyond 520 m (270 on Låg) they are boxes with windows drawn in the shader. The streets, kerbs, gardens and road lines are painted into one picture over the ground instead of being meshes, and all its shadows are one mask, drawn from above only when the sun has moved. The pools' mirror leaves out the joinery, the cars and the lawn's grass.
- Far land outside a first-person place (`assets/home/surroundings.js`, `assets/bath/town.js`, `assets/cabin/`, `assets/oil/`) is real geometry, but each distance pays only for what is seen there: whole trees near by, instanced cones beyond, and past that the ground mesh itself lifted to the treetops, whose crowns are only in the shader. What a hill hides from every place one can stand is never built (`homevista.js` `skylineOf`). Standing grass and grain is instanced in 26 m squares (`assets/vista/tufts.js`), so whole squares are culled. Haze is worked out per channel in the shader, which costs three `exp` and does more for the depth than any mesh. Shadows on the ground are one picture, drawn again only when the sun has moved.
- The cabin (`cabinworld.js`) shows some 3,500 things in 115 to 260 draw calls: everything in a room is packed into one mesh a kind of material, with one texture array and one sheet of prints for all. Only rooms that can be seen from where one stands are drawn, and small things only from near by. The woods round it are the refinery's painted cards, instanced in 48 m squares and rougher from 60 m, then up to 15,000 cones in one draw call, and from 340 m a sheet raised to the treetops: only a far shore's front has trees. The sea is one mesh on the land's own grid, so it knows its depth without a texture, and what it mirrors of the woods is worked out once, at load. A frame is 0.6 to 1.6 million triangles.
- The data center (`datacenterworld.js`) draws only the rooms seen through open doors, and in them only what the fog leaves. Things there are few of are poured into one mesh a 24 m square (`pour` in `draw.js`), and only what there are thousands of is instanced: that took its entrance hall from 390 draw calls to 50. Doors more than 9 m above or below the eye stay dark: looking down its shaft went from 2.6 million triangles to 0.24. What floats, turns to the viewer or vanishes does so in the vertex shader, at no cost to the main thread. Its frame is all pixels: the baked light is read and shaped per pixel, so a pixel covered ten times costs ten times. In the rooms where that happens (the archive's shelves, the forest, the field on Hög) the depth is drawn first without colour (`depthFirst`), and each pixel is lit once: the archive took half the time in software-drawn Chromium. It draws those rooms' triangles twice, so it was slower where little is hidden: measure before adding a room.
- The refinery (`oilworld.js`) has some 2,000 lamps and none of them costs anything in the frame: they are summed into a volume texture at load. It is one material for all steel and concrete, in chunks whose rails, rungs and handles (`fine`) are left out from 135 m (75 on Låg), with plants instanced in 48 m squares and far trees rougher. What is inside its houses, and the smallest things outdoors, are chunks with a `near` distance (75 and 230 m) past which none of it is drawn. Leaves are lit in the vertex shader (`leafLight`) and their pixels only read the leaf's picture: in the deep forest a pixel is covered a dozen times over, and lighting each layer per pixel took it from 60 fps to 11. Distant scenery is drawn as what is left of it at night: a coarse terrain, haze in the sky's own colour, and lights kept at a pixel or so wide and faded instead of shrunk. The lamps' reflections are the same points drawn upside down under the water, so there is no mirror picture.
- The refinery's bolts, gauges and motors (`assets/oil/parts.js`) stand in 8,000 places but exist once: 70 models, instanced, at most some 30 draw calls and 300,000 triangles in the thick of a unit and none outside it. Laying them out anew (0.3 ms) happens only when the eye has moved 0.7 m or turned. Merged into the plant they would be some 13 million triangles.
- A detailed model that stands in many places need not turn into a box far off: `assets/oil/levels.js` shares its corners (the tanker: 155,000 to 82,000) and makes plainer copies of it at load with meshoptimizer (in three's own `libs`), 52,000 triangles down to 19,000, 14,000 and 10,000, each with a known greatest error. Choose by that error in pixels, not by a fixed distance. The truck park then costs about what it did when the far tankers were boxes.
- Big one-off computations at startup go to a worker or are spread over frames behind the loading veil; never block a
  frame for more than a few milliseconds after the map is shown.

## Case: Firefox at 30 fps on Hög (the glass, not MSAA)

**Symptom.** Firefox held Hög at 28–31 fps on any GPU (reported from Windows too, and reproduced on Linux with a fast
Radeon), while Låg ran at 250 and Chromium at 500 on the same machine. The frame rate didn't move with the view, the
traffic, the shadows, the environment light or the resolution: a ceiling, not a load. `cpuMs` was 5–10 ms, far under
the 33 ms frame, so neither the game's code nor the GPU's drawing was the limit.

**First, wrong, diagnosis: MSAA.** Hög was the only setting with MSAA (set at load). Pages loaded on Låg and switched to
Hög ran at 160–180 fps, and with MSAA forced on they fell back to about 30, so MSAA looked guilty and was removed. But
those pages were loaded on Låg, and switching quality in the experiment only changed the 3D (`world.setQuality`), not
the page's CSS, which still had Låg's look. Without MSAA, a page loaded on Hög still ran at 28.

**The cause: `backdrop-filter`.** The UI was frosted glass: the ledger, the settings and the boxes over the map
blurred the map behind them (`backdrop-filter: blur() saturate()`). Låg turned the glass off by a class on `<html>`.
With only that switched, in a page loaded on Hög, Firefox went from 28 to 190 fps, and back to 31 with the glass on
again. Any backdrop filter did it, whatever the blur radius, and `saturate()` alone too; hiding just the big ledger
took it to 158. Firefox redraws a backdrop filter over a WebGL canvas that changes every frame on a slow path that
caps the frame rate; Chromium composites it cheaply (no measurable cost at 530 fps).

**Fix.** The glass is gone (`style.css`: solid `--panel` and `--box` surfaces; `tests/perf-opt.test.js` checks there is
no `backdrop-filter`). MSAA, measured again with the glass gone, cost next to nothing on a fast GPU (within noise in
the full benchmark in both browsers); it stays on Hög.

**What to take from it.** The page around the canvas can cost more than the 3D: CSS filters, blend modes and backdrop
effects over the map, big animated shadows, or layers the compositor has to redraw every frame. When the frame rate
sits at a round ceiling (30, 60) that nothing in the scene moves, look at the page's CSS before the renderer; and test
a suspect by switching it alone in the state the player is in.
