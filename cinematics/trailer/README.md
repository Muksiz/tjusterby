# Tjusterby Tycoon summer trailer

The film runs 2:05.46 (3,011 frames at 24 fps). Use the 4:51 recording of *The Boys of Summer*.
The [shared film commands](../README.md#trailer) accept the original FLAC directly.

```sh
bun run render-film --film trailer --song ~/Dropbox/Musik/the_boys_of_summer.flac --out cinematics/trailer/out/boys-of-summer.mp4
```

Without a song only the intro's engine and wind play. Use `--q noaudio` to mute them.
Keep the recording and scored exports outside Git.

## Edit

The trailer opens as the game does (intro.html): *Gupi Games Presents* on black (*Tjusterby Tycoon* is kept for the end), then the
game's intro film rebuilt as a set of the trailer's own (`night745`). The old maroon Volvo 745 drives from Hindhår along
Kungsvägen, past the Tjusterby sign and into the farm's drive on a winter night, where its engine seizes. The cut to the
model comes as the smoke rises, and from there on the music plays alone. At 0:38.50, `sound.js` starts the recording at its first note and
plays it uncut, at the original speed and pitch, fading over the last 2.5 seconds under
the title in the instrumental break after the first chorus. A beat in `film.js` is therefore the same beat of the song.

In `film.js`, beat zero is the first hi-hat, 360 ms after the audio starts.
Each quarter note lasts about 0.67645 seconds. Snap each picture cue independently
to the nearest frame. Times below are elapsed film times in seconds.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents | Gupi Games Presents, the first of intro.html's cards, then a beat of black |
| 4.46 | night745 | The 745 from Hindhår to Storkärr in the game's five shots, trimmed, its engine seizing in the farm's drive |
| 38.50 | diorama | A flight across the model, with the game's tanker and Sköldvik, on the opening hi-hat |
| 47.67 | greenm5 … pendolino | Six paintings of the game through the seasons, one per eighth note, ending on the train |
| 49.67 | station | The painted Pendolino becomes a moving train pulling in at Tjusterby C |
| 52.38 | blockade | The tractors block the E18 |
| 55.08 | chamber, clip | Push into the council's still life, then a one-beat glimpse of the paperclip |
| 59.83 | styrelse | Through the doors to thirteen empty chairs under Näste's logo |
| 64.58 | eagle, convoy | From the side of Eagle S to the line of Näste lorries on the road |
| 70.67 | carpark, skerries | Kungsporten in a light drizzle as the verse begins, then a sailboat in the skerries |
| 77.42 | solbad, inlet | Across the garden pool towards the house, then the empty boat on the inlet |
| 84.17 | radiogupi | The camera climbs the radio mast at sunset |
| 87.58 | spring … snowbound | The Volvo drives past the houses through four seasons in eight beats |
| 92.96 | drift | The chorus opens on the convertible, then the view across the water to Sköldvik |
| 98.38 | simhall | Through Borgå simhall's lobby towards the moonlit pool and woodland path |
| 103.13 | reef | Underwater in drowned Hammars |
| 106.50 | cruise | Raggare under the blood moon |
| 109.21 | googol | The driver raises his hand as the data centre sign passes the window |
| 114.63 | pulse, spiral | Server aisle into the falling man's stairwell |
| 118.67 | aurora | The M5 under the northern lights |
| 122.08 | title | Tjusterby Tycoon, lettered like the opening credit |

## Cast and sets

The driver in `drift` and `googol` comes from `intro/gfx/driver.js`. The drive past Googol
also uses the intro car. The angler, two mechanics, falling man and lift passenger use the same head
builder, with clothes and poses in `art/tailor.js` and `art/players.js` and cartoon hands in
`art/toonHand.js`. The driver has separate five-digit poses in `art/driverHand.js` for the
raised fist and the grip around the lower rim of the wheel. Cars have no aerials.

`art/m5.js` ports the game's BMW M5 (G90) exterior and cockpit (`src/assets/vehicles/m5.js` and `cockpit.js`)
to WebGL for `aurora` and `nightrun` (not in the cut), the last driven by `src/world/m5drive.js` (`art/openingTiming.js`).
`buildGameM5Cockpit` is unused since `nightdrive` was cut.

`reels/night745.js` is the game's intro (`src/film/`) as a set: the land, roads, houses, trees and the sign come from
`art/night745.json`, which `bake/night745.js` writes from the real map and `src/film/route.js`
(`bun cinematics/trailer/bake/night745.js`; run it again when the intro's route or shots change). `art/night745.js` works out the
car's pose and the five shots' cameras. The shots are trimmed
(`TRIM`), the sign's shot holds on the corner without pushing in on the sign, and Kungsvägen is a crane shot gliding
behind and above the car instead of the game's chase. It looks like the game's intro: a deep blue sky with stars and a
big moon, bright moonlit snow with the game's crust of cracks, the roads under packed snow (grey wheel tracks on the
asphalt, brown ruts on the gravel) and the intro film's snow-covered spruces. `art/snowRoads.js` blends the
approaches to each junction on one continuous mesh. It also supplies contact heights for the wheels and snow spray.
`art/oldcars.js` splits the Volvo's wheel shapes by axle. The two throttle bursts in `art/night745.js` drive the slide,
rear wheel spin, spray and engine revs together, all sampled from the distance along the route.
Beyond what the game can afford: moon shadows from every tree, house and the car (a 4096 map that follows the car, its
light from higher than the moon so the shadows don't lie 20 m long), the crust worked out per pixel, and glints, single
crystals flashing in the moonlight and the headlamps (`crusted()`). `sound.js` renders the drive's sound
offline on the film's clock. A real Volvo D24 leads it (`engine745.js`): loops cut at known revs from two YouTube
recordings, played and crossfaded with the revs as the game plays its M5 and Supra (`src/enginesound.js`), under power
or coasting. The game's synthesised diesel (`src/film/diesel.js`) stays quietly under it for the injectors' clatter;
as the engine seizes, the recording fades and the diesel comes up, so the seizure sounds as it does in the game.
`bake/dieselaudio.py` makes the bank, `audio/745.wav` and `audio/745bank.json`, from the recordings, as
`scripts/m5audio.py` does the M5's (see its docstring for the two videos; keep them outside Git):

```sh
python3 cinematics/trailer/bake/dieselaudio.py <idle.wav> <revs.wav>
```

`art/port.js` builds the refinery, pier
and ship for the sea views; `art/skoldvik.js` is the game's own Sköldvik (`src/world/places.js`) for the view from the bridge. `art/convoy.js` splits
the game's tanker geometry into body and axle batches. If the Tinkercad export changes, check the
shape numbers and axle centres there. `reels/afterHours.js` holds the new interiors, roof and night shots.

`reels/halls.js` has the swimming hall, the garden pool and Näste's boardroom. `art/bath.js` has their parts: tiles
with UVs in metres, curved pool edges, water that mirrors and shows the bottom, and caustics.
`art/trTrain.js` is the game's own TR Sm3, on the model and at the station; `art/gameModel.js` gives the game's models
materials that WebGL can draw. `art/nasteLogo.js` reads the company's logo off the game's tanker model, and the museum model's ship is the game's own
(`src/world/tanker.js` `tankerModel`). `art/wreck.js` ages a house on the sea bed.

## Tone and tools

- Real materials, muted colour and soft light. No rainbows, confetti, bunting, party hats, balloons, flashing text,
  dancing furniture or cartoon clouds, and no sun rays or glare over the picture. Empty places are calm, not scary.
- Tjusterby is in Finland: houses in `art/village.js` are Finnish postwar houses, not red Swedish cottages.
- `art/lens.js` has the camera moves: dolly zoom, rack focus, whip pan, orbit and crane. They are functions of
  progress or the clock, so seeking works.
- `art/dream.js` has the sky moods, the moon, mirror floors, doors and the map plate; `art/clouds.js` has
  volumetric clouds, `art/trees.js` trees and ground.
- `art/rain.js` is rain at night (the car park): streaks drawn as the shutter sees them, lit by the lamps and
  brightest against them, rings and droplets where they land, and drips off edges. All of it is worked out in the
  shaders from the clock, so seeking works.
- `art/ocean.js` has everything below the surface: caustics on the sand, the surface from beneath, sunbeams,
  kelp, coral, jellyfish, seals and the whale. `reels/deep.js` uses it.
- `art/painting.js` is the still life in the council chamber. Its shader uses a depth picture so that the view into it
  shifts with the camera, and adds steam, dust and passing clouds. `spot()` gives a painted place's position on the canvas.
- `reels/seasons.js` is the village through the year, `reels/rareNights.js` the blood moon, and
  `art/oldcars.js` borrows the raggare's cars from the game.
- `dressing/` is a second pass over every set, after its reel has built it: props, ground cover, wildlife and small
  movers, keyed by set id (`indoors.js`, `land.js`, `waters.js`). `art/kit.js` has the outdoor things it places,
  `art/props.js` the indoor ones. Look at the shot after adding something: nothing may stand in the camera's way.
- `art/city.js` is the drowned city (not in the cut), `reels/diorama.js` the museum model and `reels/places.js` the other places from
  the game.

## Pictures

- `art/gallery.js` loads thirty-three generated oil studies from `art/paintings/` (twenty-eight of them made with Codex's
  image tool) for the opening guitar, the pictures on the walls and the stairwell. The ten newest are the game through
  the year: `greenm5`, `silage`, `bluesupra`, `skoldvik`, `pendolino`, `datacentre`, `volvo745`, `bloodcruise`,
  `gupimast` and `tanker`; the first six flash past on the eighth notes.
  Older ones include `tractor.jpg`, `perch.jpg`, `winter.jpg`, `buoy.jpg` and `tower.jpg`.

- `art/moon.jpg`: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
- `art/paintings/council.jpg`: the council's still life (coffee, a lobster, euros in
  envelopes and fanned out, lupins), made with Codex's image tool, and `council-depth.jpg`, where white is near. The steam in `art/painting.js`
  rises from the cup's place in it. `bribes.jpg` (Gemini) is the older one, not in the film.
- `art/tjusterby.jpg`: the game's map at night, a 3840×2160 screenshot of the dev server with the interface hidden, after
  `__world.setTimeOfDay(.8)` and `__world.setView({ target: [1730, 2, 1180], dist: 600, phi: 1.22, theta: 0 })`. Take
  a new one when the map's look changes.

## Review

`film.js` specifies both the cut positions and the fractions to inspect inside each section.
At 24 fps, `diorama` cuts in with the music at frame 924. The first hi-hat falls near frame 933.
The six paintings take eight frames each from frame 1144. At frame 1192, `station` starts partway
through the arrival to match the position of the train in the last painting.
The convertible enters at frame 2231 (`drift`).

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following command shows the drive past Googol.

```sh
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time, so seeking back to a pose gives the same transforms.
