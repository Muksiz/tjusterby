# Tjusterby Tycoon summer trailer

A cheerful, dreamlike summer in Tjusterby. Fish fly, cows float, chairs dance and Hammars has sunk to
the sea floor. Most scenes have no people; those that do are listed under Cast.

Render from the repository root with the [film commands](../README.md#trailer). The score is a
local input. Keep the Opus file and the resulting MP4 outside the checkout. The film also renders
without a song for inspecting Foley in isolation.

## Edit

The master is 13,859,208 samples per channel at 48 kHz. Frame 0 starts at sample 0. At 24 fps the
last frame covers the end of the performance, so the video stream runs 16.5 ms longer than the sound.
The two titles share one type treatment and fade independently. The bus route, ship name and
home-video timestamp belong to the scenes.

The times below are seconds from the start of the recording. Use the names with `bun run inspect`
or `bun run preview-film` and `--film trailer`. A named section can contain several camera angles.

| Start | Sections | Action |
| ---: | --- | --- |
| 0.00 | presents, title | Gupi Games Presents, then Tjusterby Tycoon |
| 6.00 | letters, embers, lobster | An envelope opens, the sausage flip and dinner in a party hat |
| 12.87 | orbit, earthworks, bovine, tailback | Tractors circle a floating house, the excavator, a cow and the queue |
| 25.41 | homestead, lesson, sunflowers | Cottages, the last day of school and sunflowers wading along the shore |
| 41.69 | skyfish, poolrooms | Perch in the sky over a boat, then the tiled bath |
| 53.89 | drift | Three friends in the convertible above the clouds, with whales |
| 64.74 | eagle, convoy, rush | Sköldvik, Eagle S, the tankers and the commuters |
| 81.02 | sauna, fridge, tumble | A sauna with a view, a village in a fridge and a man falling down the stairs |
| 100.01 | garage | Two friends take the engine out, put it back and start the car |
| 110.86 | chamber, seal, feast, maquette | Confetti in the council, a smiling stamp, a garden party and the model town |
| 127.14 | cumulus, racks, clip | The datacenter on a cloud with its floating cows, its interior and a paperclip |
| 140.70 | pulse | A push toward a dancing office chair |
| 150.88 | reef, aquarium | Hammars on the sea floor, then a glass tunnel with seals and a whale |
| 166.48 | spiral | The man from the stairs is still falling |
| 171.91 | facade, lampposts, broadcast | Windows light up in a wave, dancing street lamps and televisions in the grass |
| 184.12 | lastbus, tape, kettle | The bus, Midsommar growing from 1994 to 2033 and coffee in an open kitchen |
| 205.83 | cake, elk | The refinery's birthday and a moose |
| 216.68 | doors, clocks | Doors in a meadow and clocks that all strike at once |
| 228.89 | tide, semaphore, skytrain | The train arrives on the sea, signals do the wave and a train crosses the clouds |
| 249.24 | bales, quay | Bales roll up into the sky and Porvoo's red warehouses |
| 261.45 | ballroom, skerries, midnight | Waltzing chairs, a sailboat, and fireworks as the shoal swims out of the door |

## Cast

People appear in `drift`, `tumble`, `garage`, `reef`, `aquarium` and `spiral`. `art/players.js` poses them,
with faces in `art/portraits.js` and clothes in `art/tailor.js`.

## Tone and tools

- Keep it cheerful. There is no flashing text, no balloons, no recurring ball and no ice cream.
- `art/lens.js` has the camera moves: dolly zoom, rack focus, whip pan, orbit and crane. They are functions of
  progress or the clock, so seeking works.
- `art/dream.js` has the sky moods, rainbows, bunting, confetti, butterflies and sunflowers.
- `art/ocean.js` has everything below the surface: caustics on the sand, the surface from beneath, sunbeams,
  kelp, coral, jellyfish, seals and the whale. `reels/deep.js` uses it.
- `reels/surprises.js` adds background treats to the scenes that otherwise look like Tjusterby.

## Review

`film.js` specifies both the cut boundaries and the fractions to inspect inside each section.
The measured pulse is about 2.9484 subdivisions per second. The convertible's entrance at 53.89 seconds
anchors the grid. Keep the song at its original speed and move the picture when adjusting cuts.

The storyboard report includes focus distance in metres and the number of triangles in visible
scene-graph branches, counting instances. The latter includes geometry outside the camera frustum
and omits extra render passes for shadows and reflections. For detailed motion checks, sample one
section at a time. For example, the following commands show the engine being taken apart and the station clocks.

```sh
bun run inspect garage --film trailer --every 0.125
bun run inspect clocks --film trailer --every 0.08
```

The seeded set builders take absolute time. Run `bun test cinematics/trailer/tests` after changing
a set or camera to check that seeking back to a pose gives the same transforms.
