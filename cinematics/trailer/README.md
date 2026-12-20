# Tjusterby Tycoon summer trailer

The film runs 1:35.46 (2,291 frames at 24 fps). Use the 4:51 recording of *The Boys of Summer*.
The [shared film commands](../README.md#trailer) accept the original FLAC directly.

```sh
bun run render-film --film trailer --song ~/Dropbox/Musik/the_boys_of_summer.flac --out cinematics/trailer/out/boys-of-summer.mp4
```

Without a song only the opening effects play. Use `--q noaudio` to mute them.
Keep the recording and scored exports outside Git.

## Edit

The opening cuts from the keys to the last few steps beside the M5, its alarm going. The cut to the model comes on the
song's first note, in the middle of a beep, and from there on the music plays alone. At 0:08.50, `sound.js` starts the recording at its first note and
plays it uncut, at the original speed and pitch, fading over the last 2.5 seconds under
the title in the instrumental break after the first chorus. A beat in `film.js` is therefore the same beat of the song.

In `film.js`, beat zero is the first hi-hat, 360 ms after the audio starts.
Each quarter note lasts about 0.67645 seconds. Snap each picture cue independently
to the nearest frame. Times below are elapsed film times in seconds.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, awaken | Credit, keys in the snow, alarm and flashing lights |
| 8.50 | diorama | A flight across the model on the opening hi-hat |
| 17.67 | moose … tower | Six paintings flashing past in eighth notes |
| 19.67 | chamber, clip | Push into the council's painting, then a one-beat glimpse of the paperclip |
| 24.42 | styrelse | Thirteen empty chairs under Näste's logo. The candles go out on the last beat |
| 30.50 | drift, blockade, carpark | The bass brings in the convertible with Sköldvik far behind, the tractors and Kungsporten at dusk |
| 39.29 | station, skerries, inlet | The TR train pulls in to an empty Tjusterby C, then open water as the singing starts |
| 51.46 | spring … snowbound | A Volvo crosses four seasons in eight beats |
| 56.88 | radiogupi, eagle, convoy | The coast, Eagle S gliding past and, on the first chorus, the lorries |
| 65.67 | reef | Dark windows, algae and torn roofs in drowned Hammars |
| 68.38 | simhall | Through Borgå simhall's aula at night to the dark pool behind the glass |
| 73.13 | solbad | Between the columns of the warm baths in evening sun |
| 76.50 | cruise | Raggare under the blood moon |
| 79.21 | googol | The driver raises his hand as the data centre sign passes the window |
| 84.63 | pulse, spiral | Server aisle into the falling man's stairwell |
| 88.67 | aurora | The M5 under the northern lights |
| 92.08 | title | Tjusterby Tycoon, lettered like the opening credit |

## Cast and sets

The driver in `drift` and `googol` comes from `intro/gfx/driver.js`. The drive past Googol
also uses the intro car. The angler, two mechanics, falling man and lift passenger use the same head
builder, with clothes and poses in `art/tailor.js` and `art/players.js` and cartoon hands in
`art/toonHand.js`. The driver has separate five-digit poses in `art/driverHand.js` for the
raised fist and the grip around the lower rim of the wheel. Cars have no aerials.

`art/m5.js` ports the game's BMW M5 (G90) exterior and cockpit (`src/assets/vehicles/m5.js` and `cockpit.js`)
to WebGL for `awaken`, `aurora` and `nightrun` (not in the cut), the last driven by `src/world/m5drive.js` (`art/openingTiming.js`).
The intro is scored with CC0 Foley in `foley.js` (`sfx/`); `buildGameM5Cockpit` is unused since `nightdrive` was cut. `art/port.js` builds the refinery, pier
and ship for the sea views; `art/skoldvik.js` is the game's own Sköldvik (`src/world/places.js`) for the view from the bridge. `art/convoy.js` splits
the game's tanker geometry into body and axle batches. If the Tinkercad export changes, check the
shape numbers and axle centres there. `reels/afterHours.js` holds the new interiors, roof and night shots.

`reels/halls.js` has the swimming hall, the warm baths and Näste's boardroom. `art/bath.js` has their parts: tiles
with UVs in metres, curved pool edges, water that mirrors and shows the bottom, and caustics.
`art/trTrain.js` is the game's own TR Sm3, on the model and at the station; `art/gameModel.js` gives the game's models
materials that WebGL can draw. `art/nasteLogo.js` reads the company's logo off the game's tanker model. `art/wreck.js` ages a house on the sea bed.

## Tone and tools

- Real materials, muted colour and soft light. No rainbows, confetti, bunting, party hats, balloons, flashing text,
  dancing furniture or cartoon clouds, and no sun rays or glare over the picture. Empty places are calm, not scary.
- Tjusterby is in Finland: houses in `art/village.js` are Finnish postwar houses, not red Swedish cottages.
- `art/lens.js` has the camera moves: dolly zoom, rack focus, whip pan, orbit and crane. They are functions of
  progress or the clock, so seeking works.
- `art/dream.js` has the sky moods, the moon, mirror floors, doors and the map plate; `art/clouds.js` has
  volumetric clouds, `art/trees.js` trees and ground.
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

- `art/gallery.js` loads twenty-three generated oil studies from `art/paintings/` (eighteen of them made with Codex's
  image tool) for the opening guitar, the pictures on the walls and the stairwell.
  They are `tractor.jpg`, `perch.jpg`, `winter.jpg`, `buoy.jpg` and `tower.jpg`.

- `art/moon.jpg`: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
- `art/paintings/bribes.jpg`: made with Gemini (Nano Banana). The film uses `bribes-clean.jpg`, without the fly, and
  `bribes-depth.jpg`, where white is near. The other pictures there are not in the film yet.
- `art/tjusterby.jpg`: the game's map at night, a 3840×2160 screenshot of the dev server with the interface hidden, after
  `__world.setTimeOfDay(.8)` and `__world.setView({ target: [1730, 2, 1180], dist: 600, phi: 1.22, theta: 0 })`. Take
  a new one when the map's look changes.

## Review

`film.js` specifies both the cut positions and the fractions to inspect inside each section.
The musical clock starts at frame 213; `diorama` cuts in with the music at frame 204. The convertible enters at frame 732 (`drift`).

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following command shows the drive past Googol.

```sh
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time, so seeking back to a pose gives the same transforms.
