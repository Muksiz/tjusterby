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

## Arkivet 1975

Eight planned films that replace the eight boxes of papers in the side mission *Arkivet 1975* ([story](../docs/story-mode.md#side-missions)). Only the
scripts exist: nothing is built or rendered. They are one thriller in eight parts, with jokes, some 8 min in all.
**Whoever makes them starts with [ARKIVET.md](ARKIVET.md)**: the look, the work order, what to copy from and how the game plays them.

| Film | Year | Plays at | What it tells |
| --- | --- | --- | --- |
| 1 [Borrhålet](arkivet-1-borrhalet/SCRIPT.md) | 1963 | South-west flare tower, 57 m up (−192, 413) | A drill hole in the forest, and something that tugs at the rope |
| 2 [Vätgasen](arkivet-2-vatgasen/SCRIPT.md) | 1965–66 | Hydrogen unit's column, 32 m (−172, −95) | The refinery won't start until it is promised "what is left over" |
| 3 [Invigningen](arkivet-3-invigningen/SCRIPT.md) | 1966 | Roof of tank T-109, 20 m (224, −359) | The committee is formed in an empty tank, and the echo answers in Latin |
| 4 [Nattvakten](arkivet-4-nattvakten/SCRIPT.md) | 1968 | Crude distillation column, 65 m (−171, −338) | A watchman chases eight robes up a tower |
| 5 [Fyrahundra](arkivet-5-fyrahundra/SCRIPT.md) | 1970 | Vapour recovery by the shore, 19 m (219, −92) | 400 drums are dumped off Africa |
| 6 [Trivselkommittén](arkivet-6-trivselkommitten/SCRIPT.md) | 1970–74 | Catalytic cracker, 50 m (23, 325) | The first eight retire, the robes are handed on, the committee grows |
| 7 [Hemlig last](arkivet-7-hemlig-last/SCRIPT.md) | 1975 | Loading pumps by the quay, on the ground (214, −55) | The scandal, as a race between a ship and a newspaper |
| 8 [Pressansvarig](arkivet-8-pressansvarig/SCRIPT.md) | 1975 to today | The round hall under the control building | The drums come home with interest, and the player gets a post |

**How it plays.** Film 1 plays when the player has climbed the south-west flare tower. After that each film plays when the player has been at
its place for some two seconds (x and z in the refinery's metres), in order from 1 to 8. *Dagbok* and the footsteps lead to the next. Each way crosses the site, 390 to 500 m
as the crow flies, so a bicycle or a van is worth fetching. After it the player stands where they stood, and climbs or jumps down (a fall does no harm). There are no boxes and nothing to read. Esc skips a film, and nothing says so. A film that isn't
rendered is skipped without a word and counts as seen. After film 8 the red minute book lies on the desk at home, with all eight to see again.

**What is going on.** Something under Sköldvik keeps the refinery running, and was promised *what is left over* in return. The arsenic drums are the payment. 400
were delivered in 1970. In 1975 a newspaper stopped the next 690, and the debt has grown ever since: 756 drums in 2009, some 6,000 in Lager 5 today. Eagle S
is to pay it off.

**Rules for all eight**

- **The cultists are nobody.** No names, no faces, no main character: hands, backs, hats and hoods. Nobody goes on from film to film. People grow
  old and hand on their robes, and it is the robes that stay.
- **The red minute book** is what holds the series together. Every film ends with a new paragraph in it, in a new handwriting. *Pressansvarig* is the
  running joke, and its answer is the player.
- **We never see what is down there.** Only what it does: it breathes, tugs, knocks and answers.
- **Every film goes under the refinery once,** a little deeper each time, until film 8 shows all of it.
- **Thriller first, jokes always, horror never.** Nobody is hurt, those who come too close become members. The jokes are dry, in stamps and
  minutes, and nobody in the films thinks they are funny.
- **Straight into the past.** Each film opens in its own time and doesn't show the place as it is today.
- **An information film from the 1970s.** Drawn pictures are what the company tells, 3D is what really happened. Films 1 to 3 are drawn, and from
  film 4 on reality breaks in more and more.
- No narrator. All lines and cards are Swedish text on the screen, with room left to have the lines spoken later.
- 2560 × 1440 at 60 frames a second.
- **Music:** one song each, from `~/Music`; the path is in each script. The times in the beats are to be fitted to the song when a film is made. The songs are
  commercial recordings: keep them and the videos out of Git, as with nightfall's.

The facts come from Finnish Wikipedia: [the scandal](https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali),
[the refinery](https://fi.wikipedia.org/wiki/Porvoon_%C3%B6ljynjalostamo) and [the company](https://fi.wikipedia.org/wiki/Neste_(yritys)). Each script says what is true and what is
invented. No real person is named or portrayed, and the company is called Näste.
