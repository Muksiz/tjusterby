# Tjusterby Tycoon opening credits

The 745 slides past Tjusterby's sign on a winter night. The picture fades to black before the first note
of *Separate Ways (Worlds Apart)* and **Gupi Games Presenterar**. The cut runs 112½ seconds (3,376 frames) at 30 fps.

## Edit

- `opening.js` runs the turn on the saved winter map. See [the route notes](../../docs/architecture/films.md)
  before changing it. The picture and diesel start 48 frames into the turn and fade out by frame 191.
- `film/edit.js` stores each cut as a frame number at 30 fps. `film.js` supplies the shot ranges and storyboard.
  At Erik’s credit (20.9 seconds), the mix skips 16 repeated instrumental beats with a 16 ms crossfade aligned to the kick drum. The vocals and chorus stay at their original tempo.
- The montage runs in six parts: the drive in (Supra, Claude, Googol), Tjusterby by road and rail (the village,
  the snowplough, Borgå, Snigel, the convoy, Hax and Box Schakt), out to sea (up to Eagle S), the night (Nightfall, Bensa's alarm), the
  family's business (from the 103 € note through the award and the jetty on Emsalö to Kervo prison) and the escape (Ville's
  jump, the flight, GEM-1's memory of Tjusterby (Gemini), the morning at home and, out in that same morning, the title). From the village on, every cut falls on a beat of the recording, which
  drifts by a few hundredths around .455 s a beat: measure it, don't count bars.
- `film/e18.js` stages the Supra on a snowy Finnish right-hand-traffic stretch of the E18, with two lanes per
  carriageway separated by a wide snowy median, oncoming traffic further away on the left, and a roadside `E18` sign
  on the right verge facing approaching drivers. `main.js` blends six exposures over half a frame for its shots and
  adds a fading 15 Hz exposure for the highlights.
- `film/finale.js` makes the closing title a place: *Tjusterby Tycoon* in giant letters on scaffolds, on a ridge over the
  trailer's village on a summer morning, as the small town sign of the opening grown out of all proportion. The letters are
  traced from the film's fonts. The camera rises from the road over the roofs and a hay meadow while they are raised one by one,
  and the red *Tycoon* lights its bulbs on the third beat. Bensa sleeps on the *y*. `film/vehiclesound.js` takes the
  letters' times from the same file.
- `film/glide.js` is the last scene: down over the game's own map of Tjusterby, along the path in `src/world/glide.js`. It has no fade
  out, since the game goes on from its last picture with the same camera.
- `film/claude.js` puts the Claude Code mascot inside a closed saloon climbing a steepening exponential hill before
  `optics.js` dissolves the hill and car into a drawn dot rocketing up an exponential curve. The road is the graph's
  own exponential (`curveX`, `curveY`) in metres, so its centre line lies under the drawn curve. The heights under the two axles set the pitch and height of the car.
  The side-on camera and the dot share the same screen coordinates during the dissolve. Horizontal speed stays
  constant as the curve steepens until the cut to Googol.
- Cars facing +X have the driver and wheel on the left (−Z). The Googol approach has a yellow diamond priority road sign
  on the right shoulder (+Z) in `../trailer/dressing/land.js`.
- `film/optics.js` draws the studio card (*Gupi Games Presenterar*) and the credits in order of appearance.
  Each role (*Fordon*) fades in about 0.7 s before its name (*Edvin*); for Gemini, *Googol* stays
  above the name, where *GEM-1* quickly turns into *Gemini*.
  Claude and Gemini appear over live scenes. The other credits open with a diagonal neon wipe into a moving
  silhouette. Edvin appears above a frame-wide Pendolino over the Näste convoy, Jerry beside a traffic signal
  over highway traffic and GPT-6.3 beside a movie camera over the abyss. Erik appears beside a folded map
  over the Tjusterby diorama and, after Nightfall, Jani beside Lager 5 over the refinery.
  Bensa and Ville appear uncredited.
- Edvin's and Jani's credits go on with the shot before them, so only the wipe moves: `depot` and `edvin` are one shot of
  the convoy (`film/projects.js`), `plant` and `jani` one flight over Nightfall's refinery (`nightfall` in `main.js`).
  Erik's map wipes over the moving homestead. The two sets share a renderer during the wipe.
  Render each pair in one go when splicing.
- `film/reel.js` switches sets on each cut and passes `{ renderer, camera, onDrop }` to custom sets so they can use
  shadows, tone mapping and environment reflections (`film/setkit.js`) and dispose of them on release. The summer trailer
  supplies the Googol exterior, homestead, diorama, station, boardroom, feast and traffic.
  `film/platform.js` adds the platform lighting, ceiling ribs, column signs and clock details. The village uses a different
  seed for each room to vary its mullions, curtains and blinds. Trailer 2
  supplies the ring of helmets and the auditorium camera. Its sets can play a selected time range. The reel renders at
  1.25 times the output dimensions to smooth fine moving edges before the compositor draws the credits.
- `film/cast.js` brings back Bensa from *Bensas dag* (with backlit gauges and a night refinery vista) and the abyss and
  award trophy from *Under raffinaderiet*. Both auditorium shots share a stage, lectern, curtains and projection screen.
  In `film/council.js` and `film/family.js` the three figures keep their hands inside joined sleeves.
  The leader brings the 103 € note toward the lens on a brass-edged tray. `film/supper.js` sets out the lobster and silverware for a diner on the far side of the table.
  After dinner, anonymous cult members turn in the auditorium as
  the camera comes down the aisle. It cuts to *Årets företagare* before the camera would swing round to face them.
  `film/cast.js` supplies the robed audience to `aulan`. Trailer 2 keeps its original workers.
- In `film/projects.js` Ville passes the tankers and jumps the tractor blockade
  on the divided motorway. The jump, the traffic across the median and the engine follow `jumpClock` in `film/edit.js`,
  which slows to about a third in the air. The Radio Gupi mast rises over flooded Hammars. `film/scenes_road.js` adds the winter snowplough, the wheel coming off at
  Hax (the Golf on `src/world/gravel.js`) and the autumn morning drive past Snigel. `film/quarry.js` follows the game's
  excavator through six beats at Box Schakt. The bucket swings over the camera and empties into a Skaanja.
  `film/scenes_gta.js` stages the harbour flyby with
  Valkom's cranes (`src/assets/vehicles/hamnkran-*.js`) and coaster (`src/assets/lovisa/ship.js`). `film/scenes_gta2.js`
  stages the Kervo prison yard. `film/spectacle.js` adds the takeoff at Hindhår International.
- `film/memory.js` films *Tjusterby, ur minnet* in the game's data center (`src/world/datacenter/`) for Gemini's credit: from its
  misspelled village sign up over the roofs, until the sky turns out to be a ceiling. The lamps fail as GEM-1 becomes Gemini.
- `film/emsalo.js` films the game's own cabin place on Emsalö (`src/world/cabin/`): the jetty, the moored boat and
  Sköldvik across the strait at sunset, with a yacht crossing between the wooded skerries.
  The film layers wind-streaked clouds over the cabin sky. `film/home.js` films the player's own home (`src/world/home/homeworld.js`, with
  `dogSleep: true`) at sunrise for `homeDawn`. `main.js` builds each guest world for its shot only and disposes of it
  afterwards.
