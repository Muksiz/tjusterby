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
  default and supports up to 300 samples. Previews default to 1280 × 720 at 30 fps for in-game films (those with `ship`) and 640 × 360 at 12 fps for other films.
- `render-film` defaults to the film's own `size` (1920 × 1080 without one) and frame rate. Both video commands take `--fps` and
  `--song` for films with audio. Use a filename for video `--out`.
- All five commands take `--width` (16:9, multiples of 32), `--chrome`, `--gl swiftshader` for software
  rendering, and `--q` for film-specific query parameters.

## Standard for films in the game

All in-game films use **1080p at 30 fps** for production. Set `size: [1920, 1080]`, `fps: 30` and
`ship: 'public/films/….mp4'` in `film.js`. Add the film to `films` in `package.json`.

### Working copies in the game

Until further notice, use **720p at 30 fps** for all working copies in `public/films/`. For example, to replace just the refinery lesson, run

```sh
bun run preview-film --film how-a-refinery-works --out public/films/how-a-refinery-works.mp4
```

Use the whole film for a game copy. Keep individual shot previews in the film's `out/` directory.

### Films and production

`bun run films` uses each film's `size` and `fps` for production. To export a single production master and its game copy
(at most about 12 Mbit/s), run `bun cinematics/render.js --film <folder>`.

Rendered films are not kept in git (`public/films/` is ignored): they are rendered for production. The build copies whatever
is in `public/`, so on a computer with a GPU, Chromium and FFmpeg:

```sh
bun run films     # every film the game plays, into public/films/
bun run build     # dist/ now has them; publish dist/
```

Nightfall uses the local recording at `~/Dropbox/Musik/zenith.flac` when available. It falls back to the level's
ambience on other machines. See [Nightfall](nightfall/README.md) for the score cues and master export.

A build made without them works: the game skips a film that isn't there and goes straight on to what comes after it (the intro:
to the Tycoon view over the map (the intro); the film of nightfall: to the car, by night). Code that plays a film must do the same (`src/story/intro.js` `showFilm` does, and other films use it), and must name the file in
JavaScript, not in the HTML, where Vite stops the build at a missing file. Render again after changing a film's code; an old
video in `public/films/` is otherwise built in as it is.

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

The [Slam rough cut](trailer2/README.md#slam-rough-cut) combines rendered shots with three new character credits.
Run `sh cinematics/trailer2/slam/render.sh` once the local recordings and previews are in place.

[A pool of scenes for trailer 2](trailer2-scenes/README.md), with no song or order yet: five of the road the game's development
has taken and eight of the game (`--film trailer2-scenes`).

[Trailer 2](trailer2/README.md) is being made: just over two minutes, fourteen new scenes from the refinery, the simhall, the
cabin on Emsalö and the data center. Its README has the storyboard and what is undecided. It needs no song.

```sh
bun run render-film --film trailer2
bun run storyboard --film trailer2
```

## I den här byn

[A vertical short](in-this-town/README.md), 15.5 s, made by GEM-1 in the manner of the "In This Town" videos: a sketch for the
start of trailer 2, not yet cut into it.

## Enskeri

[The newsreel about Enskeri](enskeri-newsreel/SCRIPT.md), 59 s, plays in the main story when the doors of Lager 5 slam shut.
It tells of the dumping off Africa and the arsenic scandal. Its worn print (`enskeri-newsreel/wear.js`)
shows twenty pictures a second. Africa is read from `~/Music`; without it a drum beat of the film's own keeps the time. Listen
to where the refrain falls after rendering: `REFRAIN` in `enskeri-newsreel/plan.js` moves it.

```sh
bun cinematics/render.js --film enskeri-newsreel
```

## Så funkar ett raffinaderi

[An educational minute](how-a-refinery-works/SCRIPT.md) about how crude becomes petrol and diesel, following one drop through a museum model. It plays by the
distillation unit where the skybridge ends and needs no song.

```sh
bun run storyboard --film how-a-refinery-works
bun run preview-film --film how-a-refinery-works   # 720p, 30 fps
bun cinematics/render.js --film how-a-refinery-works   # production, 1080p, 30 fps
```

## The safety film

[The safety film](safety-film/SCRIPT.md): the drawn film on the camcorder in the changing room, in the look of an
information film from the sixties. One row in `safety-film/plan.js` is one joke: delete it, or move it, and the rest follows. It needs
no song.

```sh
bun run preview-film --film safety-film
bun cinematics/render.js --film safety-film
```

## Tidsresan

[The time-lapse of the refinery](time-lapse/SCRIPT.md), just under a minute, is on the camcorder in the refinery's old office. It
shows every part of the game's refinery being built while the old part grows old. It builds the site from the game's own
plan, so render it again after a change to the refinery.

```sh
bun cinematics/render.js --film time-lapse
```

## The refinery's films

The first mission has these. All but the last are watched at a camcorder, in any order ([how](../docs/architecture/films.md#the-refinerys-films-srcstoryfilmsjs-camcordersjs-reeljs-redbookjs)). Read
[ARKIVET.md](ARKIVET.md) before making or editing one. `bun run films` renders them all.

| Film | Plays | What it tells |
| --- | --- | --- |
| [Säkerhetsfilmen](safety-film/SCRIPT.md) | In the changing room | Safety, as the company sees it |
| [Enskeri](enskeri-newsreel/SCRIPT.md) | In Lager 5 | The dumping off Africa and the scandal of 1975 |
| [Så funkar ett raffinaderi](how-a-refinery-works/SCRIPT.md) | By the distillation unit | One drop's way from crude to petrol and diesel |
| [Bensas dag](bensas-day/SCRIPT.md) | In the main gate's house | The canteen's cat has a good day |
| [Tidsresan](time-lapse/SCRIPT.md) | In the old office | The refinery is built while the old part grows old |
| [Under raffinaderiet](under-the-refinery/SCRIPT.md) | On one's knees before the leader | How the cult makes magnates and whom it has chosen next |

*Bensas dag* and *Under raffinaderiet* were films 7 and 8 of a side mission that is gone, *Arkivet 1975*.
Each film's file in `public/films/` is named after its folder. Esc skips a film, and one that isn't rendered is passed without a word. The red book at home has a page for each.

**Rules for all of them**

- **The refinery is the main character:** how it was built, how it always wanted to be bigger, and how the part that was once its pride was switched off and given back to the forest.
- **The cult has one film,** the last. Nobody in it has a name or a face. *Bensas dag* ends with a sleeve and a piece of pike.
- **Bensa** is a *hon*, as in the rest of the game.
- **Thriller and jokes, never horror.** The jokes are dry, and nobody in the films thinks they are funny.
- All lines and cards are Swedish text on the screen.
- **Music:** *Under raffinaderiet* uses John Carpenter’s *Wraith*. Local recordings come from `~/Music`. Each script gives the path. The songs are commercial recordings: keep them and the videos out of Git, as with nightfall's.

The facts come from Finnish Wikipedia: [the scandal](https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali),
[the refinery](https://fi.wikipedia.org/wiki/Porvoon_%C3%B6ljynjalostamo) and [the company](https://fi.wikipedia.org/wiki/Neste_(yritys)). Each script says what is true and what is
invented. No real person is named or portrayed, and the company is called Näste.
