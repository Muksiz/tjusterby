# Making the films of Arkivet 1975

For whoever (a person or an AI agent) makes the eight films and puts them in the game. What happens in each film is in its `SCRIPT.md`;
the plot, the places and the rules they share are in [README.md](README.md#arkivet-1975). This page says how to make them. Read also
CLAUDE.md, the rest of README.md and [nightfall's README](nightfall/README.md), the nearest thing to these films that exists.

**Changed since:** films 4 and 6 are gone. What they told is in [Enskeri](enskeri/SCRIPT.md), a newsreel in the main story. The other films keep
their numbers. No film is longer than a minute (Jani, 27 December 2026).

> Films 1 and 2 (*Farleden*, *Nya delen*) are gone: [the safety film](sakerhet/SCRIPT.md) took their place in the game, with their drawn look. The
> others keep their numbers and files. What this page says of the first two is history; the code is in git.

## What is decided

Jani has decided these. Don't change them without asking:

- The films are about the refinery being built, and its first part being overgrown and forgotten. The cult has one film, the eighth, and is left out of the others.
- Eight films, seen in order, 1 to 8. Some 8 or 9 min in all, but no length is fixed: let the song and the joke decide.
- The songs, one per film, as each script says.
- No names, faces or main characters among the cultists. What lives under the refinery is never seen, only the place.
- Text on the screen, in Swedish, and no voices. Voices may come later: keep every line in one list in the film's `plan.js`, with its times.
- The style of a company information film from the 1970s, at least at first.
- A film starts a second or two after the player has come to its place. After it they get down by themselves.
- Film 7 is Bensa's good day. It is no longer in the archive's order: it plays in the main mission, when the player has taken her home to the main gate.
- The end of film 8 is the same for everybody.
- The films' code is written from scratch. The game's code is there to learn from and copy from (see [below](#what-to-copy-from)).
- Thriller and jokes, not horror.

Free to choose: cuts, camera, timing, gags in the background, and how a beat is solved, as long as the story point and the last picture stay.
If something in a script turns out not to work, change the script in the same commit as the film.

## From the harbour to the refinery

Näste receives crude by sea. The only depth survey is for the tanker channel. There is no oil field at Sköldvik.
In film 1 the surveyors approve the fairway. In film 2 the tanker unloads at the quay and the refinery makes petrol and diesel.
Film 3 adds crude distillation capacity. The drums are a separate waste stream. Only the finale explains the tugs at buoy eight.

## The look

Only *Farleden* and *Nya delen* are drawn. Their matching views show the transformation from forest to refinery.
From *Nattvakten* through film 8, shoot every sequence in Three.js in the style of Nightfall. Keep the company's dry humour,
Swedish titles and captions. Film the ledger, diagrams and charts as props on the set.

**Drawn.** Think of an industrial training film, and of the dry humour in Aperture Science's short films: a cheerful, reasonable
tone about something that isn't reasonable at all. Take the tone, not the things: no logos, characters, names, music or pictures from Portal.

- Flat shapes, no outlines, no gradients. Few things in the picture and much empty space. Diagrams, arrows, cross-sections, charts.
- Colours: Näste's blue `#1f4f9c`, cream `#f1e6c8` (the background), orange `#e0762c`, mustard `#d9a62e`, brown `#4a2f20`, and the oil's black
  `#17130f`. The black is kept for the oil and what is left of it, so that the eye learns what it means.
- People are pictograms: a round head without a face, a body in one piece, a helmet or a hat for the job.
- Movement in few steps, 12 drawings a second, in a film of 30. Things slide in, stop dead and wait. The pause is the joke.
- Building is the best thing the drawn style can do: things are put together piece by piece on the beat, as in an instruction sheet.
- Type: the game's own Alfa Slab One for titles and Rubik for captions. Stamps and typewritten papers as in `src/story/papers.js` (the old archive's own are in git history: `git show e7f0c05:src/story/papers.js`).
- Wear: grain, dust, a little weave in the gate, faded colours, a cue mark in the corner before a cut. Mild enough that all text is easy to read.
  It should be seeded, so that a frame looks the same every time it is rendered.

**3D.** Keep the game cinematics’ existing art direction in every scene. Match Nightfall’s worker proportions, clothing, materials, lighting and lens. Sets built for the films, which should be recognised as the game's refinery: the same buildings, wagons, drums, cat and colours. The 60s cold and bleached, the 70s warm and grainy, today as in the game.

**Text.** A line stays up for at least 1.5 s and long enough to be read twice. No more than two lines at a time. Keep it inside the middle 90 % of
the picture. Card, spoken line and red book must look different from each other. The company's cards sound pleased. Spoken lines
are short and matter-of-fact. The minutes are pure officialese.

**The refinery through the years** is the most important set, and what the films stand or fall by. Use the drawn set for 1963–66 and extend the 3D set from 1968 onwards:

| Year | New | The old part |
| --- | --- | --- |
| 1963 | Forest, a survey launch, eight channel buoys, then mud | The little spruce, a foundation |
| 1964–66 | Pumphus 3, small tanks, wagons, settling basin, pipe portals, the column, the hydrogen unit, the flare | Brand new, all lamps lit |
| 1968 | The crude distillation in the north, stacks, big tanks | Neat, in the shadow, half its lamps out |
| 1970 | More of the same | Drums behind the pump house, the first weeds |
| 1972 | The cracker | Shut. Grass, moss, rust |
| 1975 | A second refinery half built, cranes | Young birches, broken glass, hidden drums |
| 1985–2009 | Taller stacks, new cars, a new logo | The roof falls in, the portals lean, the column comes down |
| Today | As in the game | As in the game: deep forest |

What stands where, and what the ruins look like, is in `src/world/refineryplan.js` (`OLD`, and `old: true`) and `src/world/oil/oilforest.js` (`ruins`). In the last
year the set must agree with the game, since the player has just walked through it. Which parts are from which year is our own invention, but for the years the scripts call true.

**The red book** has the same design wherever it appears: a red cloth cover, lined paper, a new handwriting in each film. It is the
same book that later lies on the desk at home.

## Production

1. **Drawn films.** The rostrum, lettering and wear live in `arkivet-lib/print.js`, and `sakerhet/cast.js` has the people.
2. **Film 3.** Start the 3D sequence here. `arkivet-3-nattvakten/set.js` builds the north works and tower.
   Its `props.js` builds the party and the papers. Shared files in `arkivet-lib/` include `crew.js` for the worker heads, `model.js` for instancing and `lens.js` for Nightfall’s HDR lens. The camera, lighting and rain are in `main.js`.
3. **Films 4–6.** Use `reel.js` for the camera, weather, captions and cut clock. In `arkivet-lib/`, `oilkit.js`, `oilunits.js` and
   `oilship.js` are local adaptations of the level geometry. `fabrication.js` reads their buffers into Three.js. Use `actors.js` for the
   crew, cargo, lorries and ledger. Enskeri uses the quay, tanker and chart in `voyage.js`. Film 7 has Pumphus 3 from `oldworks.js`.
   Film 5 is one uninterrupted time-lapse with no captions or ledger. Its `decay.js` places the yard relative to Pumphus 3.
   `pumphus.js` models the roof and walls giving way, `forest.js` grows the woods and thaws the snow, `patina.js` ages
   the steel in its own coordinates, and `pipebridge.js` keeps the pipe spans attached to the leaning trestles.
4. **Films 7 and 8.** Continue in Three.js via `reel.js` with opt-in shadows, PMREM lighting, Nightfall mipmap DOF and speech subtitles.
   Film 7 (`arkivet-7-bensas-dag/`) uses `bensa.js` for the furry spline-skinned cat, `animals.js` for the fox, pike and frogs, `sets.js` for the canteen, valve, console, forest ruins, Pumphus 3 and candlelit ledger, `refinery.js` for the gate, pipe rack and T-109, and `sound.js` for *Lovely Day* and Foley.
   Film 8 (`arkivet-8-under-raffinaderiet/`) uses `cult.js` for the faceless robes, committee silhouettes, POV hand and ginger tail, `hall.js` for the round stone hall, leaning candle flames and animated red book, `abyss.js` for the iridescent hollow, upward-falling oil and inverted intact `NYA DELEN` refinery, `sets.js` for the corridor, lift, service gallery, 1963 `FARLED` launch, debt board and `Eagle S`, and `sound.js` for *Modern Crusaders* and Foley. The committee stays off screen until film 8.
5. **Game integration.** Built, see [The game](#the-game) below. A finished film needs only its video.

## How a film is built

Each film has its folder already, `arkivet-N-…`, with its script. Copy `example/film.js` and `example/main.js` into it ([Add a film](README.md#add-a-film)).

```js
// film.js
export default {
  duration, fps: 30, size: [1920, 1080], shots, beats, fade,
  ship: 'public/films/arkivet-1.mp4',
  localSong: 'Music/…',            // the script's path, from the home folder
}
```

- `frame(t)` must give the same picture for the same `t`, in any order: stills and partial renders jump about. No `Math.random` that isn't seeded, no
  state that builds up.
- Without the song on the computer the film must still render, with its sound effects alone.
- Add each film to `films` in `package.json` when it is finished.
- Films have no tests ([CLAUDE.md](../CLAUDE.md)); the code in the game does.

Use `arkivet-lib/cut.js` for the common render settings and `sound.js` for offline audio. Run
`python3 cinematics/arkivet-lib/pulse.py "<local recording>"` for levels and beat estimates. Check the transients before trusting a tempo,
especially on quiet introductions. The handwritten pages use the local Handfont face with a cursive fallback.

**The song.** `audio(song)` gets the file's bytes and gives back the whole soundtrack; `nightfall/sound.js` shows how to decode, cut and mix. The
times in the scripts are guesses made without hearing the songs. Before cutting, measure the song: decode it with FFmpeg, find tempo, beats and
the loud and quiet parts with NumPy, choose the stretch, and write the cues into `plan.js`. Cut on the beat. Lines are read, so song
with lyrics is fine, but let the important lines fall between the sung ones. If you can't listen yourself, say so, and ask Jani to check the cut by ear.
Keep the songs, videos and soundtracks out of Git.

### What to copy from

Bensa’s present-day location shots are an exception to the isolation rule below. They use the story refinery directly,
as Nightfall does. After a change to the level or Nightfall’s set, check the crossing at the gate, the upper green pipe
and the winding steps and rim of T-109. The historical films keep their own sets.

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
| The hollow and the refinery upside down | `src/world/oil/oilabyss.js`, `src/story/abyssworld.js`. A drop with an eye hangs far off in it: keep it out of the picture |
| Papers, stamps | `src/story/papers.js`; the old archive's drawings of drums and ships: `git show e7f0c05:src/story/papers.js` |
| The forest, terrain, sea | `src/assets/oil/plants.js`, `land.js`, `sky.js` |
| Flame, light, lens | `nightfall/flare.js`, `light.js` |
| The old part and its ruins | `src/world/oil/oilforest.js` |
| Bensa, a fox, frogs' pond | `src/assets/oil/cat.js`, `animals.js`; `nightfall/bensa.js` and `fox.js` for close-ups |

What has nothing to copy from: the drawn style, the building sites and cranes (1, 2, 3, 5), the sea and coast off Africa with dolphins and the seabed (4), Enskeri's look of the
1970s (4, 6), a printing press and a harbour office (6), and how Bensa walks, jumps and stretches in close-up (7): a cat that moves wrongly is noticed at once, so
study the real thing. Use pictograms for the crowd in film 2. Use 3D extras from film 3 onwards.

**Checking.** Use `bun run storyboard --film arkivet-3-nattvakten` early and often, look at the sheets yourself, and `inspect` for a shot that is doubtful. Before a
film is called finished:

- every beat in the script can be recognised on the storyboard, and the last picture is the script's
- all text can be read in a 640 × 360 preview, and the Swedish is right
- the song hits its cues, and the end isn't cut off
- what is built in film 2 is recognised as what the player walks past in the game
- nobody in the committee has a face, no real person is recognisable, and the company is called Näste everywhere
- nothing flashes faster than three times a second
- two renders of the same still are the same

Render the master and the game copy. Show Jani the cut for review.

## The game

**Built** ([how](../docs/architecture/films.md#the-refinerys-films-srcstoryfilmsjs-reeljs-redbookjs)); this is what it was built from. A finished film needs only its video, `public/films/arkivet-N.mp4`. The rules are in `src/story/side.js`, without DOM or three.js, and what is seen in `sideworld.js`.

**Where they play**, in the refinery's metres. `y` is the floor stood on, and it must be compared too, or the film starts from the ground below.
The footsteps find a way to each of these from the one before, checked with `src/world/footway.js`:

| Film | x | z | y | r |
| --- | --- | --- | --- | --- |
| 1 | −192 | 413 | 63.0 | 4 |
| 2 | −172 | −95 | 31.8 | 4 |
| 3 | −171 | −338 | 64.6 | 5 |
| 5 | 23 | 325 | 50.8 | 5 |
| 7 | 224 | −359 | 20.3 | 20 |
| 8 | −204.9 | 87.5 | −11.4 | 1.5 |

(Film 1's gallery is 57 m over its own ground, which lies at 6 m. The hall can only be reached once the floor over the staircase is open.)

1. **Start.** The next film in order, and only that one, starts when the player has been at its place for two seconds. Not at the wheel, not while something else has the player's hands
   (the mission's `busy`), and not during a dialogue. The world stands still behind it.
2. **Play** with `showFilm` in `src/story/intro.js`, as `nightfall.js` does: Esc, sound, a lost window and a missing file are taken care of there. A film that is
   missing, fails or is skipped counts as seen.
3. **After it** the player stands where they stood, looking the way they looked, with the line *Arkivet 1975 — N av 8* over the view.
4. **Film 8** waits for the first seven and for the player to have knelt to the leader (`cult.js`). It must not start on the kneeling itself: only when the player comes into
   the hall anew, or has stood up and walked away from the leader. With seven seen and no kneeling, *Dagbok* says: *Den sista filmen väntar under kontrollhuset. Gör klart huvuduppdraget och kom tillbaka*
5. **Dagbok and the footsteps.** Update `activities.js` (the next place, `N av 8`) and `wayfind.js` (`arkivet`: a goal with `y`). *Dagbok* says where, not what: *Klättra upp i facklans torn i sydväst*.
6. **Take away** the eight boxes and their papers: `DOCS_AT` in `src/world/oil/oilside.js`, `DOCS` and `ARCHIVE_DONE` in `side.js`, `readDoc` in `sideworld.js`, `BOX_IN` in `activities.js`, and
   the drawings in `papers.js` that nothing else uses.
7. **Saves.** A new list of films seen beside the others in `freshSide` and `restoreSide`. An old save's `docs` are dropped: everybody sees the films from the start.
8. **The reward.** After film 8 the red book lies on the desk at home. E opens it: a page for each film with its paragraph, and a click plays the film again.
9. **Loading.** At 12 Mbit/s the films may come to some 700 MB together. Never fetch more than the next one, and not before the player is on the way up to it. Nothing of this at startup.
10. **Tests** (`tests/side.test.js`, `activities.test.js`, `wayfind.test.js`, `footway.test.js`): the order, the two seconds, the height, film 8's conditions, a missing film, old saves, and that there is
    a way on foot from each place to the next, up and down.
11. **Docs.** Update `docs/story-mode.md` (side missions), `docs/architecture/films.md`, and the section in README.md, which then no longer says *planned*.

## Rights

The songs are commercial recordings. Jani has to settle the rights before a build with these films is published, so say so in the pull request.
