# Nightfall

A 108.3-second teaser for *Välkommen till familjen*. When the player gets back in the Supra after seeing the men at the
fence, [nightfall.js](../../src/story/nightfall.js) plays `public/story/nightfall.mp4` once. Esc skips the film.
Without the file, the [story](../../docs/story-mode.md) goes straight to the car at night.

## Render and review

The master and the game copy both run at 1920 × 1080, 30 fps (3,249 frames). Run these commands from the repository root.
The renderer reads Kavinsky’s *Zenith* from **`~/Dropbox/Musik/zenith.flac`**. Keep the recording and both videos out of Git.
Use `--song` if the same recording is elsewhere. Without a local recording the renderer uses the refinery soundscape.
Stills and storyboards need no audio.

```sh
bun run storyboard --film nightfall
bun run preview-film --film nightfall
bun cinematics/render.js --film nightfall --still 2,10,17,23,27,33,48,69,85,91
bun cinematics/render.js --film nightfall --out ~/Videos/Tjusterby-Nightfall.mp4 --ship public/story/nightfall.mp4
```

With no output options, `bun cinematics/render.js --film nightfall` writes the master to `out/nightfall.mp4` and also makes
the game copy. `bun run films` includes the same render. The build takes whatever is in `public/` at build time.

## Edit

The recording starts with the first frame. The opening follows the free timing of the quiet passage. At 26.61 seconds
the first kick brings up the main gate. From there the cuts and flare surges follow a 94 BPM grid.
The instrumental lift at 87.89 seconds opens out from the ship's name to the whole tanker. The sound fades over
the final eight beats before the next vocal.

| Time | Picture |
| ---: | --- |
| 0:00 | Rise from the Supra, sunset over Sköldvik, the fox settles down, stars turn over the plant |
| 0:26.61 | Main gate, Näste van and works bicycles, under the pipes, towers and truck park |
| 0:47.04 | Control room, instruments, laboratory and scale model |
| 0:57.25 | From the miniature to the real plant, up to the flare, across the roof bridge |
| 1:07.46 | Lager 5, the warning and the cargo |
| 1:17.67 | The same drums aboard Eagle S, the wheelhouse and the name on the bow |
| 1:27.89 | Wide from the water, stacks, spherical tanks, overhead and back to the parked car |

## Set

- `main.js` builds a separate instance of the first mission through `buildOilWorld`. The mission hooks give the
  camera control and let the film add scenery before the lights and geometry are baked. The trucks run on film time.
- `set.js` adds the turnout, vegetation, gravel, pipes, warehouse fittings and practical lights. It supplies
  a wooded coast beyond the fence. The level provides the ship, vehicles, buildings, signs and machinery.
- `light.js` animates the sun, clouds and star trails. The lens uses the scene's HDR colour and depth for focus,
  contact shadows, glow and grading before tone mapping.
- `fox.js` poses the fox, with fur attached to the moving parts.
- `plan.js` holds the camera tracks and score cues. `film.js` exposes the shot names to the shared review tools.
  `sound.js` renders stereo at 48 kHz.
