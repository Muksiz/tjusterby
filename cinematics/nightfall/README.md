# Nightfall

A 87.9-second teaser for *Välkommen till familjen*. When the player gets back in the Supra after seeing the men at the
fence, [nightfall.js](../../src/story/nightfall.js) plays `public/story/nightfall.mp4` once. Esc skips the film.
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
bun cinematics/render.js --film nightfall --out ~/Videos/Tjusterby-Nightfall-v2.mp4 --ship public/story/nightfall.mp4
```

With no output options, `bun cinematics/render.js --film nightfall` writes the master to `out/nightfall.mp4` and also makes
the game copy. `bun run films` includes the same render. The build takes whatever is in `public/` at build time.

## Edit

The 40 shots start with the first note. The quiet passage plays intact through the star trails.
At 26.61 seconds the first kick brings up the main gate. From there the cuts and flare surges follow
a 94 BPM grid. The edit skips four repeated bars, crossing from beat 8 to beat 24 with 75 ms of overlap
just before the kick. At 77.67 seconds the instrumental lift reveals the whole tanker. The last five
beats fade out with the return to the Supra.

| Time | Picture |
| ---: | --- |
| 0:00 | Rise from the Supra at the end of the gravel road |
| 0:03.15 | The three smokers finish their break and walk back through the fence |
| 0:07.31 | Sunset over Sköldvik |
| 0:10.16 | A piping diagram, a lab sample, a presentation and the director on the phone |
| 0:17.62 | The fox lies down, wraps its tail around its nose and closes its eyes |
| 0:21.44 | The stars turn over the refinery |
| 0:26.61 | Main gate, Näste van and works bicycles, pipe rack, towers and valve |
| 0:38.10 | Truck park, control room, gauges, laboratory and scale model |
| 0:52.14 | From the miniature to the real plant, up to the flare, across the roof bridge |
| 0:59.80 | Lager 5, the warning and the cargo |
| 1:07.46 | The same drums aboard Eagle S, the wheelhouse and the name on the bow |
| 1:17.67 | Wide from the water, stacks, spherical tanks, overhead and back to the parked car |

## Set

- `main.js` builds a separate instance of the first mission through `buildOilWorld`. The mission hooks give the
  camera control and let the film add scenery before the lights and geometry are baked. The trucks run on film time.
  The film opts into `fullDetail` to keep the site's geometry, vehicle models, plants and windsocks at their
  highest detail regardless of distance. The game keeps its usual viewing distances.
- `set.js` adds the turnout, vegetation, gravel, pipes, warehouse fittings and practical lights. It supplies
  a wooded coast beyond the fence. The turnout follows the final tangent of road `s77` in the main map,
  with the car parked just short of node `n112`. The level provides the ship, vehicles, buildings, signs and machinery.
- `light.js` animates the sun, clouds and star trails. The lens uses the scene's HDR colour and depth for focus,
  contact shadows, glow and grading before tone mapping.
- `crew.js` animates the smokers and staff using the game's worker faces and hands.
- `fox.js` bends the coat along the spine and tail, folds the legs and poses the head across both shots.
- `plan.js` holds the camera tracks and score cues. `film.js` exposes the shot names to the shared review tools.
  `sound.js` renders stereo at 48 kHz.
