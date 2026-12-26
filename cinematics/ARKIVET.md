# Making the films of Arkivet 1975

For whoever (a person or an AI agent) makes the eight films and puts them in the game. What happens in each film is in its `SCRIPT.md`;
the plot, the places and the rules they share are in [README.md](README.md#arkivet-1975). This page says how to make them. Read also
CLAUDE.md, the rest of README.md and [nightfall's README](nightfall/README.md), the nearest thing to these films that exists.

## What is decided

Jani has decided these. Don't change them without asking:

- Eight films, seen in order, 1 to 8. Some 8 min in all, but no length is fixed: let the song and the joke decide.
- The songs, one per film, as each script says. *Africa* over the dumping is played straight, with no wink.
- No names, faces or main characters among the cultists. What is under the refinery is never seen.
- Text on the screen, in Swedish, and no voices. Voices may come later: keep every line in one list in the film's `plan.js`, with its times.
- The style of a company information film from the 1970s, at least at first.
- A film starts a second or two after the player has come to its place. After it they get down by themselves.
- The end of film 8 is the same for everybody.
- The films' code is written from scratch. The game's code is there to learn from and copy from (see [below](#what-to-copy-from)).
- Thriller and jokes, not horror.

Free to choose: cuts, camera, timing, gags in the background, and how a beat is solved, as long as the story point and the last picture stay.
If something in a script turns out not to work, change the script in the same commit as the film.

## The look

**Two kinds of picture, and the difference is the point.** Drawn is what the company tells. 3D is what happened. The scripts say which is
which. A cut from one to the other is always a story point, so never do it only for variety.

**Drawn.** Think of an industrial training film, and of the dry humour in Aperture Science's short films: a cheerful, reasonable
tone about something that isn't reasonable at all. Take the tone, not the things: no logos, characters, names, music or pictures from Portal.

- Flat shapes, no outlines, no gradients. Few things in the picture and much empty space. Diagrams, arrows, cross-sections, charts.
- Colours: Näste's blue `#1f4f9c`, cream `#f1e6c8` (the background), orange `#e0762c`, mustard `#d9a62e`, brown `#4a2f20`, and the oil's black
  `#17130f`. The black is kept for the oil and the robes, so that the eye learns what it means.
- People are pictograms: a round head without a face, a body in one piece, a helmet or a hat for the job. The cultists are the same
  figure in black with a hood.
- Movement in few steps, 12 drawings a second, in a film of 60. Things slide in, stop dead and wait. The pause is the joke.
- The going down under the refinery is a cross-section: the camera travels down through a drawing that never ends.
- Type: the game's own Alfa Slab One for titles and Rubik for captions. Stamps and typewritten papers as in `src/story/papers.js`.
- Wear: grain, dust, a little weave in the gate, faded colours, a cue mark in the corner before a cut. Mild enough that all text is easy to read.
  It should be seeded, so that a frame looks the same every time it is rendered.

**3D.** Sets built for the films, which should be recognised as the game's refinery: the same buildings, robes, drums and colours. The 60s cold and bleached, the 70s warm and grainy, today as in the game.

**Text.** A line stays up for at least 1.5 s and long enough to be read twice. No more than two lines at a time. Keep it inside the middle 90 % of
the picture. Card, spoken line and minute book must look different from each other. The company's cards sound pleased. Spoken lines
are short and matter-of-fact. The minutes are pure officialese.

**The red book** is one asset for all eight films (put it in `lib/`): a red cloth cover, lined paper, a new handwriting in each film. It is the
same book that later lies on the desk at home.

## Order of work

1. **The kit.** What all films share: the drawn style (figures, cards, captions, cross-section, wear), the red book, and beat times from a song. In
   `lib/`, or `arkivet-lib/` if it gets big. Try it on ten seconds of film 1 and show it to Jani before going on.
2. **Film 1, *Borrhålet*.** All drawn and rather short: it proves the kit.
3. **Film 5, *Fyrahundra*.** The one Jani asked for most, and the hardest: sea, ship, drums, both kinds of picture.
4. **Films 2, 3, 4, 6, 7, 8.** Film 8 uses pictures from nearly all the others, so it comes last.
5. **The game.** The wiring below can be done at any time, since a missing film is skipped. It is worth doing early.

One film at a time, finished before the next is begun.

## How a film is built

Each film has its folder already, `arkivet-N-…`, with its script. Copy `example/film.js` and `example/main.js` into it ([Add a film](README.md#add-a-film)).

```js
// film.js
export default {
  duration, fps: 60, size: [2560, 1440], shots, beats, fade,
  ship: 'public/story/arkivet-1.mp4',
  localSong: 'Music/…',            // the script's path, from the home folder
}
```

- `frame(t)` must give the same picture for the same `t`, in any order: stills and partial renders jump about. No `Math.random` that isn't seeded, no
  state that builds up.
- Without the song on the computer the film must still render, with its sound effects alone.
- Add each film to `films` in `package.json` when it is finished.
- Films have no tests ([CLAUDE.md](../CLAUDE.md)); the code in the game does.

**The song.** `audio(song)` gets the file's bytes and gives back the whole soundtrack; `nightfall/sound.js` shows how to decode, cut and mix. The
times in the scripts are guesses made without hearing the songs. Before cutting, measure the song: decode it with FFmpeg, find tempo, beats and
the loud and quiet parts with NumPy, choose the stretch, and write the cues into `plan.js`. Cut on the beat. Lines are read, so song
with lyrics is fine, but let the important lines fall between the sung ones. If you can't listen yourself, say so, and ask Jani to check the cut by ear.
Keep the songs, videos and soundtracks out of Git.

### What to copy from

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
| Papers, stamps, drawings of drums and ships | `src/story/papers.js` |
| The forest, terrain, sea | `src/assets/oil/plants.js`, `land.js`, `sky.js` |
| Flame, light, lens | `nightfall/flare.js`, `light.js` |

What has nothing to copy from: the drawn style, the sea and coast off Africa with dolphins and the seabed (5), Enskeri's look of the 1970s (5, 7, 8), a newspaper
office, a printing press and a harbour office (7). Films 2, 6 and 7 can draw most of their crowds as pictograms.

**Checking.** Use `bun run storyboard --film arkivet-1-borrhalet` early and often, look at the sheets yourself, and `inspect` for a shot that is doubtful. Before a
film is called finished:

- every beat in the script can be recognised on the storyboard, and the last picture is the script's
- all text can be read in a 640 × 360 preview, and the Swedish is right
- the song hits its cues, and the end isn't cut off
- no cultist has a face, no real person is recognisable, and the company is called Näste everywhere
- nothing flashes faster than three times a second
- two renders of the same still are the same

Then render the master, show it to Jani, and wait for a yes before the next one.

## The game

Replaces the boxes and papers of today. The rules go in `src/story/side.js`, without DOM or three.js, and what is seen in `sideworld.js`.

**Where they play**, in the refinery's metres. `y` is the floor stood on, and it must be compared too, or the film starts from the ground below.
The footsteps find a way to each of these from the one before, checked with `src/world/footway.js`:

| Film | x | z | y | r |
| --- | --- | --- | --- | --- |
| 1 | −192 | 413 | 63.0 | 4 |
| 2 | −172 | −95 | 31.8 | 4 |
| 3 | 224 | −359 | 20.3 | 20 |
| 4 | −171 | −338 | 64.6 | 5 |
| 5 | 219 | −95.2 | 19.1 | 2.7 |
| 6 | 23 | 325 | 50.8 | 5 |
| 7 | 214 | −55 | ground | 5 |
| 8 | −204.9 | 87.5 | −11.4 | 1.5 |

(Film 1's gallery is 57 m over its own ground, which lies at 6 m. Film 3's roof floats: its middle lies a metre lower than its rim. The hall can only be reached once the floor over the staircase is open.)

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
8. **The reward.** After film 8 the red minute book lies on the desk at home. E opens it: a page for each film with its paragraph, and a click plays the film again.
9. **Loading.** At 12 Mbit/s the films may come to some 700 MB together. Never fetch more than the next one, and not before the player is on the way up to it. Nothing of this at startup.
10. **Tests** (`tests/side.test.js`, `activities.test.js`, `wayfind.test.js`, `footway.test.js`): the order, the two seconds, the height, film 8's conditions, a missing film, old saves, and that there is
    a way on foot from each place to the next, up and down.
11. **Docs.** Update `docs/story-mode.md` (side missions), `docs/architecture/films.md`, and the section in README.md, which then no longer says *planned*.

## Rights

The songs are commercial recordings. Jani has to settle the rights before a build with these films is published, so say so in the pull request.
