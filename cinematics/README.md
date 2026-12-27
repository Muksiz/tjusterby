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

The [intro](drive745/README.md), [Nightfall](nightfall/README.md) and [Arkivet 1975](#arkivet-1975) are 1920 × 1080 at 30 frames a second. New films are 2560 × 1440 at 60 frames a second unless asked otherwise: `size: [2560, 1440], fps: 60` in `film.js`, and `ship: 'public/films/….mp4'` for the
video the game plays. `bun cinematics/render.js --film <folder>` then renders the master and makes the game's copy, at most some
12 Mbit/s. Add the film to `films` in `package.json`.

### Films and production

Rendered films are not kept in git (`public/films/` is ignored): they are rendered for production. The build copies whatever
is in `public/`, so on a computer with a GPU, Chromium and FFmpeg:

```sh
bun run films     # every film the game plays, into public/films/
bun run build     # dist/ now has them; publish dist/
```

Nightfall uses the local recording at `~/Dropbox/Musik/zenith.flac` when available. It falls back to the level's
ambience on other machines. See [Nightfall](nightfall/README.md) for the score cues and master export.

A build made without them works: the game skips a film that isn't there and goes straight on to what comes after it (the intro:
to the hammock at home; the film of nightfall: to the car, by night). Code that plays a film must do the same (`src/story/intro.js` `showFilm` does, and other films use it), and must name the file in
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

[Trailer 2](trailer2/README.md) is being made: just over two minutes, fourteen new scenes from the refinery, the simhall, the
cabin on Emsalö and the data center. Its README has the storyboard and what is undecided. It needs no song.

```sh
bun run render-film --film trailer2
bun run storyboard --film trailer2
```

## Enskeri

[The newsreel about Enskeri](enskeri/SCRIPT.md), 59 s, plays in the main story when the doors of Lager 5 slam shut. It has taken over
the dumping off Africa and the arsenic scandal from Arkivet's films 4 and 6, which are gone. Its worn print (`enskeri/wear.js`)
shows twenty pictures a second. Africa is read from `~/Music`; without it a drum beat of the film's own keeps the time. Listen
to where the refrain falls after rendering: `REFRAIN` in `enskeri/plan.js` moves it.

```sh
bun cinematics/render.js --film enskeri
```

## Så funkar ett raffinaderi

[An educational minute](raffinering/SCRIPT.md) about how crude becomes petrol and diesel, following one drop through a museum model. It plays by the
distillation unit where the skybridge ends, needs no song, and took the place of the archive's films 3 and 4.

```sh
bun run storyboard --film raffinering
bun cinematics/render.js --film raffinering
```

## The safety film

[sakerhet](sakerhet/SCRIPT.md): the drawn film the player and the whistleblower watch in the changing room, in the look of an
information film from the sixties. One row in `sakerhet/plan.js` is one joke: delete it, or move it, and the rest follows. It needs
no song.

```sh
bun run preview-film --film sakerhet
bun cinematics/render.js --film sakerhet
```

## Tidsresan

[The time-lapse of the refinery](tidsresan/SCRIPT.md), just under a minute, plays in the main story when the player has found the guard's keys. It
replaces Arkivet's film 5 and shows every part of the game's refinery being built while the old part grows old. It builds the site from the game's own
plan, so render it again after a change to the refinery.

```sh
bun cinematics/render.js --film tidsresan
```

## Arkivet 1975

