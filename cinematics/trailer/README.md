# Tjusterby Tycoon summer trailer

A quick introduction to Tjusterby, then a long drive through a summer that keeps getting stranger.
Render with the [shared film commands](../README.md#trailer). The silent picture cut runs 300.75 seconds
(7,218 frames at 24 fps). Use `--q noaudio` for the silent export. Without that flag the film can play
Foley alone or with a local song. New inserts have no Foley. Keep the song and any scored video outside Git.

## Edit

Times are seconds from frame zero. Use the names with `bun run inspect` or `bun run preview-film` and
`--film trailer`. The two title cards fade independently. The rest of the text belongs to the sets.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, title | Gupi Games Presents, then Tjusterby Tycoon |
| 6.00 | letters, embers, flashprice, lobster | An envelope, the sausage, a queue number and dinner for one |
| 12.87 | diorama, flashdrum | The model of the game and a town inside a washing machine |
| 18.30 | blockade, cutting | The farmers on the E18 and the excavator over the railway cutting |
| 26.43 | bovine, flashfall, tailback | A cow, a glimpse down a stairwell and the queue behind the blockade |
| 30.84 | homestead, tractor, flashcow, perch, flashlift, winter, flashrack, buoy, tower | Nine short cuts between 3D scenes and the pictures from the stairwell |
| 34.00 | drift | The intro driver crosses the bridge alone in the convertible |
| 44.85 | inlet, skyfish, poolrooms, counter | A quiet lake, an angler under a shoal, one flooded bath leading to another and a service window closing |
| 65.19 | eagle, convoy, rush | Eagle S off Sköldvik, the Näste trucks and the commuters |
| 81.47 | sauna, carpark, tumble | The lake, Kungsporten after closing and a man falling down the stairs |
| 100.46 | garage | The engine starts. All four wheels leave without the car |
| 111.31 | chamber, seal, feast, maquette | The council's still life, the fly and the stamp, a long table and the model town |
| 127.59 | cooling, racks, clip, pulse | A flight across Googol's roof, server aisles, a paperclip and the push toward an office chair |
| 151.33 | hold, reef, city | A telephone over the water, Hammars on the sea floor and a flooded city |
| 169.65 | spiral, facade, lampposts | The man is still falling. Windows and street lamps come on |
| 184.58 | laundry, snigel | Four towns on a spin cycle. The driver sees the petrol price and reverses out |
| 200.07 | googol | The driver gives the data centre the finger |
| 209.57 | kettle, cake, elk | Coffee, a birthday at the refinery and a moose |
| 225.85 | doors, station, tide, rink, skytrain | Doors in a meadow, Tjusterby C, trains on the sea and above the clouds, with a stop at the rink |
| 258.40 | lift | An elevator in a snowfield counts down to one |
| 266.69 | quay, ballroom, skerries | Porvoo's red warehouses, dancing chairs and a sailboat |
| 289.75 | midnight | The door on the jetty, the shoal and the bay becoming the map |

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
- `art/city.js` is the drowned city, `reels/diorama.js` the museum model and `reels/places.js` the other places from
  the game.

## Pictures

- `art/gallery.js` loads five generated oil studies from `art/paintings/` for the jump cuts and stairwell.
  They are `tractor.jpg`, `perch.jpg`, `winter.jpg`, `buoy.jpg` and `tower.jpg`.

- `art/moon.jpg`: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
- `art/paintings/bribes.jpg`: made with Gemini (Nano Banana). The film uses `bribes-clean.jpg`, without the fly, and
  `bribes-depth.jpg`, where white is near. The other pictures there are not in the film yet.
- `art/tjusterby.jpg`: the game's map at night, a 3840×2160 screenshot of the dev server with the interface hidden, after
  `__world.setTimeOfDay(.8)` and `__world.setView({ target: [1730, 2, 1180], dist: 600, phi: 1.22, theta: 0 })`. Take
  a new one when the map's look changes.

## Review

`film.js` specifies both the cut boundaries and the fractions to inspect inside each section.
The convertible enters at frame 816. The beat animation clock uses that instant as its origin.

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following commands show the runaway wheels and the drive past Googol.

```sh
bun run inspect garage --film trailer --every 0.125
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time. Run `bun test cinematics/trailer/tests` after changing
a set or camera to check that seeking back to a pose gives the same transforms.
