# Vehicle models from a modelling tool

A vehicle can be drawn in Tinkercad, Onshape, Blender or any tool that exports **glTF (`.glb`)**, and dropped in here.
The game builds that vehicle from the file instead of from the code in `src/assets/vehicles.js`; a vehicle without a
file is still built from the code. The game keeps everything that isn't shape: headlights and their beams at night,
tail lights, indicators.

## Files

- `<kind>.glb`: the model, in one piece.
- `<kind>.json`: its settings (see below). Optional, but you will usually want `length`.

Kinds that can come from a file so far: `buss`. (More follow as their loaders are added: issue #79.)

## Rules for the model

1. **Lights by colour.** Give each light its own shape in exactly one of these colours, and use them for nothing else:

   | Colour    | Hex       | What it becomes                                                  |
   |-----------|-----------|------------------------------------------------------------------|
   | White     | `#FFFFFF` | Headlights: lit at night, with the beams on the road ahead        |
   | Red       | `#FF0000` | Tail lights: lit at night                                         |
   | Orange    | `#FF8000` | Indicators: blink left or right (left on the vehicle's left side) |

   A shade a little off (within about 12 of each of red, green and blue) still counts, so use other whites and
   reds for the body: `#F4F4F2` for white paint, `#C8312A` for red.
2. **Everything else is the body**, in the colours you give it.
3. **Front and up.** The game wants the front pointing along +x with y up. If your tool exports it another way, turn
   it with `rotate` in the settings instead of in the model.
4. **Size.** Any units: set `length` to how long the vehicle is in the game's units and it is scaled to fit. The
   current lengths: bus 10.7 (the code models are in `src/assets/vehicles.js`; one game unit is about 23 m on the map,
   and vehicles are drawn larger than life).
5. **Keep it simple.** Blocky shapes, few faces: the whole board is low-poly. A CAD tool's export can be heavy, so pick
   its coarsest setting.

## Settings (`<kind>.json`)

```json
{ "length": 10.7, "rotate": [0, 0, 0], "offset": [0, 0, 0] }
```

- `length`: the model's length along x, in game units (or `scale`: a plain scale factor).
- `rotate`: degrees about x, y and z, applied first, to turn the model to face +x with y up. A model that comes out
  standing on its tail needs `[-90, 0, 0]`; one facing the wrong way `[0, 180, 0]`.
- The model is then stood on the ground and centred; `offset` moves it from there. `"place": false` leaves it exactly
  where the file has it.

## Tinkercad

Tinkercad imports STL and OBJ, not glTF, and STL has no colours. To start from a vehicle as it looks now, import the
starting kit's STL files for that vehicle (one per colour, named by colour, the lights as `ljus_fram_FFFFFF.stl`,
`ljus_bak_FF0000.stl` and `blinkers_FF8000.stl`), give each its colour, group them and edit. The kit's files are z up
and 10 mm a game unit, with the front along +x.

When done: Export as glTF (`.glb`), save it as `<kind>.glb` here, and check it in the game (`bun run dev`). If
it comes out turned, fix it with `rotate`.