Films 7 and 8 of what was a side mission of its own: the main story plays them now
([how](../docs/architecture/films.md#the-refinerys-films-srcstoryfilmsjs-reeljs-redbookjs)). [The safety film](#the-safety-film),
[Så funkar ett raffinaderi](#så-funkar-ett-raffinaderi) and [Enskeri](#enskeri) took the place of the others.
Read [ARKIVET.md](ARKIVET.md) before making or editing a film.

`bun run films` includes them all. For one film, the following command makes both the review master and the game copy.
Specify both paths when overriding the default output. The renderer reads the score from the script's local path if present.

```sh
bun cinematics/render.js --film arkivet-5-gamla-delen --out ~/Videos/arkivet-5-gamla-delen.mp4 --ship public/films/arkivet-5.mp4
```

| Film | Year | Plays at | What it tells |
| --- | --- | --- | --- |
| 7 [Bensas dag](arkivet-7-bensas-dag/SCRIPT.md) | Today | Main gate, when Bensa is home (−192, −6); part of the main mission | The canteen's cat has a good day |
| 8 [Under raffinaderiet](arkivet-8-under-raffinaderiet/SCRIPT.md) | 1966 to today | The round hall under the control building | The cult, what is down there, and a post for the player |

**How it plays.** Each film plays as soon as the player is at its place (x and z in the refinery's metres), in order. *Dagbok* and the footsteps lead to the next. The ways between them are some 330 to 740 m
on foot, so a bicycle or a van is worth fetching. After it the player stands where they stood, and climbs or jumps down (a fall does no harm). Esc skips a film, and nothing says so. A film that isn't
rendered is skipped without a word and counts as seen. After film 8 the red book lies on the desk at home, with all of them to see again, and the safety film first.

**What it is about.** Tankers bring crude oil from elsewhere to Sköldvik. Näste refines it into petrol, diesel and other products.
The sounding line at buoy eight measures the depth of the approach to the harbour. It returns beneath the quay in film 8.
The refinery is the main character: how it was built, how it always wanted to be bigger, and how the part that was once its pride was
switched off and given back to the forest. The drums run through it as the thing nobody wants to deal with: they pile up behind Pumphus 3, go into the sea in 1970, and
a second consignment comes back in 1975. The cult has the last film, and only that.

**Rules for all of them** (films 1 and 2 are in git history)

- **The view.** One camera, high up where the player stands in film 1, looks over the old part to all the rest. Films 1 and 2 share the same drawing and framing. [Tidsresan](tidsresan/SCRIPT.md) looks across the same yard from the south in 3D. Film 3 sees it from the other side.
- **What is a ruin in the game is seen new.** Pumphus 3, the wagons, the small tanks, the settling basin, the pipe portals, the lorry and the column that fell. The player walks past them
  between the films, and should recognise each one.
- **The little spruce** with the red ribbon is in films 1, 2, 4 and 7 (in the background), a little taller each time. Nobody ever says anything about it. **The sign** goes
  from `NYA DELEN` in film 2 to `GAMLA DELEN` in film 7. The original appears again in film 8.
- **The cult has one film,** the eighth. In films 1 to 6 there are no robes, no hoods and no Latin: only a staff committee named in the red book. Film 7 ends with a sleeve and a piece of pike.
  Nobody has a name or a face, and people grow old and hand on their robes.
- **One odd thing in a film at most** in films 1 to 7 (a tug, a breath, a pat), over in a second or two, and nobody mentions it again. Film 8 is all odd, but not even there do we see what it is that breathes.
- **The red book** ends every film with a new paragraph, in a new handwriting. *Pressansvarig* (films 2, 6 and 8) is the running joke, and its answer is the player.
- **Bensa** has film 7, and a tail in film 8. She is a *hon*, as in the rest of the game.
- **Thriller and jokes, never horror.** Nobody is hurt. The jokes are dry, and nobody in the films thinks they are funny.
- **Straight into the past.** Each film opens in its own time and doesn't show the place as it is today.
- **Only films 1 and 2 are drawn.** The forest and the new refinery share one illustrated view. Films 3–8 use Three.js throughout,
  in the style of Nightfall. The dry company voice survives in titles, captions and the red book.
- No narrator. All lines and cards are Swedish text on the screen, with room left to have the lines spoken later.
- 1920 × 1080 at 30 frames a second.
- **Music:** one song each, from `~/Music`; the path is in each script. The times in the beats are to be fitted to the song when a film is made. The songs are
  commercial recordings: keep them and the videos out of Git, as with nightfall's.

The facts come from Finnish Wikipedia: [the scandal](https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali),
[the refinery](https://fi.wikipedia.org/wiki/Porvoon_%C3%B6ljynjalostamo) and [the company](https://fi.wikipedia.org/wiki/Neste_(yritys)). Each script says what is true and what is
invented. No real person is named or portrayed, and the company is called Näste.