- For Eagle S, `eagleSkoldvik` in `../trailer/reels/roads.js` uses the trailer's low side view of the passing ship
  with the game's tank farm and stacks on the far shore (`../trailer/art/skoldvik.js`). On the cut to the aerial,
  `main.js` loads Nightfall and renders its `plant` camera range from `../nightfall/plan.js`. It releases the refinery after Jani's credit. The intro uses its own sound mix.
- `film/mix.js` and `film/vehiclesound.js` mix the winter diesel, the local Journey recording (or `film/negative.mp3`),
  and subtle background engine audio reused from `public/audio/` (Supra exterior bank with shift pops, Volvo D24 van/truck
  diesel, BMW M5 V8) plus synthesised hatch, train, twin-prop and jet takeoff cues.

## Review and render

Check the whole edit or a single shot first.

```sh
bun run storyboard --film game-intro
bun run preview-film edvin --film game-intro
bun cinematics/render.js --film game-intro --still 2.4,7,10,14,22,32,41,51,65,72,89,92.6,98,102 --w 640 --h 360
```

For a 720p working copy that the game plays at startup, run:

```sh
bun run preview-film --film game-intro --out public/films/game-intro.mp4
```

For production, `bun cinematics/render.js --film game-intro` renders the 1080p master into `out/` and makes the
delivery copy in `public/films/`. Both stay out of git. [The production build](../README.md#films-and-production)
includes this step in `bun run films`. Rendering the winter world is slow without a GPU. The game plays the finished
video while loading the house. Esc skips the film, and a missing video goes straight to the house.
