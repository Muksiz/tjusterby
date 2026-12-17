# Tjusterby Tycoon summer trailer

Opens with a pre-rendered, high-detail first-person recreation of the game's dark snowy forest intro sequence
(waking up beside an empty Whack Daniel's bottle and BMW keys in a howling blizzard, fleeing a distant wolf
howl, finding the alarming BMW M5, and driving onto the E18 highway as the storm breaks into morning), then
cuts into a long drive through a summer that keeps getting stranger.
Render with the [shared film commands](../README.md#trailer). The picture runs 316.2 seconds (7,588 frames
at 24 fps), cut independently of any song. Use `--q noaudio` for a silent export. Without that flag the film
renders with CC0 sound effects (`sfx/`, see `sfx/CREDITS.md`) and BMW M5 cabin audio during the intro sequence
(`presents` through `nightdrive`), leaving everything after `nightdrive` silent for music (or mixed with an
optional `--song`, keeping any song and scored video outside Git).

## Edit

`film.js` specifies each cut by its duration in seconds on the 24 fps frame grid. The two title cards fade
independently. The rest of the text belongs to the sets. Times below are in seconds. Use the section names
with `bun run inspect` or `bun run preview-film` and `--film trailer`.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, title | Gupi Games Presents, then Tjusterby Tycoon |
| 8.50 | awaken | First-person wake-up in a dark snowy blizzard beside Whack Daniel's & BMW keys, wolf howls, panicked look-around, key pickup, 62 m trek through snow toward the alarming M5 |
| 62.50 | nightdrive | First-person inside the BMW M5 cockpit: cold start, snowy forest road, Borgå 70 km E18 ramp, storm clearing into a rose-gold winter morning |
| 98.50 | letters, embers, lobster | An envelope, the sausage and dinner for one |
| 106.00 | diorama, homestead | The model of the game and the village |
| 112.25 | moose … tower | Eleven rapid painting and flash cuts |
| 115.92 | drift | The intro driver crosses the bridge alone in the convertible |
| 125.92 | blockade, flashfall | The farmers on the E18 and a flash of the falling man |
| 129.50 | inlet, skyfish, poolrooms | A lake, an angler under a shoal and flooded baths |
| 149.50 | eagle, convoy, rush, sauna | Eagle S off Sköldvik, the Näste trucks, the commuters and the lake |
| 167.75 | smokesauna … redmoon | Six rapid painting cuts |
| 169.75 | spring, summer, autumn, snowbound | One view of a village on the bay, 2.5 s for each season |
| 179.75 | carpark, feast | Kungsporten after closing and the council's table |
| 187.25 | cooling, clip, pulse | Googol's roof, a paperclip and the server aisle |
| 202.50 | reef, city, radiogupi | Hammars on the sea floor, a flooded city and Radio Gupi on Teleberget |
| 224.00 | riverhouses … kitchen | Eight rapid painting cuts |
| 226.67 | spiral, lampposts | The man is still falling and the street lamps come on |
| 236.67 | cruise | The raggare's old cars under a blood moon |
| 244.17 | snigel, googol, nightrun | The petrol price, the finger to the data centre and the BMW M5 tearing down the E18 at night in summer |
| 270.67 | station, fishladder, lift, skerries | Tjusterby C, Strömsberg's salmon ladder, a lift in the snow and a sailboat |
| 293.67 | aurora, shower | Northern lights over the bay with the M5, then a meteor shower into the map |

## Cast and sets

The driver in `drift`, `snigel` and `googol` comes from `intro/gfx/driver.js`. The last shot of him
also uses the intro car. The angler, two mechanics, falling man and lift passenger use the same head
builder and `intro/gfx/hand.js`, with clothes and poses in `art/tailor.js` and `art/players.js`.

`art/m5.js` ports the game's BMW M5 (G90) exterior and cockpit (`src/assets/vehicles/m5.js` and `cockpit.js`)
to WebGL for `awaken`, `nightdrive`, `aurora` and `nightrun`, driven by `src/world/m5drive.js` (`art/openingTiming.js`)
and scored in `nightdrive` with the game's `src/enginesound.js` cabin sound design in `sound.js` alongside CC0
intro Foley in `foley.js` (`sfx/`). `art/port.js` builds the refinery, pier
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
- `reels/seasons.js` is the village through the year, `reels/rareNights.js` the blood moon and the meteor shower, and
  `art/oldcars.js` borrows the raggare's cars from the game.
- `dressing/` is a second pass over every set, after its reel has built it: props, ground cover, wildlife and small
  movers, keyed by set id (`indoors.js`, `land.js`, `waters.js`). `art/kit.js` has the outdoor things it places,
  `art/props.js` the indoor ones. Look at the shot after adding something: nothing may stand in the camera's way.
- `art/city.js` is the drowned city, `reels/diorama.js` the museum model and `reels/places.js` the other places from
  the game.

## Pictures

- `art/gallery.js` loads twenty-three generated oil studies from `art/paintings/` (eighteen of them made with Codex's
  image tool) for three runs of jump cuts, the pictures on the walls and the stairwell.
  They are `tractor.jpg`, `perch.jpg`, `winter.jpg`, `buoy.jpg` and `tower.jpg`.

- `art/moon.jpg`: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
- `art/paintings/bribes.jpg`: made with Gemini (Nano Banana). The film uses `bribes-clean.jpg`, without the fly, and
  `bribes-depth.jpg`, where white is near. The other pictures there are not in the film yet.
- `art/tjusterby.jpg`: the game's map at night, a 3840×2160 screenshot of the dev server with the interface hidden, after
  `__world.setTimeOfDay(.8)` and `__world.setView({ target: [1730, 2, 1180], dist: 600, phi: 1.22, theta: 0 })`. Take
  a new one when the map's look changes.

## Review

`film.js` specifies both the cut durations and the fractions to inspect inside each section.
The convertible enters at frame 2,782 (`drift`). The pulse animation clock uses that instant as its origin.

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following command shows the drive past Googol.

```sh
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time, so seeking back to a pose gives the same transforms.
