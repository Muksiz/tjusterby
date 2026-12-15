# Tjusterby Tycoon summer trailer

A quick introduction to Tjusterby, then a long drive through a summer that keeps getting stranger.
Render with the [shared film commands](../README.md#trailer). The picture runs 276.8 seconds (6,644 frames
at 24 fps), cut to Kavinsky's "Zenith". Use `--q noaudio` for a silent export. Without that flag the film
can play Foley alone or with the song. Under the song, Foley is heard only in the intro and outro. Keep the
song and any scored video outside Git.

## Edit

The song is 94 BPM with its first downbeat at 1.06 s. `film.js` places each cut with `bar(n)`. The two title
cards fade independently. The rest of the text belongs to the sets. Times below are in seconds. Use the
section names with `bun run inspect` or `bun run preview-film` and `--film trailer`.

| Bar | Start | Song | Sections | Action |
| ---: | ---: | --- | --- | --- |
| – | 0.00 | Quiet intro | presents, title | Gupi Games Presents, then Tjusterby Tycoon |
| 3 | 8.71 | | letters, embers, flashprice, lobster | An envelope, the sausage, a queue number and dinner for one |
| 6 | 16.38 | | diorama, homestead | The model of the game and the village |
| 9 | 24.04 | Dip | tractor, flashcow, perch, flashlift, winter, flashrack, buoy, tower | Eight cuts on eighth notes |
| 10 | 26.58 | Drop | drift | The intro driver crosses the bridge alone in the convertible |
| 14 | 36.79 | | blockade, cutting, bovine, flashfall | The farmers on the E18, the railway cutting and a cow |
| 18 | 47.00 | Brighter hats | inlet, skyfish, poolrooms | A lake, an angler under a shoal and flooded baths |
| 26 | 67.46 | New chords | eagle, convoy, rush, sauna | Eagle S off Sköldvik, the Näste trucks, the commuters and the lake |
| 34 | 87.88 | Main theme | spring, summer, autumn, snowbound | One view of a village on the bay, a bar for each season |
| 38 | 98.08 | | carpark, garage | Kungsporten after closing and four runaway wheels |
| 43 | 110.83 | | chamber, seal, feast, maquette | The council's still life, the fly and the stamp, a table and the model town |
| 51 | 131.25 | | cooling, racks, clip, pulse | Googol's roof, server aisles, a paperclip and an office chair |
| 59 | 151.71 | | hold, reef, city | A telephone over the water, Hammars on the sea floor and a flooded city |
| 67 | 172.13 | | spiral, lampposts | The man is still falling and the street lamps come on |
| 71 | 182.33 | | cruise | The raggare's old cars under a blood moon |
| 74 | 190.00 | Breakdown | snigel, googol | The petrol price, then the finger to the data centre |
| 82 | 210.42 | Full return | elk, station, tide, skytrain | A moose, Tjusterby C and trains on the sea and above the clouds |
| 91.5 | 234.67 | | lift, quay, skerries | A lift in the snow, Porvoo's warehouses and a sailboat |
| 98 | 251.29 | Drums stop | midnight | The door at the end of the jetty, full of fish |
| 102 | 261.50 | Fade | shower | A meteor shower over the parked convertible, then the bay becomes the map |

## Cast and sets

The driver in `drift`, `snigel` and `googol` comes from `intro/gfx/driver.js`. The last shot of him
also uses the intro car. The angler, two mechanics, falling man and lift passenger use the same head
builder and `intro/gfx/hand.js`, with clothes and poses in `art/tailor.js` and `art/players.js`.

`art/port.js` builds the refinery, pier and ship for both sea and bridge views. `art/convoy.js` splits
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

`film.js` specifies both the cut boundaries and the fractions to inspect inside each section.
The convertible enters on the drop, frame 638. The beat animation clock uses that instant as its origin.

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following commands show the runaway wheels and the drive past Googol.

```sh
bun run inspect garage --film trailer --every 0.125
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time, so seeking back to a pose gives the same transforms.
