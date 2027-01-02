# Films

The intro film and the film tools. Part of [architecture.md](../architecture.md).

## Intro film (`src/story/intro.js`, `cinematics/game-intro/film/`)

The film the game starts with, every time. `index.html` has it as its first element (`#intro`), and `src/story/intro.js`, run by `start.js` before it fetches `main.js` and three.js, plays `public/films/game-intro.mp4` (1080p at 30 frames a second; the fades and the two title cards are in the video) while `src/story/main.js` loads the house behind it. Until it is over (`intro.on`) the house is not drawn past its first frames, its timers, sounds and mouse capture wait, and every key belongs to the film: Esc ends it, any other key or a click turns the sound on where the browser would only start it silent (`#introsound` says so while it is, unless the volume is at nothing). While the player is in another window or tab (`src/story/focus.js`) it is paused, and it is started again when they are back or if the browser has paused it by itself.

The video is rendered for production and not kept in git ([Films and production](../../cinematics/README.md#films-and-production)): without it the map glides into place by itself. It also gives way if the video fails or stands still for `STUCK` ms. `skipOnce` leaves it out of the next load (the settings' *Ladda om*), and `?dev&place=…` never has it (`scripts/look.js`). `map.html` by itself (no query, not in a frame) leads to the game.

The video is rendered from the game's own modules by `cinematics/game-intro/`; **render it again after changing the film** (its README has the commands). The [film README](../../cinematics/game-intro/README.md) describes the edit and the render commands. The 3,376-frame edit in `film/edit.js` supplies the shot ranges and storyboard beats in `film.js`, the compositor in `main.js` and the sound cues in `film/mix.js`. The drive fades to black by frame 191. The last scene (`film/glide.js`) draws the game's own map, built by `createWorld` with `capture`, along the path in `src/world/glide.js`. The film's page and the game's both take the camera from that file, and the game takes over `MEET` seconds before the film's end, so the two are the same picture when one fades into the other: change the path there only, and render the film again. Coming back from Näste uses the same file (`riseAt`). *Gupi Games Presenterar* comes up with the music. The local Journey recording in `film.localSong` skips 16 instrumental beats before Erik’s credit at 20.9 seconds and then runs through the closing title. Renders without it use the bundled instrumental.

The Supra runs along a snowy Finnish right-hand-traffic E18 in `film/e18.js` (two lanes per carriageway across a wide snowy median, passing a roadside `E18` sign on the right). It flashes its high beams twice behind the red Volvo before overtaking it. The compositor blends six shutter samples and a slower exposure for lights. `film/claude.js` places the Claude Code mascot inside a closed saloon climbing an exponential hill. The road has the same exponential as the graph, so the car dissolves into the dot on the curve. The credits in `film/optics.js` alternate between names over action (*Claude · Ett spel av*, *Gemini* over GEM-1's *Tjusterby, ur minnet*, `film/memory.js`, with *Googol* above *GEM-1* turning into *Gemini*) and moving scenes inside silhouettes with diagonal neon live-to-silhouette wipes, subtle scrolling diamond patterns and neon-bloomed labels (*Edvin · Fordon* in a frame-wide TR Sm3 Pendolino train on sleeper track over the Näste convoy, with the lettering above its roof, *GPT-6.3 · Film* in a 35 mm movie camera over the abyss, *Jerry · Trafik* in a traffic signal over highway flow, *Jani · Berättelse* in Lager 5 over Nightfall's refinery, and *Erik · Karta* in a folded map over the 3D diorama).

`film/reel.js` reuses the summer trailer's sets, including the village and station, selects ranges of Trailer 2 scenes, and shares cinema sky, environment reflections and PBR materials across its custom sets via `film/setkit.js`. The Golf at Hax leads into a six-beat excavator swing at Box Schakt (`film/quarry.js`). The camera rises continuously from the flooded village to the Radio Gupi beacon. After Bensa and the film credit, the leader presents the 103 € note on a tray, with all three figures’ hands hidden inside their sleeves (`film/council.js`, `film/family.js`). Dinner (`film/supper.js`) leads into the auditorium, where the robed audience from `film/cast.js` turns in `aulan` before the award ceremony on the same stage. The cut tells a story in six parts, listed in the film README, with its cuts on the song's beats. The game's own jetty on Emsalö (`film/emsalo.js`, from `src/world/cabin/`) at sunset, with the smaller skerries omitted from the film’s vista, leads into Kervo prison, and the player's own home (`film/home.js`, from `src/world/home/homeworld.js` with `dogSleep: true`) opens the morning after the flight. `film/projects.js` supplies the Näste convoy, Ville overtaking and jumping the tractor blockade in slow motion. Eagle S glides past the camera with the map's Sköldvik refinery behind it (`trailer/reels/roads.js`). For the next shot, `main.js` loads Nightfall’s refinery, renders its `plant` shot through Jani’s credit and disposes of the set and renderer. The [intro's edit notes](../../cinematics/game-intro/README.md#edit) list the remaining sets. `film/vehiclesound.js` layers subtle background engine audio from `public/audio/` (Supra, M5, Volvo D24) and synthesised vehicle cues under the music in `film/mix.js`. The closing *Tjusterby Tycoon* title stands in giant letters on a ridge over the trailer's village on a summer morning (`film/finale.js`, a set of its own): they are raised one by one as the camera rises over the roofs.

The opening has a small world of its own (`cinematics/game-intro/film/world.js createFilmWorld`). It uses the strip of the main map from Hindhår to Storkärr (`cinematics/game-intro/film/rect.js`, about 8 % of it), baked by `bun scripts/intromap.js` into `cinematics/game-intro/map/` in the other boards' format plus `extras.json` (the houses as the game keeps them, garages, signs, fields, boulders and where no tree stands).

The film keeps the map it was rendered from. The farm drive at Storkärr is now a small gravel road on the main map. Keep the saved slice until the last leg of the route has another way in, then bake it again. The opening is drawn with the game's own modules (roads, terrain, forest, houses, yards, sky, winter), except the northern lights, which are the film's own (`cinematics/game-intro/film/aurora.js`: folded curtains standing over the land as bands of triangles, too heavy for the game; the game's are painted on the sky, `world/nightfx.js`), only what the film's cameras see: no traffic, none of the game's places, a fixed winter night where only the cars' lamps light up.

The opening picture comes from `cinematics/game-intro/film/scene.js` (`filmScene`: the car, the camera, the smoke, at any film time), the sound from `cinematics/game-intro/film/soundtrack.js`; for the video the world is built with `capture` (WebGL, one pixel a pixel, no loop of its own, `captureFrame(dt, draw)`) and the sound rendered in an `OfflineAudioContext`. In the full route the raggare's Volvo 745 (`raggare.js raggCar`, on snow-free materials of its own, a faded maroon) drives from Hindhår along Kungsvägen, right onto Tjusterbyvägen, right onto Storkärrsvägen and into the farm's drive (`world/homestead.js`), worked out as five shots (`route.js filmShots`).

**The opening uses the turn at Tjusterby's sign (`introShots`).** The picture and sound fade up together over a second, the 745 takes the corner faster than its tyres hold and slides it (`slipAt`, `slideAt`: started by a clutch kick (`scene.js KICK`): the revs up fast with the clutch down, and as it is dropped they fall, the engine labours for a moment and the tail lets go; the tail out through the turn, the front wheels on opposite lock, held a little way down the straight, the wheels spinning the engine up against its rev limiter (`limiterAt`, `diesel.js limiter`: its level and revs cut and given back 11 times a second by looped waves, with a pop in the exhaust each time it lights again), a flick back as it catches).

Snow is thrown up at the rear wheels, which hiss, and the diesel rolls coal out of its tailpipe by the throttle (`scene.js throttle`: a plume of soot when it is stabbed open, a haze while it is held), and the engine recedes under the credit. The tail of the drive (`BLACK`) is kept for the sound mix.

At the turn onto Tjusterbyvägen the camera stands on the verge across from Tjusterby's small sign (`data.js MAP_SIGNS`, on one pole in the grass between the two roads), holds while the car goes past and takes the corner, a sharp one back the way it came, cut through the middle of the junction as a driver would rather than round the roads' middle lines (`LEGS`' `turn`, `route.js cutTurn`: through `via` points; the turn onto Storkärrsvägen likewise, tight round its inside kerb), and stays on the sign a couple of seconds after it has gone (`route.js signShot`).

The car drives like one: its front axle follows the line and the rear one trails a wheelbase behind, cutting inside the corners (`wheelTracks`), the front wheels steering by the angle between them and all four rolling (`cinematics/game-intro/film/car745.js`: the Volvo's wheels taken out of its merged body and put back on pivots; the front pair with a little negative camber, and drawn in as they steer so their edges keep inside the wings, `tuck`).

It rides the roads as drawn: under each wheel the height of the roads' own triangles (`world/surface.js surfaceSteps`, the roads group's upward-facing triangles near the route, in a grid, built a slice at a time), their bumps and dips at half their size (`halfBumps`), the body pitched and rolled to its four wheels (`film/scene.js rideOf`). Where a bumper's underside then dips into the gravel (`rideOf`'s scrapes) a clunk and a scrape of stones play as the car gets there (`cinematics/game-intro/film/scrape.js`, synthesised).

The northern lights of the game's rare nights stand over the sign (`world.js AURORA`), turned from the north to where the film looks (`sky.js apply`'s `auroraFace`), with little of their green on the land (`auroraLight`). A little snow falls (`FLAKES`), and the snow on the ground dulls the sound (`soundtrack.js SNOW`: treble and level lost, more the further off the car is) for the first second and once the car is out of the picture.

On this world every polygon offset keeps only its fixed part (no slope part), so far-off road surfaces seen edge-on don't show through what stands in front of them, and the camera's near plane is at least 2 units out.  `cinematics/game-intro/film/route.js` (no DOM, no three.js; `tests/film.test.js`) works out the drive on the map's road network (`streetPath`, `filmRoute`: the legs joined, a sharp corner cut, resampled and their corners rounded), its speeds (`drive`: slower through the turns and on the gravel, from rest to rest), its gears (`gearbox`: the shifts and the revs, the road speed through each gear's ratio) and the shots (`filmShots`: fixed cameras at the road's edge, or one going with the car: behind it, or, through the turn onto Storkärrsvägen, off its front left corner looking back at it).

`cinematics/game-intro/film/diesel.js` synthesises the old diesel from its combustion: a loop of engine cycles built once (five firings every two revolutions, each a damped low thump with a click of knock on it, no two alike), with the injectors' ticks over it: a short burst of noise for each cylinder through the block's hollow resonances (1.7, 1.3 and 1 kHz), scheduled a little ahead at the firing rate so their pitch stays the same whatever the revs, loudest at idle, with the lows cut so it clatters more than it rumbles (balanced by spectrum against a recording of a Mercedes OM606 at idle), played faster or slower with the revs, through a fixed exhaust resonance and a clipper.

The revs follow the gears (`gearbox`: road speed through each gear's ratio, falling at every upshift), not the road speed. In the full route, just short of the stop, the engine seizes (`diesel.js seize`, after a recording of a small petrol engine seizing for want of cooling: the revs sag by a fifth, then it labours, its firings heavier, further apart and uneven, and on the last it locks: a dull, heavy crunch drawn out over a third of a second, the parts catching tooth on tooth, a little knock each time and slower as the last turn is forced to a stop, with a hard edge as metal meets metal, a low thud under it and only a trace of ring (`lockBuffer`), and then no sound at all), and smoke rises from under the bonnet (the world's `puff`), thin as it labours and dark once it has locked.

## The film in which night falls (`src/story/nightfall.js`, `cinematics/nightfall/`)

Played once in a game ([story-mode.md](../story-mode.md)), as the intro is and by the same code (`intro.js` `showFilm`, `playIntro`; its box is `.cinema` in `index.html`). `drive.js` `createOuting` says when: `film` (the player has walked up to the men, within `MEETS` m; the page goes black over the frame, and `missions.naste.nightfall` is saved at once), then `night`, `FADE` s later (the clock out there is at midnight, and `public/films/nightfall.mp4` plays). Behind it the page goes to the refinery as through the hole (`main.js` `leave`): the map's frame is dropped, the level built, its shaders compiled and its first frames drawn, and it then waits. When the film is over, skipped or not there, the level goes on, or its loading screen is on show until it is ready, as with the intro and the house. The car is put where `drive.js` `waitsByHole` says: where it was left, or by the hole if that was somewhere else. The video is fetched from when the men have been seen. `filming()` in `main.js` is true during either film.

[Nightfall](../../cinematics/nightfall/README.md) runs 87.9 seconds at 1080p30. Its `main.js` builds a copy of the first mission with `buildOilWorld` and uses the mission hooks to dress it and pose the camera. Its `fullDetail` option disables distance switches on the site, vehicles, windsocks and vegetation for offline rendering. `crew.js` animates the three smokers and the office and laboratory staff. `fox.js` poses the fox across two shots. `office.js` paints the office screens and `bensa.js` poses the canteen cat. `set.js` and `vessels.js` add film scenery before the light bake. The optional `mission.models` hooks let `freight.js`, `eagle.js` and `flare.js` replace the pallets, anchors and flare jets for Nightfall. The mission's `parked` list controls the truck bays. Its `lighting` hook lets `light.js` light the ground and trees before their materials are built. Daylight lasts until the shot of the turning stars. `plan.js` cuts from the quiet introduction to the main gate at 26.61 seconds and times the rest to *Zenith*. `sound.js` skips four repeated bars after the gate. The renderer looks for `film.localSong` relative to the home directory (`~/Dropbox/Musik/zenith.flac` for Nightfall). An explicit `--song` takes precedence. Without the recording, `sound.js` renders the level's ambience instead.

## The newsreel in Lager 5 (`cinematics/enskeri-newsreel/`)

The film ([script](../../cinematics/enskeri-newsreel/SCRIPT.md)) uses the archive's `reel.js` with environment lighting and shadows. `shipping.js` dresses the two tankers, the quay and the chart. `interiors.js` furnishes the dinner, sauna and warehouse. `reef.js` animates the light underwater and raises silt when each drum lands. The receiver and the telephone bell share the ring times in `plan.js`.

`wear.js` photographs each picture once more as a worn print, black and white but for Africa, and holds it for a twentieth of a second. `sets.js` and `props.js` are its rooms and things, `lettering.js` its cards and captions, `plan.js` every cut, cue and line. `sound.js` writes the band's music and all the noises itself, and takes Africa from a recording.

## The film about how a refinery works (`cinematics/how-a-refinery-works/`)

Its camcorder stands on the landing of the distillation unit's second gallery, which whoever comes down from the skybridge walks over (`world/oil/oilcrude.js` `FILM_AT`). The video is `public/films/how-a-refinery-works.mp4`, 1920 × 1080 at 30 frames a second for production and 1280 × 720 at 30 for development, in Three.js: a museum model made for the film alone, with its own light, lens and synthesised sound ([script and facts](../../cinematics/how-a-refinery-works/SCRIPT.md)).

In the film folder, `table.js` builds the main model and `fittings.js` adds the smaller parts, including the moving gauges, tray downcomers and the carbon chain that splits in the cracker. `plan.js` supplies the Swedish captions and names the fractions. The toys on the trays show possible uses after processing. Only the rendered MP4 loads in the game.

## The refinery's films (`src/story/films.js`, `camcorders.js`, `reel.js`, `redbook.js`)

The first mission's films are `REELS` in `src/story/side.js`: a name, a file under `public/`, and a page of the red book each. None of them is in git, and the game needs no change when one is rendered. No video is named in HTML, or the build would stop at a missing one.

- **When.** All but one are shown by a camcorder at their place, when the player presses E there (`createCamcorders` in `camcorders.js`; where they stand is `cams` in `world/oil/oilcams.js`). It fetches the film of the nearest one within `SOON` m and lets go of it beyond `GONE` m. The last, `under`, plays by itself (`cult.js`, `KNEELING.film` s into the kneeling, fetched from when the leader begins to speak; the player is up as soon as the film is over), by way of `createReel` in `reel.js`; the camcorders leave the player to it meanwhile. What has been seen is not kept.
- **Missing films.** One that isn't rendered, can't be played or fails halfway is passed with no message: its camcorder has no prompt. The game can't tell why it is missing. One that is still being fetched is waited for `PATIENCE` s at most, while the game goes on.
- **Fetching** (`createFilms`). They are big, so at most one is fetched, the next, as the player comes near its place, and nothing at startup.
- **Playing** is `showFilm` in `intro.js`, as for nightfall. `filming()` in `main.js` is true meanwhile, so the place stands still.
- **The red book** at home (`redbook.js`, `redbook.css`, the model in `assets/home/redbook.js`) is there once the player has knelt to the leader. It asks for a film only when a page is clicked, and a page whose film is missing does nothing.

`tests/films.test.js`, `camcorders.test.js` and `controlkeys.test.js` test this without any video. To try it in the game, make a short `public/films/time-lapse.mp4` with FFmpeg.

## Cinematics (`cinematics/`)

The [shared review tools](../../cinematics/README.md) select a folder with `--film` (default `intro`).
Each film supplies `film.js` for timing and subjects and `main.js` for its Three.js scene and optional audio.
`review.js` plans samples through `lib/`. `render.js` serves the shared `render.html` with Vite and runs Chromium
and ffmpeg. In the browser, `capture.js` loads only the selected scene, then streams video frames or uses
`sheets.js` to compose review sheets and a JSON report. Outputs stay in each film's `out/`.
The standalone intro also has its own assets and arm diagnostics. It remains separate from the game.

[Trailer 2](../../cinematics/trailer2/README.md) (being made) has fourteen new scenes from the first-person places. It uses the first
trailer's `art/workshop.js` for its shapes and shares its grade, lettering and clean-up of sets in `lib/picture.js`. Its ambient
occlusion is in `lib/gtao/`, three files kept from three.js 0.187 because 0.188 removed them. Each set
returns `pose(cam, u, s)`, is lit by a picture of itself (`bounce` in `lib/bounce.js`) and has its surfaces worked out in
GLSL (`trailer2/art/skin.js`). Three sets seen through water are ray traced in one shader each (`trailer2/art/rays.js`).

The [Slam rough cut](../../cinematics/trailer2/README.md#slam-rough-cut) in `cinematics/trailer2/slam/` is a separate
offline edit. Its `cut.py` assembles previews from `trailer2-scenes/out/` and `public/films/` and draws the character
credits. Its `mix.py` shares the edit clock. `picks.py` uses the marked shots to make the review sheet and Swedish
subtitle track with matching numbers. `render.sh` assembles the review copy in `trailer2/out/`.
The [short teaser](../../cinematics/trailer2/README.md#slam-teaser) has its own edit and music cues in
`slam/teaser.py`. Both versions share the picture renderer in `cut.py` and the audio mixer in `sound.py` and
write separate MP4s.

`cinematics/in-this-town/` is a vertical short (9:16) meant for the start of trailer 2, filmed in its `sets/minnet.js`. The two share how
a set lights itself and the dark in its corners (`lib/bounce.js`). Its sound is mixed by `mix.js` from recordings kept out of git.

The [summer trailer](../../cinematics/trailer/README.md) shares the intro's sky, car, driver, post-processing,
seeded noise and WAV encoder. `trailer/film.js` snaps picture cues to 24 fps on a 0.67645-second beat grid. `trailer/main.js` draws the opening credit and closing title, builds a sky reflection per set and applies
depth of field and grading. `trailer/reels/index.js` dispatches each cut by name
to a scene builder. Short inserts reuse a slice of a named scene or a framed painting from `art/gallery.js`.
The builder constructs its set once and poses it from absolute time, so the review
tools can seek directly to a pose. The film's own meshes, procedural surfaces, camera moves
and weather live in `trailer/art/`. The bridge looks across a sloping shore at the game refinery in `art/skoldvik.js`. The convoy uses the
game’s tanker meshes with independently rotating axles in `art/convoy.js`. The cast shares
the head from `intro/gfx/driver.js`. The driver uses `art/driverHand.js` for the grip and gesture.
`art/players.js` poses the other characters with hands from `art/toonHand.js`, and
`art/ocean.js` holds the underwater shaders and animals. `trailer/sound.js` decodes the optional external score at 48 kHz,
then plays *The Boys of Summer* from sample zero after the game's intro, which the trailer opens with: its first title card,
then `reels/night745.js` rebuilds the 745's drive as a WebGL set from land, roads and houses that `trailer/bake/night745.js`
takes from the map and `cinematics/game-intro/film/route.js` (`art/night745.json`). `art/snowRoads.js` combines the ploughed roads and
surrounding ground into one mesh. `art/night745.js` controls the cameras, the slide, the rear axle in `art/oldcars.js`
and the throttle of a recorded Volvo D24 (`engine745.js`, a bank of loops played like `src/audio/enginesound.js`'s, from
`bake/dieselaudio.py`) over the diesel of `cinematics/game-intro/film/diesel.js`, both rendered offline on the film's clock (`createDiesel`'s `now`).
The music starts at 38.50 s and fades over the last 2.5 seconds of the 2:05.46 cut, during the instrumental break after the first chorus.

The two-file `example/` film demonstrates the shared interface.

## The refinery's films in `cinematics/`

[Their guide](../../cinematics/ARKIVET.md) says how they are made, and `arkivet-lib/` is what they share. [The safety film](../../cinematics/safety-film/SCRIPT.md)
uses drawings on a Three.js plane (`arkivet-lib/print.js`). Its `plan.js` lists the jokes in order. `work.js`, `people.js` and `tanks.js` draw the scenes,
sharing the people in `cast.js` and the backdrops, fittings and title borders in `scenery.js`. Its `sound.js` makes the tune and the noises.

[Tidsresan](../../cinematics/time-lapse/SCRIPT.md) (just under a minute) builds the whole site from
`buildPlan` and keeps the old works as a set of its own. [Bensas dag](../../cinematics/bensas-day/SCRIPT.md) uses the game's story refinery for its exteriors:
its `refinery.js` starts a private instance of the level with Nightfall's dressing, light and lens, and finds the tank with the winding stairs in `world/oil/oilbensa.js` (`TANK`).
The film has no lettering. Its private location omits the signs and screens, and `location-detail.js` dresses the tanker, pipe rack and tank stairs.
For the studio sets, `finishes.js` builds and caches 2048-pixel tiles, `props.js` adds the close-up fixtures and `woodland.js` plants the forest and pond.
`reel.js` combines both kinds of shot into the single video the game plays.

[Under raffinaderiet](../../cinematics/under-the-refinery/SCRIPT.md) takes two of its places from the game itself. Its `location.js` builds the cult's
hall (`cultSite` and `buildCult`, with finer robes from `robeGeometry`) and the simhall (`buildBathWorld`, with `filmCamera` providing the shot), and draws them with
Nightfall's lens. The first picture is what the kneeling player sees (`KNEEL` in `oilcult.js`, drawn with the lens's `plain`), and the game
fades into it for as long as the film's `fade` in `side.js` says: change them together. The robes of the office and the audience and the writing hand are in `cult.js`, the red book in `book.js`. The latter uses the renderer passed to the set builder by `reel.js` to photograph the builder once for § 7. Both entries share the same handwriting path.
In space under the hall (`abyss.js`, whose sky shader has the nebulae), `modules.js` puts small refinery plants on rocks along the golden pipes, before the distant works in `cavern.js`.
The two floating refineries in `works.js` use the archive’s equipment kit. The upper one is built upright in its own coordinates
and turned over as a whole. Its gallery lamps colour the steel at build time and shine as points in the shot.
The simhall’s builder is `builder.js`. His career (`career.js`) moves between the building site in `building.js`, the finished simhall in `location.js` and the office and award stage in `municipal.js`.
The committee’s evidence board and the cut fence are in `evidence.js`, which loads a view from the first-person home, a map view
and two of the game’s loading pictures before the renderer takes the first frame.
Its `sound.js` mixes John Carpenter’s *Wraith* from the local library with the effects using the cues in `plan.js`. Without the recording it renders effects alone.
