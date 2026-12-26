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

Eight planned films that replace the eight papers in the side mission *Arkivet 1975* ([story](../docs/story-mode.md#side-missions)). Only the scripts
exist: nothing is built or rendered. They are one thriller in eight parts, some 7 min in all. Each plays when the player reaches
its place, in order, and *Dagbok* and the footsteps lead on to the next. The places lie so that each way crosses the site, which is
long enough to want a bicycle or a van.

| Film | Place | Year | What it tells |
| --- | --- | --- | --- |
| 1 [Borrhålet](arkivet-1-borrhalet/SCRIPT.md) | The flare's tower, at the top | 1963 | The drill reaches something that pulls back |
| 2 [Vätgasen](arkivet-2-vatgasen/SCRIPT.md) | The hydrogen unit | 1965–66 | The refinery won't start until it is promised something |
| 3 [Invigningen](arkivet-3-invigningen/SCRIPT.md) | The pump house in the abandoned corner | 1966 | Eight sign a contract with nine lines |
| 4 [Mässing](arkivet-4-massing/SCRIPT.md) | The smithy | 1968 | A smith follows them down, and is gone in the morning |
| 5 [Trivselkommittén](arkivet-5-trivselkommitten/SCRIPT.md) | The main office | 1969–73 | The cult grows, its founders age, the robes stay |
| 6 [Fyrahundra](arkivet-6-fyrahundra/SCRIPT.md) | The laboratory | 1974, 1970 | What is in the drums, and the first 400 in the sea |
| 7 [Vem ringde?](arkivet-7-vem-ringde/SCRIPT.md) | Quay 1, at the shore end of the jetty | 1975 | The scandal, as a hunt for the one who talked |
| 8 [Den nionde](arkivet-8-den-nionde/SCRIPT.md) | The control building | 1975 to today | More drums come home than left, and the player was expected |

**What is going on.** Something lies under Sköldvik. It keeps the refinery running, and in return it is carried out to sea, a drum at a
time: the arsenic waste is the thing itself, in parts. 400 drums got out in 1970. A newspaper stopped the other 690 in 1975. Now
Eagle S is to finish it, and this time the cult has seen to it that the newspaper is on its side.

**Who is in them.** *Maj*, 22 in 1963, keeps count in a red notebook. She is one of the eight, and the one who talks. *Evald* is the foreman who
becomes the leader. *Runar* is the smith and *Göran* the young stevedore, the night shift's Göran of today. All are invented, and no real person is
named or portrayed. The company is called Näste.

**Rules for all eight**

- **Counting** is the thread: eight people, nine lines, 57 metres, 03.08, 400, 690, 756. When a number is wrong, something is wrong.
- **Show less.** The thing is a glint in film 1, breath in 2, a draught in 3, a shadow in 4 and an empty robe in 5. The eye is seen clearly
  first in 6, an empty hood first in 7. Never gore: people are there, and then they are not.
- **End on a question.** The last picture of each film is what makes the player go to the next place.
- **The humour is dry and on paper**: stamps, minutes, crossed-out words. Nobody in the films thinks anything is funny.
- **Straight into the past.** Each film opens on a close-up of a thing from its own time, and doesn't show the place as it is today.
- No narrator. Lines and title cards are Swedish text on the screen. The 60s are cold and bleached, the 70s warm and grainy.
- 2560 × 1440 at 60 frames a second. Esc skips, and nothing says so. A film that isn't rendered is skipped without a word and
  counts as seen.

The facts come from Finnish Wikipedia: [the scandal](https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali),
[the refinery](https://fi.wikipedia.org/wiki/Porvoon_%C3%B6ljynjalostamo) and [the company](https://fi.wikipedia.org/wiki/Neste_(yritys)). Each script says what is true and what is invented.
