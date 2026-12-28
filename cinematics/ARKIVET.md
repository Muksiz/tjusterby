# Making the refinery's films

For whoever (a person or an AI agent) makes or changes a film that plays in the first mission. It began as the guide to *Arkivet 1975*, a side
mission with eight films. The side mission is gone, and so are its films but for the last two, now `bensas-day` and `under-the-refinery`.
What happens in a film is in its `SCRIPT.md`; the list of them is in [README.md](README.md#the-refinerys-films), and how the game plays them in
[films.md](../docs/architecture/films.md#the-refinerys-films-srcstoryfilmsjs-camcordersjs-reeljs-redbookjs). Read also CLAUDE.md and [nightfall's README](nightfall/README.md).

## What is decided

Jani has decided these. Don't change them without asking:

- The cult has one film, *Under raffinaderiet*, and is left out of the others. No names, faces or main characters among the cultists. In the finale the eye in the drop opens above the inverted refinery.
- Follow each script for sound. *Under raffinaderiet* uses the local recording of *Wraith* when available.
- Text on the screen, in Swedish, and no voices.
- Thriller and jokes, not horror.
- No film is longer than a minute, but for the safety film (27 December 2026). The two old ones, *Bensas dag* and *Under raffinaderiet*, are longer still.

Free to choose: cuts, camera, timing, gags in the background, and how a beat is solved, as long as the story point and the last picture stay.
If something in a script turns out not to work, change the script in the same commit as the film.

## The look

**Drawn** is only [the safety film](safety-film/SCRIPT.md). The rostrum, lettering and wear are in `arkivet-lib/print.js`, the people in `safety-film/cast.js`.

**3D.** Keep the game cinematics’ existing art direction in every scene. Match Nightfall’s worker proportions, clothing, materials, lighting and lens. Sets built for the films, which should be recognised as the game's refinery: the same buildings, wagons, drums, cat and colours. The 60s cold and bleached, the 70s warm and grainy, today as in the game.

**Text.** A line stays up for at least 1.5 s and long enough to be read twice. No more than two lines at a time. Keep it inside the middle 90 % of
the picture. Card, spoken line and red book must look different from each other. The company's cards sound pleased. Spoken lines
are short and matter-of-fact. The minutes are pure officialese.

**The red book** has the same design wherever it appears: a red cloth cover, lined paper. It is the
same book that later lies on the desk at home.

## How a film is built

Copy `example/film.js` and `example/main.js` into a folder of its own ([Add a film](README.md#add-a-film)). In `film.js`,
`sequence(name, song, duration, cuts)` from `arkivet-lib/cut.js` gives the common render settings and the file, `public/films/<name>.mp4`.

- `frame(t)` must give the same picture for the same `t`, in any order: stills and partial renders jump about. No `Math.random` that isn't seeded, no
  state that builds up.
- Without the song on the computer the film must still render, with its sound effects alone.
- Add each film to `films` in `package.json` when it is finished.
- Films have no tests ([CLAUDE.md](../CLAUDE.md)); the code in the game does.

What they share is in `arkivet-lib/`: `reel.js` (camera, weather, captions and the cut clock, with opt-in shadows, light and depth of field), `lens.js`
(Nightfall's HDR lens), `model.js` (instancing), `oilkit.js`, `oilunits.js` and `oilship.js` (the level's geometry, adapted), `fabrication.js` (their buffers as
Three.js), `actors.js` and `crew.js` (people and drums), `voyage.js` (quay, tanker, sea and chart), `oldworks.js` and `site.js` (the old part), `print.js` and `sound.js`
(offline audio).

Run `python3 cinematics/arkivet-lib/pulse.py "<local recording>"` for levels and beat estimates. Check the transients before trusting a tempo,
especially on quiet introductions.

**The song.** `audio(song)` gets the file's bytes and gives back the whole soundtrack; `nightfall/sound.js` shows how to decode, cut and mix. Before cutting, measure the song: decode it with FFmpeg, find tempo, beats and
the loud and quiet parts with NumPy, choose the stretch, and write the cues into `plan.js`. Cut on the beat. Lines are read, so song
with lyrics is fine, but let the important lines fall between the sung ones. If you can't listen yourself, say so, and ask Jani to check the cut by ear.
Keep the songs, videos and soundtracks out of Git.

### What to copy from

Bensa’s present-day location shots are an exception to the isolation rule below. They use the story refinery directly,
as Nightfall does, and *Tidsresan* builds the site from the game's own plan. *Under raffinaderiet* shows the game's cult hall and simhall themselves (`location.js`). After a change to the level or Nightfall’s set, check the crossing at the gate, the upper green pipe
and the winding steps and rim of T-109.

Write the films' code from scratch, under `cinematics/`. Take ideas, shapes, numbers and whole pieces of code from the game and from
nightfall, but copy them into the films and change them freely there. Don't import from `src/`, don't run the game's world (`buildOilWorld`) inside a film, and don't change the game's code for a film's sake. So a film
needs only the sets its shots show, can look better than the game does, and isn't broken when the game changes. Say in a comment where a larger piece was copied from. The shared tools
in `cinematics/` (`render.js`, `capture.js`, `lib/`) are used as they are, and what several of the films need is written once, in the kit.

| To make | Look at |
| --- | --- |
| The refinery, by night or day | `src/world/oil/oilworld.js` `buildOilWorld`, `oilunits.js`, `oilkit.js` and `refineryplan.js`; `nightfall/main.js` for a film of it |
| Robes and workers | `src/assets/people/robe.js`, `worker.js`, `smoker.js`; `nightfall/crew.js` animates them |
| The tanker | `src/world/oil/oilship.js`, `nightfall/eagle.js` (deck, bridge). Enskeri can be the same hull, repainted, with her own name |
| Drums and pallets | `nightfall/freight.js`, `src/world/oil/oilstory.js` |
| The round hall, candles | `src/world/oil/oilcult.js`, `src/story/cultworld.js` |
| The hollow and the refinery upside down | `src/world/oil/oilabyss.js`, `src/story/abyssworld.js`. The eye opens in the final film |
| Papers, stamps | `src/story/papers.js` |
| The forest, terrain, sea | `src/assets/oil/plants.js`, `land.js`, `sky.js` |
| Flame, light, lens | `nightfall/flare.js`, `light.js` |
| The old part and its ruins | `src/world/oil/oilforest.js` |
| Bensa, a fox, frogs' pond | `src/assets/oil/cat.js`, `animals.js`; `nightfall/bensa.js` and `fox.js` for close-ups |

**Checking.** Use `bun run storyboard --film time-lapse` early and often, look at the sheets yourself, and `inspect` for a shot that is doubtful. Before a
film is called finished:

- every beat in the script can be recognised on the storyboard, and the last picture is the script's
- all text can be read in a 640 × 360 preview, and the Swedish is right
- the song hits its cues, and the end isn't cut off
- the refinery is recognised as the one the player walks past in the game
- nobody in the committee has a face, no real person is recognisable, and the company is called Näste everywhere
- nothing flashes faster than three times a second
- two renders of the same still are the same

Render the master and the game copy. Show Jani the cut for review.

## Rights

The songs are commercial recordings. Jani has to settle the rights before a build with these films is published, so say so in the pull request.
