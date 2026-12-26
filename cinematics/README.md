# Three.js cinematics

All films share the review commands and the Chromium + ffmpeg renderer. Run from the repository root.
Use `--film <folder>` to select a film. Omitting it selects [intro](intro/README.md).

```sh
bun run storyboard --film example
bun run inspect turn --film example --every 0.25
bun run inspect-model block --film example --time 0.5
bun run preview-film return --film example
bun run render-film --film example
bun cinematics/render.js --film example --still 0,1.5 --w 640 --h 360
```

Open the storyboard sheets in `cinematics/<folder>/out/storyboard/`. Check the composition, cuts and text.
Use `inspect` to sample a problem shot and `inspect-model` for six views of a pose. Read `report.json`
alongside the sheets. It lists sample times, brightness and changes between frames, flags near-black,
near-white and static images, and includes camera transforms when provided. Check flagged frames visually.
Compare before and after edits with separate `--out` directories, then preview motion and sound before the
final render. All default output stays in the film's ignored `out/` directory.

- Both `inspect` and `preview-film` default to the whole film. Inspection uses one-second intervals by
  default and supports up to 300 samples. Previews default to 640 × 360 at 12 fps.
- `render-film` defaults to the film's own `size` (1920 × 1080 without one) and frame rate. Both video commands take `--fps` and
  `--song` for films with audio. Use a filename for video `--out`.
- All five commands take `--width` (16:9, multiples of 32), `--chrome`, `--gl swiftshader` for software
  rendering, and `--q` for film-specific query parameters.

## Standard for films in the game

The [intro](drive745/README.md) and the film in which [night falls](nightfall/README.md) are 1920 × 1080 at 30 frames a second. New films are 2560 × 1440 at 60 frames a second unless asked otherwise: `size: [2560, 1440], fps: 60` in `film.js`, and `ship: 'public/…mp4'` for the
video the game plays. `bun cinematics/render.js --film <folder>` then renders the master and makes the game's copy, at most some
12 Mbit/s. Add the film to `films` in `package.json`.

### Films and production

Rendered films are not kept in git (`public/**/*.mp4` is ignored): they are rendered for production. The build copies whatever
is in `public/`, so on a computer with a GPU, Chromium and FFmpeg:

```sh
bun run films     # every film the game plays, into public/
bun run build     # dist/ now has them; publish dist/
```

Nightfall uses the local recording at `~/Dropbox/Musik/zenith.flac` when available. It falls back to the level's
ambience on other machines. See [Nightfall](nightfall/README.md) for the score cues and master export.

A build made without them works: the game skips a film that isn't there and goes straight on to what comes after it (the intro:
to the hammock at home; the film of nightfall: to the car, by night). Code that plays a film must do the same (`src/story/intro.js` `showFilm` does, and other films use it), and must name the file in
JavaScript, not in the HTML, where Vite stops the build at a missing file. Render again after changing a film's code; an old
video in `public/` is otherwise built in as it is.

## Add a film

Copy [example/film.js](example/film.js) and [example/main.js](example/main.js) into a new folder under
`cinematics/`. Use a folder name starting with a letter or digit and containing letters, digits, hyphens or
underscores. The commands discover the folder directly. No registry or HTML page is required.

1. Default-export a plain object from `film.js`. It runs in Bun and the browser. Supply `duration` in seconds
   and `beats` as ordered `[seconds, label]` pairs. Optional fields are `size` (`[width, height]`), `fps` (default 30), `shots` mapping
   names to `[start, end)` intervals (`all` is automatic), `models` as names, and `modelTime` (default 0).
   For accurate diagnostics set `letterbox` to the fraction of height covered by each bar and provide
   `fade(t)` returning visibility from 0 to 1.
2. Export `init({ width, height, plan })` from `main.js`. It may be async. Return a Three.js `renderer`
   sized to those pixels and a synchronous `frame(t, sample)` that draws to its canvas at any absolute time.
   Use pixel ratio 1 and preserve the drawing buffer. Return `cam` for camera diagnostics. During sheet capture
   the optional `sample` object accepts extra JSON metrics. Live playback belongs in a separate page or behind
   a guard that skips it when the `render` query parameter is present.
3. For `plan?.model`, return `{ renderer, target }` with the selected Object3D posed at `plan.frames[0].t`.
   Shared code reparents it into a neutral scene and frames each view. Optionally return
   `overlay(ctx, x, y, cam)` to draw diagnostics at each tile origin when `plan.rig` is set.
4. For sound, return an optional `audio(song)` function yielding the full WAV as an ArrayBuffer or Promise.
   The argument is the supplied song's bytes or null. The renderer trims the track to the preview interval.

## Trailer

The [summer trailer](trailer/README.md) runs 2:05.46 at 24 fps. Pass the local 4:51 recording of
*The Boys of Summer* with `--song`. The music starts at 0:38.50, after the game's intro, and plays uncut
from its first note, fading out in the instrumental break after the first chorus. Omit the song for the intro's sound only.
Keep the song and scored exports outside Git.

```sh
bun run render-film --film trailer --song ~/Dropbox/Musik/the_boys_of_summer.flac
bun run render-film --film trailer --q noaudio
bun run storyboard --film trailer
bun run inspect --film trailer --every 1 --width 320
bun run inspect drift --film trailer --every 0.33
```

## Trailer 2

[Trailer 2](trailer2/README.md) is being made: just over two minutes, fourteen new scenes from the refinery, the simhall, the
cabin on Emsalö and the data center. Its README has the storyboard and what is undecided. It needs no song.

```sh
bun run render-film --film trailer2
bun run storyboard --film trailer2
```
