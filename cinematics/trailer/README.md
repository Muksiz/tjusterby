# Tjusterby Tycoon summer trailer

A calm, slightly unreal summer in Tjusterby: places from the game, most of them empty with the lights on.
A few things are wrong (perch in the sky, a datacenter on a cloud, Hammars on the sea floor), and nobody
remarks on them. The scenes with people are listed under Cast.

Render from the repository root with the [film commands](../README.md#trailer). The score is a
local input. Keep the Opus file and the resulting MP4 outside the checkout. The film also renders
without a song for inspecting Foley in isolation.

## Edit

The master is 13,859,208 samples per channel at 48 kHz. Frame 0 starts at sample 0. At 24 fps the
last frame covers the end of the performance, so the video stream runs 16.5 ms longer than the sound.
The two titles share one type treatment and fade independently. The other words on screen
(the bus route, the ship's name, shop and station signs) belong to the scenes.

The times below are seconds from the start of the recording. Use the names with `bun run inspect`
or `bun run preview-film` and `--film trailer`. A named section can contain several camera angles.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, title | Gupi Games Presents, then Tjusterby Tycoon |
| 6.00 | letters, embers, lobster | A brown envelope slides down the council's table, the sausage, and dinner for one |
| 12.87 | diorama | One flight over a museum model of the game: cathedral, Kungsporten, manor, Kreppelby, airport, Sköldvik |
| 18.30 | blockade | Farmers have parked across the E18 and switch on their lights one by one |
| 22.37 | cutting | From the excavator's bucket: out of the pit, over the railway cutting and into a truck |
| 26.43 | bovine, tailback, homestead | A cow, the queue behind the blockade and a village by a lake |
| 36.26 | sunflowers, skyfish, poolrooms | Sunflowers, perch in the sky over a boat, then the tiled bath |
| 53.89 | drift | Three friends in the convertible on the bridge, with Sköldvik across the water |
| 64.74 | eagle, convoy, rush | Sköldvik, Eagle S, the tankers and the commuters |
| 81.02 | sauna, carpark, tumble | A sauna by the lake, Kungsporten after closing and a man falling down the stairs |
| 100.01 | garage | Two friends take the engine out, put it back and start the car |
| 110.86 | chamber, seal | Past the council's chairs and into the still life on the wall. Its fly leaves the canvas and just escapes the stamp |
| 121.71 | feast, maquette | A long table for nobody and the model town |
| 127.14 | cumulus, racks, clip | The datacenter on a cloud with cows below, its interior and a paperclip |
| 140.70 | pulse | A push toward an office chair |
| 150.88 | reef, city | Hammars on the sea floor, then an empty glass passage through a drowned city |
| 166.48 | spiral | The man from the stairs is still falling |
| 171.91 | facade, lampposts, broadcast | Windows and street lamps come on, and televisions in the grass show a test card |
| 184.12 | lastbus | The bus |
| 190.90 | googol | The intro's driver passes Googol's data centre with his middle finger out of the window |
| 200.40 | kettle, cake, elk | Coffee in an open kitchen, a cake in front of the refinery and a moose |
| 216.68 | doors, station | Doors in a meadow, then Tjusterby C with its escalators running |
| 228.89 | tide, rink, skytrain | The train arrives on the sea, an empty ice rink, and a train above the clouds |
| 249.24 | bales, quay | Bales and Porvoo's red warehouses |
| 261.45 | ballroom, skerries | Chairs on a dance floor and a sailboat |
| 277.73 | midnight | A door on a jetty, the shoal, and the bay turning into the game's own map |

## Cast

People appear in `drift`, `tumble`, `garage`, `reef`, `spiral` and `googol`. `art/players.js` poses them,
with faces in `art/portraits.js` and clothes in `art/tailor.js`. The driver in `googol` and his car come from the intro film
(`intro/gfx/driver.js`, `intro/gfx/car.js`); `reachOut` in the driver's `update` sends his left hand out of the window.

## Tone and tools

- Real materials, muted colour and soft light. No rainbows, confetti, bunting, party hats, balloons, flashing text,
  dancing furniture or cartoon clouds, and no sun rays or glare over the picture. Empty places are calm, not scary.
- Tjusterby is in Finland: houses in `art/village.js` are Finnish postwar houses, not red Swedish cottages.
- `art/lens.js` has the camera moves: dolly zoom, rack focus, whip pan, orbit and crane. They are functions of
  progress or the clock, so seeking works.
- `art/dream.js` has the sky moods, the moon, mirror floors, doors, sunflowers and the map plate; `art/clouds.js` has
  volumetric clouds, `art/trees.js` trees and ground.
- `art/ocean.js` has everything below the surface: caustics on the sand, the surface from beneath, sunbeams,
  kelp, coral, jellyfish, seals and the whale. `reels/deep.js` uses it.
- `art/painting.js` is the still life in the council chamber. Its shader uses a depth picture so that the view into it
  shifts with the camera, and adds steam, dust and passing clouds. `spot()` gives a painted place's position on the
  canvas, which keeps the fly (`art/fly.js`) on its banknote.
- `art/city.js` is the drowned city, `reels/diorama.js` the museum model and `reels/places.js` the other places from
  the game.

## Pictures

- `art/moon.jpg`: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
- `art/paintings/bribes.jpg`: made with Gemini (Nano Banana). The film uses `bribes-clean.jpg`, without the fly, and
  `bribes-depth.jpg`, where white is near. The other pictures there are not in the film yet.
- `art/tjusterby.jpg`: the game's map at night, a 3840×2160 screenshot of the dev server with the interface hidden, after
  `__world.setTimeOfDay(.8)` and `__world.setView({ target: [1730, 2, 1180], dist: 600, phi: 1.22, theta: 0 })`. Take
  a new one when the map's look changes.

## Review

`film.js` specifies both the cut boundaries and the fractions to inspect inside each section.
The measured pulse is about 2.9484 subdivisions per second. The convertible's entrance at 53.89 seconds
anchors the grid. Keep the song at its original speed and move the picture when adjusting cuts.

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following commands show the engine being taken apart and the drive past Googol.

```sh
bun run inspect garage --film trailer --every 0.125
bun run inspect googol --film trailer --every 0.08
```

The seeded set builders take absolute time. Run `bun test cinematics/trailer/tests` after changing
a set or camera to check that seeking back to a pose gives the same transforms.
