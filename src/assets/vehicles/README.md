# Vehicle models from a modelling tool

A vehicle can be drawn in Tinkercad, Onshape, Blender or any tool that exports **glTF (`.glb`)** or **OBJ**, and dropped
in here. From Tinkercad use OBJ: its glTF export loses the colours.
The game builds that vehicle from the file instead of from the code in `src/assets/vehicles.js`; a vehicle without a
file is still built from the code. The game keeps everything that isn't shape: headlights and their beams at night,
tail lights, indicators.

## Files

- `<kind>.glb`, or `<kind>.obj` with its `.mtl` (Tinkercad's zip holds `tinker.obj` and `obj.mtl`: rename them to
  `<kind>.obj` and `<kind>.mtl`): the model, in one piece.
- `<kind>.json`: its settings (see below). Optional, but you will usually want `length`.

Kinds that can come from a file so far:

| Kind           | Vehicle                                                     | Length |
|----------------|-------------------------------------------------------------|--------|
| `buss`         | the bus                                                     | 10.7   |
| `raggare_yank` | the raggare's fifties cruiser, at their meetups and on Kreppelby's night cruise | 5.4 |

(More follow as their loaders are added: issue #79.)

## Rules for the model

1. **Lights by colour.** Give each light its own shape in exactly one of these colours, and use them for nothing else:

   | Colour    | Hex       | What it becomes                                                  |
   |-----------|-----------|------------------------------------------------------------------|
   | White     | `#FFFFFF` | Headlights: lit at night, with the beams on the road ahead        |
   | Red       | `#FF0000` | Tail lights: lit at night                                         |
   | Orange    | `#FF8000` | Indicators: blink left or right (left on the vehicle's left side) |

   A shade a little off (within about 12 of each of red, green and blue) still counts, so use other whites and
   reds for everything else, wheels and whitewalls included: `#F0F0EE` for white paint, `#C8312A` for red.
2. **Paint.** Parts in magenta `#FF00FF` get each car's own paint colour, parts in cyan `#00FFFF` its second colour
   (a two-tone roof). Or keep your own colours and name them in the settings (`tint`). Only some kinds are painted
   per car (the raggare's cars); the rest keep the colours you give them.
3. **Everything else is the body**, in the colours you give it.
4. **Front and up.** The game turns the model by itself: an OBJ is taken as z up (Tinkercad's), a glTF as y up; its
   long side goes along the road and the end with the white headlights to the front. Only if that goes wrong, turn it
   with `rotate` in the settings.
5. **Size.** Any units: set `length` to how long the vehicle is in the game's units and it is scaled to fit. The
   current lengths: bus 10.7 (the code models are in `src/assets/vehicles.js`; one game unit is about 23 m on the map,
   and vehicles are drawn larger than life).
6. **Keep it simple.** Blocky shapes, few faces: the whole board is low-poly. A CAD tool's export can be heavy, so pick
   its coarsest setting.

## Settings (`<kind>.json`)

```json
{ "length": 10.7, "rotate": [0, 0, 0], "offset": [0, 0, 0] }
```

- `length`: the model's length along x, in game units (or `scale`: a plain scale factor).
- `tint`: colours of the model that are its paint, `["#61676A"]`, or with a second, `["#61676A", "#F4F4F2"]`: those
  parts are painted per car, like magenta and cyan ones.
- `rotate`: degrees about x, y and z, applied first, to turn the model to face +x with y up, instead of the automatic
  turn. A model that comes out standing on its tail needs `[-90, 0, 0]`; one facing the wrong way `[0, 180, 0]`.
  `"turn": false` keeps the automatic up axis but not the turn to face the front.
- The model is then stood on the ground and centred; `offset` moves it from there. `"place": false` leaves it exactly
  where the file has it.

## Tinkercad

Tinkercad imports STL and OBJ, not glTF, and STL has no colours. To start from a vehicle as it looks now, import the
starting kit's STL files for that vehicle (one per colour, named by colour, the lights as `ljus_fram_FFFFFF.stl`,
`ljus_bak_FF0000.stl` and `blinkers_FF8000.stl`), give each its colour, group them and edit. The kit's files are z up
and 10 mm a game unit, with the front along +x.

When done: Export as OBJ, unzip it, rename the two files to `<kind>.obj` and `<kind>.mtl`, put them here, and check it
in the game (`bun run dev`).
