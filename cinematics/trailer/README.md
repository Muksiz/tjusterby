# Tjusterby Tycoon summer trailer

The film runs 2:30 (3,600 frames at 24 fps). Use the 4:51 recording of *The Boys of Summer*.
The [shared film commands](../README.md#trailer) accept the original FLAC directly.

```sh
bun run render-film --film trailer --song ~/Dropbox/Musik/the_boys_of_summer.flac --out cinematics/trailer/out/boys-of-summer.mp4
```

Without a song only the opening effects play. Use `--q noaudio` to mute them.
Keep the recording and scored exports outside Git.

## Edit

The opening cuts from the keys to the last few steps beside the M5. The alarm bridges
the jump and the unlock sound lands with the lights. At 0:13.50, `sound.js` plays
the recording from 2:32.54 to 4:49.04 at its original speed. A 20 ms ramp avoids a
click before the first attack. The music then plays continuously through its own fade.

In `film.js`, beat zero is 40 ms after the audio starts. Each quarter note lasts
0.6767 seconds. Snap each picture cue independently to the nearest frame.
Times below are elapsed film times in seconds.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, awaken | Credit, keys in the snow, alarm and headlights |
| 13.54 | diorama | A flight across the model as the guitar builds |
| 21.67 | moose … tower | Six paintings over the drum fill |
| 24.38 | inlet, skyfish, poolrooms, reef | The guitar rings out over the water, then we go under |
| 46.04 | cruise, carpark, blockade, rush | Old cars on the road as the vocal returns |
| 62.25 | spring … snowbound | A Volvo crosses four seasons in eight beats |
| 67.67 | drift, radiogupi, eagle, convoy | Convertible on the first refrain, radio tower, ship and tankers |
| 89.33 | googol, cooling, clip, pulse | Repeated refrain takes us past Googol and into the server aisle |
| 111.00 | spiral, lampposts, nightrun, station | Guitar outro, lights on the quay and the M5 on the E18 |
| 129.92 | skerries, aurora | Sailboat and northern lights over the fading guitar |
| 140.75 | title | Tjusterby Tycoon |

## Cast and sets

The driver in `drift` and `googol` comes from `intro/gfx/driver.js`. The drive past Googol
also uses the intro car. The angler, two mechanics, falling man and lift passenger use the same head
builder and `intro/gfx/hand.js`, with clothes and poses in `art/tailor.js` and `art/players.js`.

`art/m5.js` ports the game's BMW M5 (G90) exterior and cockpit (`src/assets/vehicles/m5.js` and `cockpit.js`)
to WebGL for `awaken`, `aurora` and `nightrun`, the last driven by `src/world/m5drive.js` (`art/openingTiming.js`).
The intro is scored with CC0 Foley in `foley.js` (`sfx/`); `buildGameM5Cockpit` is unused since `nightdrive` was cut. `art/port.js` builds the refinery, pier
and ship for both sea and bridge views. `art/convoy.js` splits
the game's tanker geometry into body and axle batches. If the Tinkercad export changes, check the
shape numbers and axle centres there. `reels/afterHours.js` holds the new interiors, roof and night shots.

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
  shifts with the camera, and adds steam, dust and passing clouds. `spot()` gives a painted place's position on the
  canvas, which keeps the fly (`art/fly.js`) on its banknote.
- `reels/seasons.js` is the village through the year, `reels/rareNights.js` the blood moon, and
  `art/oldcars.js` borrows the raggare's cars from the game.
- `dressing/` is a second pass over every set, after its reel has built it: props, ground cover, wildlife and small
  movers, keyed by set id (`indoors.js`, `land.js`, `waters.js`). `art/kit.js` has the outdoor things it places,
  `art/props.js` the indoor ones. Look at the shot after adding something: nothing may stand in the camera's way.
- `art/city.js` is the drowned city, `reels/diorama.js` the museum model and `reels/places.js` the other places from
  the game.

## Pictures

- `art/gallery.js` loads twenty-three generated oil studies from `art/paintings/` (eighteen of them made with Codex's
  image tool) for the drum fill, the pictures on the walls and the stairwell.
  They are `tractor.jpg`, `perch.jpg`, `winter.jpg`, `buoy.jpg` and `tower.jpg`.

- `art/moon.jpg`: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
- `art/paintings/bribes.jpg`: made with Gemini (Nano Banana). The film uses `bribes-clean.jpg`, without the fly, and
  `bribes-depth.jpg`, where white is near. The other pictures there are not in the film yet.
- `art/tjusterby.jpg`: the game's map at night, a 3840×2160 screenshot of the dev server with the interface hidden, after
  `__world.setTimeOfDay(.8)` and `__world.setView({ target: [1730, 2, 1180], dist: 600, phi: 1.22, theta: 0 })`. Take
  a new one when the map's look changes.

## Review

`film.js` specifies both the cut positions and the fractions to inspect inside each section.
The musical clock starts at frame 1,392. The convertible enters at frame 1,632 (`drift`).

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following command shows the drive past Googol.

```sh
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time, so seeking back to a pose gives the same transforms.
