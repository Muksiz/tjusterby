# Nightfall

An 87.9-second teaser for *Välkommen till familjen*. When the player gets back in the silver Volkswagen Passat Variant
after seeing the men at the fence, [nightfall.js](../../src/story/nightfall.js) plays `public/films/nightfall.mp4` once. Esc skips the film.
Without the file, the [story](../../docs/story-mode.md) goes straight to the car at night.

## Render and review

The master and the game copy both run at 1920 × 1080, 30 fps (2,637 frames). Run these commands from the repository root.
The renderer reads Kavinsky’s *Zenith* from **`~/Dropbox/Musik/zenith.flac`**. Keep the recording and both videos out of Git.
Use `--song` if the same recording is elsewhere. Without a local recording the renderer uses the refinery soundscape.
Stills and storyboards need no audio.

```sh
bun run storyboard --film nightfall
bun run preview-film --film nightfall
bun cinematics/render.js --film nightfall --still 2,4,6,9,11,13,15,17,19,21,24,27,33,48,69,85
bun cinematics/render.js --film nightfall --out ~/Videos/Tjusterby-Nightfall-v5.mp4 --ship public/films/nightfall.mp4
```

With no output options, `bun cinematics/render.js --film nightfall` writes the master to `out/nightfall.mp4` and also makes
the game copy. `bun run films` includes the same render. The build takes whatever is in `public/` at build time.

## Edit

The 38 shots start with the first note. The quiet passage plays intact through the star trails.
At 26.61 seconds the first kick brings up the main gate. From there the cuts follow a 94 BPM grid.
The flare and the lighting run independently of the beat. The edit skips four repeated bars, crossing from beat 8 to beat 24 with 75 ms of overlap
just before the kick. At 77.67 seconds the instrumental lift takes us above the stacks. The last five
beats fade out with the return to the Passat.

| Time | Picture |
| ---: | --- |
| 0:00 | Rise from the Passat at the end of the gravel road |
| 0:03.15 | The three smokers finish their break and walk back through the fence |
| 0:07.31 | Daylight over Sköldvik |
| 0:10.16 | Process and tank displays, a lab sample, a presentation and the director on the phone |
| 0:17.62 | The fox lies down, wraps its tail around its nose and closes its eyes |
| 0:21.44 | The sun sets over the stacks, lights come on and the stars turn |
| 0:26.61 | Main gate, Näste van and works bicycles, pipe rack and reactors |
| 0:38.10 | Truck park, control room and gauges |
| 0:47.04 | Bensa turns on her crate, then the scale model |
| 0:52.14 | From the miniature to the real plant, up to the flare, over the tank farm |
| 0:59.80 | Lager 5 and its cargo |
| 1:06.18 | The same drums aboard Eagle S, the wheelhouse and the name on the bow |
| 1:13.84 | Above the tanker manifold, then the reactor caps |
| 1:17.67 | Stacks, spherical tanks, overhead and back to the parked car |

## Set

- `main.js` builds a separate instance of the first mission through `buildOilWorld`. The mission hooks give the
  camera control and let the film add scenery before the lights and geometry are baked. The trucks run on film time.
  The `parked` list reserves ten of the bays for the film. The game keeps its usual fourteen.
  The film opts into `fullDetail` to keep the site's geometry, vehicle models, plants and windsocks at their
  highest detail regardless of distance. The game keeps its usual viewing distances.
- `set.js` adds the turnout, vegetation, gravel, pipes, warehouse fittings and practical lights. It supplies
  a wooded coast beyond the fence. The turnout follows the final tangent of road `s77` in the main map,
  with the car parked just short of node `n112`. The level provides the ship, vehicles, buildings, signs and machinery.
- `freight.js` sets out the level's pallets (`src/assets/oil/drums.js`) at full detail in the warehouse and on the ship, and
  draws the Lager 5 and ARSENIK signs on dedicated textures. The warehouse aisle, its lamps and pipes are the level's own.
- `eagle.js` adds bridge and deck fittings. In the film a severed chain hangs from each hawse pipe.
- `flare.js` traces the camera rays through a moving volume of hot gas and smoke at each flare tip.
- `vessels.js` dresses the reactors with flanges, bolts, inspection covers and instrumentation.
- `light.js` holds daylight through both fox shots, then animates the sun, clouds and star trails. The lens uses the scene's HDR colour and depth for focus,
  contact shadows, glow and grading before tone mapping.
- `crew.js` animates the smokers and staff using the game's worker faces and hands.
- `office.js` draws the two monitors and the strategy slide at close-up resolution.
- `bensa.js` instantiates the mission's tabby from `src/assets/oil/cat.js`, including her full coat.
- `fox.js` bends the coat along the spine and tail, folds the legs and poses the head across both shots.
- `plan.js` holds the camera tracks and score cues. `film.js` exposes the shot names to the shared review tools.
  `sound.js` renders stereo at 48 kHz.
