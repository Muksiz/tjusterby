# Tjusterby Tycoon summer trailer

The film runs four minutes (5,760 frames at 24 fps). The opening uses only sound effects.
The first note of *Sista sommaren på E18* (version 3) falls at 0:58, after the BMW door shuts.
Use the [shared film commands](../README.md#trailer) with a local copy of the 3:02 instrumental.

```sh
bun run render-film --film trailer --song /path/to/score.flac --out cinematics/trailer/out/sista-sommaren-v3.mp4
```

Without a song the forest effects and lift bell still play. Use `--q noaudio` to mute both.
Keep recordings and scored exports outside Git. Carry the recording's sample credits into
the video credits or description when sharing the film.

## Edit

`film.js` starts with two cues in seconds. All subsequent cues count beats from the first piano
note. One beat at 96 BPM takes 15 frames. Round each absolute cue to the nearest frame so that
the rapid painting cuts stay in time with both drum fills. The table gives film time in seconds.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, awaken | Gupi Games Presents, then the snowstorm, keys, wolf howls and walk to the M5 |
| 58.00 | diorama | Three bars of rock piano over the miniature town |
| 65.50 | moose … tower | Six paintings on the snare and toms |
| 68.00 | drift | The convertible crosses the bridge as the band enters |
| 75.50 | blockade, flashfall, rush | Tractors on the E18, a glimpse of the falling man and a traffic jam |
| 83.00 | carpark | Korvkungen, Bygg-Bosse and Motonet at dusk |
| 88.00 | eagle, convoy | Eagle S off Sköldvik and the Näste trucks |
| 98.00 | inlet, skyfish, poolrooms | The lake, flying fish and swimming hall |
| 118.00 | reef, city | The music goes underwater with Hammars, then the sax returns in the city |
| 133.00 | radiogupi, sauna | Radio Gupi on Teleberget and the sauna window |
| 143.00 | spring, summer, autumn, snowbound | A Volvo drives through four seasons in two bars |
| 148.00 | cooling, clip, pulse, feast | Googol's roof, the paperclip, the server aisle and the long table |
| 165.50 | riverhouses … redmoon | Six more paintings as the fill repeats |
| 168.00 | googol | Four angles on the drive past Googol, one per bar |
| 178.00 | spiral, lampposts | The fall down the stairs and lamps lighting up in eighth notes |
| 186.75 | snigel, cruise | Petrol prices jump and the old cars cruise under the blood moon |
| 198.00 | nightrun | The BMW on the E18 with a close-up of the first upshift |
| 204.25 | station, lift | Tjusterby C, then floor 01 on the last hit and a bell in the pause |
| 218.00 | skerries, aurora | Piano over the sailboat and the M5 under the northern lights |
| 234.25 | title | Tjusterby Tycoon |

## Cast and sets

The driver in `drift`, `snigel` and `googol` comes from `intro/gfx/driver.js`. The drive past Googol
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
  image tool) for two runs of jump cuts, the pictures on the walls and the stairwell.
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
