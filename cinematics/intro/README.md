# Intro cinematic

A standalone three.js film, separate from the game (not linked from it yet): a winter drive at dusk in an old
American muscle car, the studio card, a star-trail time-lapse and the game's title. Every model, texture and sound
is made here from scratch (nothing is shared with `src/`). The look borrows from late-90s PC games, early CGI and
CD-ROM edutainment. About 50 seconds.

## The film

1. **The road (0–9.4 s).** Dusk, light snow, a winding road with an 80 sign, a field with farms on the left, a
   cliff on the right. A crane shot comes down as the car approaches; the V8 swells a little as it nears.
2. **Inside (9.4–21.8 s).** Behind the driver's shoulder. He takes his phone from its clip on the dash, taps a
   made-up arena card game twice, swipes to the music player ("Spellista · Bängerin") and taps play. The song starts,
   he smiles, and 0.4 s later floors it: the automatic kicks down and the engine winds up. The camera swings round to
   his face (the phone's back, a realme C100, faces it), then he clips the phone back and cruises with one hand on the
   wheel. The radio shows the time.
3. **Outside (21.8 s on).** The car pulls away at well over 130 km/h; a speed camera by the road flashes as it
   passes. The camera tilts up to the northern sky; "Gupi Games Studio presents" fades in, 14.3 s after the song
   started.
4. **The time-lapse.** Once round: evening, a clear night with the stars wheeling round the pole star ("Gupi Games
   Studio presents" stays up through it), and the next morning with clouds racing by, where "Tjusterby Tycoon" fades
   in. Picture and sound fade out together.

The titles are dark matte letters with a soft bevel whose edges catch the light of the picture behind them.

## Watch it

```sh
bun run dev        # then open /cinematics/intro/index.html
```

Click "Spela intro" to play. The song is not in the repository: choose a local audio file on the start screen and it
starts when the driver taps play. `?t=20` starts at 20 seconds.

## Render a video

```sh
bun cinematics/intro/render.js --song ~/path/to/song.opus     # -> cinematics/intro/out/intro.mp4 (git-ignored)
bun cinematics/intro/render.js --song ~/song.opus --out ~/Downloads/intro.mp4
bun cinematics/intro/render.js --still 4,21.8,38 --w 960 --h 540  # PNG stills of single moments, for checking shots
```

The compatibility entry point `render.js` delegates to `../render.js`, which serves the capture page with Vite, opens it in headless Chromium (Playwright's, or `--chrome path`) with
`?render`, pipes every frame into ffmpeg (H.264, CRF 14) and muxes the soundtrack, which the page renders offline.
The song is read from where it lies and only served to the page; never commit it. A full 1080p render takes about
80 s on a GPU. If the page fails, it reports the error and the render stops. Options: `--w --h --fps`, `--from --to`
(frames), `--gl swiftshader` without a GPU, `--q "nobloom&hide=driver,cabin,snow,birches"` for debugging.

## How it is built

- `lib/` is pure logic, no DOM and no three.js, tested in `tests/` (run by `bun test` with the game's tests):
  - `timeline.js`: when each shot starts (`T`), the car's drive (cruise, kickdown, the shift), the driver's
    gestures, the phone's screens, the hour of the day and the time-lapse's pace, snow, clouds, fades and the two
    title cards.
  - `road.js`: the road as an arc-length curve; `side` is positive to the left of travel (the field).
  - `shots.js`: the car's pose and the three shots' cameras, and what the microphone hears.
  - `astro.js`: the sun and the stars over Borgå in February.
  - `v8.js`, `sfx.js` and `soundscape.js`: the cross-plane V8, tyres, wind, and the short effects (phone taps and
    blips, the clip, the gearbox's clunks, whooshes at the cuts), synthesised sample by sample.
- `gfx/` builds the scene: terrain and cliff, forest, farms (smoke from the main houses) and road furniture, the car
  (lofted body with its cabin, the radio clock), the driver (cap, glasses, hoodie) and his phone, the sky with
  clouds and star trails, snow, and the 90s post-processing (bloom, lens flare, Bayer dither, grain, letterbox, the
  title cards).
- `audio.js` plays the engine, the effects and the song through the same graph live and offline.

Everything is a pure function of time, so a render is deterministic.

## Visual review

The [shared cinematic tools](../README.md) default to this film. Use `--film <folder>` for another one.

Run these from the repository root with Chromium and ffmpeg installed. Start with the storyboard, inspect a
suspect sequence or pose, edit the scene, then repeat the same command and compare. Use separate output
directories for before and after if you want to keep both.

```sh
bun run storyboard                                   # 18 beats, including both sides of each cut and the flash
bun run inspect interior --every 0.25 --out /tmp/before
bun run inspect-model driver --time 14.8 --rig
bun run inspect-model car --time 23.2 --width 640
bun run inspect interior --every 0.25 --out /tmp/after
bun run preview-film interior --width 640 --fps 12    # MP4 with sound, omit the shot for the whole film
bun run render-film --song ~/song.opus                # full film at 1920 × 1080, 30 fps
```

- Open the PNGs listed in `report.json` in order. Each sheet shows up to 12 samples, left to right, with
  absolute film times in seconds. Use `--still` on the original renderer to check a frame at full resolution.
  Look at framing across cuts, hand contact, text legibility and continuity between samples. Watch a preview
  for motion and audio sync before the final render.
- The report gives mean brightness and mean absolute RGB change from the previous sample on a 0–255 scale,
  excluding the letterbox. Orange labels flag near-black, near-white or nearly identical frames. Fades suppress
  dark and static warnings. Inspect flagged samples visually. A deliberate hold can trigger a warning, and
  grain can conceal a freeze.
- Film samples include the world camera position, quaternion and vertical field of view, plus leftMissCm and
  rightMissCm for the distance between each hand and its animation target. Model reports give those distances
  once for the selected pose. They measure reach limits, not mesh collisions.
- Model sheets show six angles under neutral lights. The driver includes the phone and its dashboard clip.
  Add `--rig` to see the arm chains in cyan and any shortfall to the requested hand position in red.
- Shot choices are `road`, `interior`, `departure`, `lapse` and `all` (default). Inspection samples start at
  the shot boundary, every second by default, up to 300 samples. Video clips use the first frame at or after
  each boundary, excluding the next shot. Both video commands take an optional `--song`.
- Sheets go to `out/<storyboard|shot|model>/`, videos to `out/preview-<shot>.mp4` or `out/intro.mp4`.
  Repeating a command overwrites matching files. `--out` takes a directory for sheets or a filename for video.
  Widths are multiples of 32 for 16:9 output. Use `--chrome path` or `--gl swiftshader` for software rendering
  (slow on the full landscape). Use `--q "nobloom&hide=snow"` to isolate effects in film shots.
