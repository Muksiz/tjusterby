# Architecture

How the codebase is currently structured. The game is in active development and not published anywhere, so architecture, save formats and module boundaries can change freely. See [CLAUDE.md](../CLAUDE.md) for workflow and commands, and [game-design.md](game-design.md) for current gameplay.

## Where to read on

Read the page your task touches, not all of them:

| Page | What |
|---|---|
| [places.md](architecture/places.md) | the player's house, the refinery, the simhall, the cabin, the data center; driving and walking; the story's page `/` |
| [map.md](architecture/map.md) | the 3D map: ground, water, sky, weather, houses, sites, loading, frame budget, Lovisa and the way there |
| [roads.md](architecture/roads.md) | the road network, junctions, heights, surfaces, snow, speed limits |
| [traffic.md](architecture/traffic.md) | cars, fleets, signals |
| [tools.md](architecture/tools.md) | developer mode, debug mode, `scripts/look.js`, the asset editor |
| [films.md](architecture/films.md) | the intro film, trailers and film tools |

## Where things are

| Folder | What |
|---|---|
| `src/story/` | the game's page (`index.html`): `start.js`, `main.js`, the pause menu, the missions. **The game starts here** |
| `src/tycoon/` | the map's page (`map.html`): `main.js` (panel, saves), `game.js` (the rules), the newspaper, the endings |
| `src/world/` | the 3D map; `data.js` and `data-lovisa.js` hold hand-placed coordinates |
| `src/world/home/`, `oil/` (the refinery), `bath/`, `cabin/`, `datacenter/`, `boardgame/` | each first-person place: its plan, light, walking and scene (`boardgame/`: the board game's board, rules and scene). What the map shows of them stays in `src/world/` (`playerhome.js`, `refinery.js`, `oilentry.js`, `bathentry.js`) |
| `src/assets/` | the models, by family; a place's own under `home/`, `oil/`, `bath/`, `cabin/`, `datacenter/`, `boardgame/` |
| `src/audio/` | sound effects, the radio, the cars' engines |
| `src/devtools/` | debug mode, the junction editor, the map check |
| `src/editor/` | the asset editor (`editor.html`) |
| `src/map/` | the map files' format |
| `src/*.js`, `src/*.css` | only what both pages share: `climate.js`, `entry.js` (loading screens), `placethemes.css`, `touch.js` and `touch.css` (playing by touch) |
| `cinematics/` | the films; the game plays `cinematics/game-intro/` (the intro) and `cinematics/nightfall/` |
| `scripts/` | commands to run; what they and the tests share is in `scripts/lib/` |
| `tests/` | headless tests; `tests/browser/` is Playwright's |

Two files share a name on purpose: `src/tycoon/game.js` is the rules, `src/world/game.js` is where the game's places stand on the map.

## Addresses

People open two: `/` (the game) and `/?dev` (developer mode, with its own save). Everything else is reached from
Utvecklarverktyg in the pause menu in developer mode (`src/story/devtools.js`). These are for agents, scripts and tests:

| Address | What |
|---|---|
| `/?dev&place=home` | straight to a place, without the film: `home`, `raffinaderi` (`&dag`: by day), `simmaren`, `emsalo`, `datacenter`, `karnan` (the board game) or `ute` (out on the map) |
| `/?dev&karta`, `/?dev&korsningar` | the map check and the junction editor (`=K12` opens that junction); they lead to `map.html` |
| `map.html?dev&stad=0` | the map as `public/map/main/` has it, without the new Borgå laid over it (`src/world/citydraft.js`) |
| `/editor.html` | the asset editor |
| `/map.html?dev`, `?bench`, `?nobudget` | the map without the game round it (`look.js`, the benchmark, Playwright) |
| `&webgl`, `&nobudget` | added to any of them: WebGL instead of WebGPU, no automatic lowering of the resolution |

`index.html` is the game and `map.html` the map it runs in a frame while the player is out. By itself, without one of the
queries above, `map.html` leads to the game. Any other address is a 404.

## Three layers

Data flows one way:

1. **`src/tycoon/game.js` and `src/tycoon/paper.js` — pure rules.**
   - No DOM, no Three.js. State `S` is a plain JSON object (`fresh()`) mutated by functions like `tick`, `click`, `buy`, `project`, `bribe`, `party` and `aiStep`.
   - `scripts/sim.js` (the player in `scripts/lib/simplayer.js`, `play()`) and `tests/` drive `src/tycoon/game.js` directly, so game rules stay here. Random events draw through `luck(S, key)` (bags per kind in `S.luck`), so luck evens out over a game (`tests/balance.test.js`).
   - `BUILD` defines buildings, `PROJECTS` one-off upgrades (`when(S)` visibility, `fx` effects), and `COUNCIL` the five councillors. `SPEED` is the main pacing multiplier.
   - `src/tycoon/endings.js` says which ending a game came to and when all have been reached. `main.js` keeps the list in `localStorage` under the save's key plus `-endings`, so a new game doesn't lose it. `SECRET_FILM` is the unlocked film's path under `public/`, or null while there is none.
   - `src/tycoon/paper.js` builds Borgåbladet editions from `S` and `S.paper.since` (`note()`, `publish()`). `src/tycoon/bladet.js` (strings, no DOM) and `src/tycoon/bladet.css` make one into a page: on the computer at home (`story/computer.js`), which reads the editions out of the Tycoon save since the map isn't loaded there, and over the map for the flood's extra edition only.

2. **`src/tycoon/main.js` — UI, audio and persistence.**
   - Renders the panel, clicker, newspaper and endings (it has no settings of its own: the pause menu below); maps `S` into a flat state (`worldState()`) passed to `world.sync()`.
   - Loads `src/world/index.js` lazily so `three/webgpu` sits in its own chunk and the UI works without WebGPU/WebGL 2.
   - **Saves:** stored in `localStorage` (Tycoon in `tjusterby-story-idle`, the story in `tjusterby-story`, both with `-dev` after them with `?dev`; prefs in `tjusterby-3d-prefs`, shared by both). *Återställ spelet* removes every key that begins with `tjusterby` (`story/state.js` `eraseAll`), dev mode's save too, so give any new key that beginning. Because the game is unpublished, saves and keys can break freely — never write migrations. `restore()` (in `game.js`) overlays saved data one level deep on `fresh()`.
   - **Settings:** the pause menu (`index.html` `#pause`, `src/story/pause.js`, `story/main.js`) is the only settings menu. It writes the prefs, and the map in its frame takes them over from the `storage` event (`src/tycoon/main.js`). `src/prefs.js` has the key and every default, for both pages: nothing is guessed from the computer.
   - **Staying put over a reload:** *Ladda om* (anti-aliasing, the renderer) and *Utvecklarläge* load the page again. `src/story/resume.js` keeps where the player is in `sessionStorage` for that one load, and `story/main.js` starts there (`backTo`) instead of at home. A first-person place gives it as JSON with `keep()` and takes it with `back(kept)`, so give a new place both; the map in its frame tells it with every `pause` message (`outside.js` `keep()`, `world.keep()`) and gets it back in its address (`kept`, `world.putBack()`: the board, on foot, at the wheel or the view from above). Closing the game and opening it again starts at home (`tests/resume.test.js`, `tests/resumeoil.test.js`).
   - **Away from the window:** `src/story/focus.js` tells when another window or tab has the keyboard; `story/main.js` (`freeze`, `thaw`) then stops the place as the pause menu does, the frame by the same `pause` and `wake` messages, under `#frost`. Leaving the window also frees the captured mouse, as Esc does: `mouseFreed` tells them apart. `?dev&nobudget` never freezes.
   - **By touch:** `src/touch.js` (with `touch.css`, on both pages) puts a stick and buttons over the first-person view on a phone or tablet. They press the game's own keys, as `KeyboardEvent`s on the window, so a place needs nothing of its own: a new key gets a button in `MODES`. Each page says what there is to steer (`story/main.js` `touchMode`, `tycoon/main.js` `touchUI`). `touching()` starts from what the device says and follows what the player last used, a finger or a mouse. The mouse lock, `focus.js`, the speed of looking (`zoom.js`) and the car's box ask it. `body.touching` in CSS hides the keys' names and enlarges the notices.
   - **Layout:** `#mapbox` fills the viewport while the solid ledger panel floats on the left (bottom sheet on mobile). `mapCover()` passes the covered width to `world.setCover`, and `world/view.js` shifts the camera frustum (`setViewOffset`) so the visible area stays centred. There is no title and no toolbar. Road building is a developer's tool, opened from the pause menu's *Utvecklarverktyg* (the message `tool`), and Borgåbladet is read on the computer at home. Out in the story the panel is locked (`LOCKED`, the address's `done`) until the first level is finished: hidden at the start, and only *Första nivån först* when opened.
   - **Engine audio:** `src/audio/enginesound.js` lazily decodes one local WAV per vehicle and listener position on the effects bus (`m5-{exterior,cabin}.wav`, `supra-{exterior,cabin}.wav`, and `s1000rr-{exterior,cabin}.wav`). `update(car, cabin)` follows the gearbox, crossfades a separate idle, 13–14 power and seven coast loops per perspective and selects from 16 transients without consecutive repeats. Only adjacent loops run (up to four plus short fade-outs).
     - The bake scripts and player share durations and RPM anchors in `src/audio/m5bank.json`, `src/audio/suprabank.json` and `src/audio/s1000rrbank.json`. Road wash, subtle turbo rush and low-speed electric motor whine (M5) are synthesised separately. Passing `null` fades and stops the sources. The chase camera uses exterior audio by default. Switching to the cockpit selects cabin audio (helmet/onboard view on the S1000RR). `?cabinAudio` also forces this mix in chase view.
     - Slip, wheel speed and surface feed the tyre squeal, road wash and loose-ground noise. Rebuild the M5 banks with `python3 scripts/m5audio.py ~/Downloads/bmw_m5_sound.m4a`, the Supra banks with `python3 scripts/supraaudio.py ~/Downloads/supra_sound.m4a ~/Downloads/supra_low.m4a`, and the S1000RR banks with `python3 scripts/s1000rraudio.py <HkVkXrVagS0.m4a> <EpChRdlw_0Q.m4a>` (NumPy and FFmpeg). The Avant borrows the Supra's banks, lower and softer and without the turbo (`VOICES` in `enginesound.js`). Under `FULL` revs the M5 recordings lie almost wholly below what a small speaker plays, so a synthesised firing loop (`motorloop.js`, pure sums, `tests/motorloop.test.js`) fills them out above 170 Hz; the Supra, Avant and S1000RR banks already carry real low-rev harmonics and need no synthetic fill. The two idles use different source passages. Short sweeps are resampled in crank angle and extended by overlapping groups of whole cycles. The cabin filters the same pop recordings.
     - Näste's van (`src/audio/vansound.js`, run by `story/main.js` every frame) plays a diesel the same way: `src/audio/enginebank.js` has the loops and their crossfade for both. Its two banks, `van-cabin.wav` and `van-exterior.wav` (seen from outside), laid out by `src/audio/vanbank.json`, are baked by `python3 scripts/vanaudio.py` from the trailer's Volvo D24 (`cinematics/trailer/audio/`), and each is fetched the first time it is heard. Näste's truck plays the same loops at half the pace (`motorOf` in `world/oil/oildrive.js`).
     - Out on the map the van, the bicycle and the truck have the same diesel and the refinery's own horns, bell, air brake and freewheel: `src/audio/ridesound.js` plays them from `oilfx.js`, loaded by `tycoon/main.js` when the player drives one.
   - **Audio:** `src/audio/sound.js` synthesises effects and location-aware ambience (driven by `world/listen.js`; beds always glide with `setTargetAtTime`, never start/stop abruptly). Vehicle collisions and fatal crashes lazily load real recorded impact clips from `public/audio/crashes.wav` (`src/audio/crashsound.js`, `src/audio/crashbank.json`, rebuilt with `python3 scripts/crashaudio.py <dir>`) once the player enters a vehicle, with procedural fallback. `src/audio/radio.js` plays Radio Gupi (or worn cassette tape before `p_gupi`) while following a vehicle, using only public-domain covers and procedural synth bands. The six vehicles heard best round the camera each have a voice (`trafficsound.js`: the engine of `motorloop.js` in gears of its own when slow, the tyres when fast), and inside a car the whole ambience goes through a lowpass (`scape.cabin`).
     - **Refinery level (*Välkommen till familjen*):** Sköldvik's refinery runs its own lazily built and fully disposed spatial audio engine (`src/audio/oilsound.js` and `src/audio/oilfx.js`, driven every frame by the pure spatial acoustics module `src/world/oil/oillisten.js`, tested in `tests/oilsound.test.js`). It shares `sound.js`'s master/sfx/ambience buses (`levelAudio()`) while muting shared map beds (`silenceAmbient()`), uses true 1/f pink & brown noise, smooth custom `PeriodicWave` harmonics (zero raw sawtooth/square oscillators), and gentle high-frequency ear-comfort conditioning, and models a synthetic 3-space convolver reverb bank (outdoor yard slapback, Warehouse 5 metal hall, subterranean stone vault), exterior low-pass occlusion, 12 spatialized continuous real-world beds, each silent away from its source (`reach` in `oillisten.js`), so that nothing plays under the whole level or in every room (flares/furnace, steam, cooling towers, Baltic sea & Eagle S, forest, altitude wind, rain & metal roof, live moving tankers, formant-synthesised *Oleum nostrum* cult choir & abyssal drone, bicycle, oil-drum shortcut, and tower hoist lift), natural formant cat vocals, vehicle/story/prop foley, and silent player movement (no footsteps or jumps) but for the hands on a ladder's rungs (`rung`). Nothing hums over the whole of it: the machines by a unit are silent a little way off, and the breeze comes in gusts with nothing between them.
   - **Other UI helpers:** `src/tycoon/icons.js` (SVG icons), `src/tycoon/loader.js` (the state of the map's loading: progress, messages, errors), `src/entry.js` & `src/entry.css` (the [loading screens](#loading-screens)), `src/tycoon/style.css` (themes, the black ledger, responsive layout).

3. **`src/world/` and `src/assets/` — 3D world.**
   - `world/index.js` runs the Three.js scene, camera, lighting, picking, following, and board travel (`main` and `lovisa`), returning the API consumed by `main.js`.
   - Modules without Three.js hold pure geometry, layout, routing and simulation logic so they can be unit-tested headlessly.
   - Adding a building or project typically touches `game.js` (rule), `main.js` (UI + `worldState()`), and `src/world/` (mesh, `sync`, or beacon site in `api.project`).

## Map data pipeline

The world is a 1:6-scale map of the real Borgå–Sköldvik and Lovisa areas (`world/scale.js`: `K = 8` m per world unit, models at ~1.35 m/unit, vertical scale `VZ = 2`), built in two offline steps:

1. **`scripts/osm-import.js [main|lovisa]`** (`scripts/mapimport/`, shared format in `src/map/`) fetches OpenStreetMap data via Overpass and Copernicus GLO-30 elevations, writing committed tiles to `scripts/osm-tiles/<board>/`.
2. **`scripts/worldmap.js [main|lovisa]`** (`scripts/worldmap/`) combines those tiles with NLS Finland 2 m bare-earth DEM sheets (cached in `scripts/.dem-cache/2m/`) and writes `public/map/<board>/`: `meta.json`, `roads.json`, `height.bin`, `water.bin`, `ground.png`, `houses.json`, `places.json` and, on the main board, `lanes.json`. Never edit generated map files by hand. Borgå å is widened 4× on the main board (`land.js widenRiver`, capped at 21 units half-width) for game readability, riverbank roads caught in the widened water are pushed onto dry shore (`nudge.js nudgeFromRiver`) while bridges keep their line, and `land.js fillPad` reclaims a dry meadow pad in Tolkis for the real-location football pitches.
   - Sea islets of at most `MAX_ISLET` (300) units² are turned into sea (`land.js dropIslets`), unless a building stands on them. Water narrower than 6 units (streams) is crossed on a low culvert (`heightsOf`, `env.culvert`), so only rivers and lakes get bridges; the player's roads bridge all water. Hand-made corrections to the roads' lines go in `scripts/worldmap/nudge.js`. On the main board, immediately after `writeNet`, it appends the missing Sköldvik links, joins the Drägsby ramp, separates the E18 from Hornhattulavägen (and eases Nya Borgåvägen and Hjortronstigen for grass verges beside the widened motorway and ramp) and redraws the Svinövägen bridge over the inlet as one curve from Strandgatan.
   - This preserves the existing segment numbers. When fitting data centres, `gamesites.js` reserves 27 units from the centre to the nearest road edge so the generators and substation fit at any rotation. `gentleRamps` (`scripts/worldmap/net.js`) eases the ways up to junctions a road bridge lifts ([intersection-review.md](intersection-review.md)). The motorway's ramps are built from OSM's links (and `EXTRA_LINKS`, those the data lacks: Kungsporten onto the E18 towards Helsingfors, and Nestevägen's off-ramp from the east, without which the tankers home from Snigel turned round at Sköldviksvägen) by `placeRamps` with the game's own builder: each ramp's far end is the best street point or junction (`rampEnds`) at least 20 units out from the E18's middle line, on the link's side of it, so a ramp meets the crossing road out on its embankment rather than at its bridge's end; its start may slide back along the motorway to make room, and `planRoad` refuses a ramp whose curve lies along another road (also for the player's ramps).
   - A road's end at a node marked `edge` runs on past the frame only where no other segment goes on from that node (`roadgraph.js openEdge`; `tests/edgeends.test.js`). `bun scripts/reramp.js [main]` rebuilds just the ramps in a built board's `roads.json` (from its own ramps and `EXTRA_LINKS`, on its `height.bin` and `water.bin`), for when the elevation model isn't at hand; tested in `tests/ramps.test.js`.
   - Kungsporten stands 41 units back from the Biltema building's middle, away from the E18 (`site('Biltema', 41)`), leaving room for that ramp between its car park and the motorway.
   The map build ends with **`scripts/rehouse.js`**. It also runs on its own using the built board and committed tiles. It grades the ground, lays the roads, collects the clearances and calls `scripts/worldmap/settle.js` to lay out the plots and lanes. Before writing `houses.json`, `dressAll` in `scripts/worldmap/districts.js` gives the plots their designs and paints: `DISTRICTS` (a middle, a reach and an era each; outside them the country, by its landscape) and `ERAS` (an era's designs and their weights), then each street (`streetsOf`: the plots by the road or lane in front of them, short ones joined to their neighbours) gets a main design, a second one and a few wall and roof paints (`streetLook`).

The streets also lean to the real homes round them: `scripts/worldmap/homefacts.json` has the year built, storeys, wall material and roof colour of about 14,000 (from the open building register Ryhti and the National Land Survey's aerial photos; `bun scripts/homefacts.js` makes it again), and `realhomes.js` turns the ones near a street's plots into weights: designs of the years they were built (`mixOf`, beside the district's own era), of their storeys and walls (`likeness`), and paints like their walls and roofs.

Only a plot's place, size and family (one-family or apartment house) are read, so a design is only put where it fits the plot. Barns, plain blocks and Old Porvoo keep their own. Run `bun scripts/rehouse.js --styles` to dress the existing plots again, after changing a district or an era, without moving a house or rewriting `lanes.json`. Repeating the command changes nothing. The plots are cut to fit: `settle.js` sizes them from the main designs of the district's or landscape's era (`leadsOf`; `landscapeAt` reads the ground picture: shore, fields, woods or open country), and `streetPlan` gives each side of a street (about 200 units of it) one setback (`SETBACK`) and in some eras a gable to the street (`GABLE_ON`).

Where the real homes are mostly rows or flats, `cluster` first lays groups of three to five alike, with paved ways between. By the fields some homes become farmsteads: a farmhouse back from the road, a barn and a cottage round its yard. `DIRT_SITES` in `rehouse.js` keeps the ground where `placeDirt` puts the tips, pits and haul tracks. In town (`townArea`: where the real buildings stand close, in one piece with the torg) a thinned set of the real streets is laid (`townStreets`) and houses front them: apartment blocks in the centre (`CENTRE`, `CENTRE_R`), old wooden houses round Old Porvoo, and farther out blocks, row houses or single homes as the real buildings there are (`TOWN_MIX`).

Outside town about half the real homes are left out, and each house gets a way to a road: a small road or dirt drive along the real minor roads where there is one, else a straight drive, shared by neighbours. Lovisa's houses are still placed by `houses.js pickHouses`.
3. `scripts/pack-preview.js` packages `dist/` into `dist-preview/` with base64 `.json` fallbacks for hosts that don't serve `.bin` files (`src/map/store.js`).

**Coordinate bridge:** Hand-placed game coordinates (`src/world/data.js`, `src/world/data-lovisa.js`, `src/world/land.js`) still use the legacy 44 units/km coordinates and are projected onto the 1:6 map via `world/scale.js` (`fromOld`) and `land.js` (`oldAt`). `src/world/data.js` keeps the few old roads that still place something (the bus lines' ends, the tips).

## Loading screens

Every wait shows scenes from the game, after Grand Theft Auto's "entry screens". There is no other loading screen.

- **Where.** The game's veil (`index.html` `#veil`), from its start (`story/start.js`, before `main.js` and three.js are fetched; under the intro film) and on every way in and out of the house, the levels and the map; the map's fade (`.mapfade` in `world/index.js`: the train, the E18's wait); and the map's own `#loader` when it runs by itself, for tools. In the game's frame `#loader` stays plain and goes at once: the page round it has the scenes up. `showScenes(box, to)`; `dropScenes()` takes them away again after the fade.
- **Which.** `scenesTo()` in `src/entry.js` draws up to four, of 7 s each: `ANYWHERE` (the Supra, the map in all seasons) on any way, and `OWN` (the place itself) only on the way there, first in 40 % of the waits. The last eight shown wait their turn. The data center and Lovisa have none of their own.
- **Moving.** Only transform and opacity, so the compositor keeps it going while the build holds the page. The switch waits for the first picture (at most 1.2 s) before it starts building; the next is laid over it only once it is decoded, so a page that is held up keeps the picture it has. Once it covers the ones under it they are let go of (each is some 8 MB decoded).
- **The artwork** is made from the game: `bun scripts/entryart.js [scene...]` takes each scene's picture with `scripts/look.js` at 2560 x 1440, makes it a little brighter with a soft glow round what shines (clean, as the game looks: no outlines, dark corners or added contrast) and writes `public/entry/<scene>.webp` at 1920 x 1080, as the films are. `--finish` does that again from the pictures already taken. The scenes are in `scripts/lib/entryscenes.js`: where the camera stands, the season and hour, how much its dark parts are lifted, and a `car` to park on the nearest road. Take a scene again when what it shows has changed (`look.js --rare bloodmoon` holds a rare night on, `none` rolls them as in the game, so look at the night pictures).
- **A new scene**: add it to `scripts/lib/entryscenes.js` and to `ANYWHERE` or `OWN`, then run the script for it.

## Testing

Headless tests live in `tests/*.test.js` and run via `bun run test`. `scripts/lib/mainmap.js` builds the real map from `public/map/main/` without a DOM (it places the tips, piles and pits by the game's rules, `townplan.js`), and `scripts/lib/canvas-stub.js` stubs canvas textures for asset tests. The cinematics (`cinematics/`) have no tests.

Playwright regression tests live in `tests/browser/*.pw.js`. This naming keeps them out of Bun's test discovery. Humans can run `bun run playwright` against an isolated Vite server on port 5178, or `bun run benchmark` against a production preview on 4188. Install the matching browsers with `bunx playwright install chromium firefox`. The two projects run sequentially. Performance samples have no hardware-specific pass threshold. The regression tests run Chromium on SwiftShader; the benchmark (`performance.pw.js`, `?bench` exposes `window.__world` in the build) asks for the machine's GPU and WebGPU in Chromium, uncaps the frame rate in both browsers (`--disable-frame-rate-limit`, Firefox `layout.frame_rate` 0), runs at 1600×900, and prints fps, p95, `cpuMs`, draw calls and triangles for three views on both qualities (Chromium on both backends) and a 3× debug-traffic run.

Map startup errors preserve both road plans. The panel provides a reload button in fallback mode. The game session owns delayed UI callbacks, which check the current state object before running. A failed board transition releases the overlay and travel promise so the player can retry. Construction timers can advance up to one second per frame, while movement still uses the shorter step.
