# Vehicle models from Tinkercad

A vehicle can be drawn in Tinkercad and imported into the game's own code, a `part(…)` per Tinkercad shape, so the asset
editor (`bun run dev`, then `/editor.html`) can move, size and recolour every part afterwards, its lights included.

## Import

1. In Tinkercad: Export, **OBJ**. Unzip it (`tinker.obj`, `obj.mtl`). (Tinkercad's glTF export loses the colours.)
2. Keep the export in `scripts/models/<name>/` (so it can be imported again).
3. `bun scripts/model-import.js scripts/models/<name>/tinker.obj scripts/models/<name>/obj.mtl --name <name> --length <game units> [--tint RRGGBB]`

It writes `src/assets/vehicles/<name>.js` (the parts, by what they are: `paint`, `paint2`, `rest`, `front`, `rear`,
`blink`) and `<name>.shapes.js` (each shape's triangles). Then the vehicle's own file uses them: `cruiser.js` does for
the yank. **Importing again overwrites both files, and with them any edits made in the asset editor.**

## Colour rules

| Colour  | Hex       | Becomes                                                                        |
|---------|-----------|--------------------------------------------------------------------------------|
| White   | `#FFFFFF` | Headlights (`front`): lit at night, with the beam on the road and the glare     |
| Near-white | `#FAFAFA` | Daytime running lights (`drl`): lit by day and night, dimmer than the headlights |
| Yellow  | `#FFDD00` | Fog lights (`fog`): lit dimly, at night only |
| Near-white | `#FEFEFE` (exactly) | Reverse lights: imported as body; the game draws them apart (`parts.js splitReverse`) and lights them while the vehicle backs up (`reversing`), no beam. With `--work`, high up, a work lamp instead |
| Near-white | `#FBFBFB` (exactly) | A sign board (`sign`): the bus's route number display, not drawn itself, only its number |
| Red     | `#FF0000` | Tail lights (`rear`): lit at night                                              |
| Green   | `#00FF00` | A truck's and its trailer's hinge (`--trailer`), or a dump truck's and its bed's (`--bed`): a cylinder in each, where they couple. Not drawn, except a dump truck's, drawn once as a grey pin |
| Blue    | `#0000FF` | A dump truck's tipping cylinder's pivots (`--bed`, `--cylinder`): one on the frame, one under the bed, one at each end of the cylinder. The frame's and the bed's are drawn as grey pins, the cylinder's are not. A jointed machine's pins (`--part`): one in each of the two parts at every joint, drawn once as a grey pin (a green block does as well: the tower crane's ring) |
| Spring green | `#00FF80` | Mount points for a dump truck's winter gear (`--attach`): a cylinder on the truck and one on the plough or the spreader, the same size as each other (each mount its own size); not drawn |
| Orange  | `#FF8000` | Indicators or flashers (`blink`)                                                |
| Magenta | `#FF00FF` | Paint (`paint`): drawn white, each car its own colour                           |
| Cyan    | `#00FFFF` | Second paint (`paint2`): a two-tone roof                                        |

- `--tint RRGGBB` (and `--tint2`) names a colour of your own model as the paint instead of magenta (cyan), for a
  model drawn in its own colours.
- A shade within about 12 of each of red, green and blue still counts (the nearest rule colour wins, so `#FAFAFA` is a
  running light, not a headlight; running lights only within 4), so use other whites and reds for everything else,
  wheels included: `#F0F0EE` for white paint, `#C8312A` for red. Tinkercad's preset red (`#E91D2D`) is not a tail
  light: use `#FF0000`.
- Every other colour is the body (`rest`), kept as it is.
- Each model gets its `AXLES` (x): its front axle, and its rearmost on the ground (a lifted axle, clear of the ground,
  is not counted). The game steers it by them.
- Lights are only at the ends: a white or red piece further than a tenth of the length from the front (white) or back
  (red), such as a hubcap, is counted as body. Running lights (`#FAFAFA`) may be anywhere in the front quarter: a
  trailer's front marker lamps sit on its tank, behind the neck over the cab. Up high (the top fifth of the height) running lights and
  tail lights count anywhere along it: the marker lamps at the front and back of a body's roof, as on the rubbish truck's
  container. On a trailer they and its tail lights are
  its marker lights, lit day and night.
- A truck and its semi-trailer are two files, imported together with `--trailer <trailer.obj> <trailer.mtl>`: each has
  the same green cylinder where they couple, and the trailer is placed so the two meet (exported where they stand or
  not). `--length` is the two coupled; it writes `<name>.js` (with `HINGE`, the cylinders' centre, and `TRAILER_AXLE`,
  the middle of the trailer's wheels, where it runs on the road) and `<name>-trailer.js`. Lamps at the ends count by
  each one's own ends.
- A semi-trailer for a truck already imported: `--only-trailer` writes only the trailer (as `<name>.js`, with `HINGE` and
  `TRAILER_AXLE`), sized as that truck with `--scale <units a Tinkercad mm>` (the tanker's: 0.09940694393520395). Its
  loading ramps, a file of their own: `--ramp <ramp.obj> <ramp.mtl>`, with a blue cylinder where they pivot as the
  trailer has (the trailer's drawn as a grey pin, the ramps' not), written as `<name>-ramp.js` with `RAMP_PIVOT`.
- A dump truck, its tipping bed and the hydraulic cylinder that lifts it are three files, imported together with
  `--bed <bed.obj> <bed.mtl> --cylinder <cyl.obj> <cyl.mtl>`: the bed has the same green cylinder as the truck where it
  is hinged, and blue markers sit at the cylinder's pivots (on the truck's frame, under the bed, and at each end of the
  cylinder). The bed is placed on the truck's hinge and the cylinder between the frame's and the bed's markers
  (whichever way round fits). The bed and the cylinder have no lights (their whites and reds are body: a badge's white
  is no running light). `--length` is the truck with its bed down; it writes `<name>.js` (with `HINGE`, `FRAME_PIVOT`
  and `BED_PIVOT`), `<name>-bed.js`, and the cylinder as `<name>-barrel.js` (the part on the frame's end) and
  `<name>-rod.js`. Its `AXLES` are its front axle and its rearmost on the ground, the axis it steers about: a lifted
  axle, clear of the ground, is not counted.
- Its winter gear, the plough and the salt spreader, are files of their own, imported with it:
  `--attach plough <obj> <mtl> --attach salter <obj> <mtl>` (any names, as many as there are). Each has a spring green
  cylinder at its mount and is placed with it on the truck's of the same size. Gear sticking out is not counted in
  `--length`, and keeps its lights; it writes `<name>-<gear>.js` with `MOUNT`.
- A machine of several parts on pins (the excavator) is a file a part, all drawn in one frame as they stand together
  (in the pose they should rest in), imported with `--part <name> <obj> <mtl>` for each part, `--cyl` for a hydraulic
  cylinder (split into `<name>-<cyl>-barrel.js`, the pieces nearer its foot (the joint with the part given first), and
  `-rod.js`) and `--links` for separate links drawn in one file (one file each, named by the parts at their ends). At
  every joint a blue cylinder sits in both parts; two side by side on one line (a pair of cylinders) count as one joint.
  It writes `<name>-<part>.js` each and `<name>-joints.js` (`JOINTS`, keyed by the two parts' names, sorted, e.g.
  `'boom|stick'`).
- `--no-drl` (any import): running-light white (`#FAFAFA`) is plain body, never lit (a train's white).
- `<name>-joints.js` also lists every pin of each part, joined or not (`PINS`, by part): where a train's bogies (the
  lower blocks) and couplings (the taller ones) are.
- `--work` (any import: a machine's lamps): white (`#FFFFFF`, `#FAFAFA` or reverse-light `#FEFEFE`) anywhere above .4 of
  the height, front or back, is a work lamp, lit as a headlight; lower down, `#FAFAFA` is lettering (use `#F9F9F9` for it anyway) and
  `#FFFFFF` a headlight at the front as ever. Red tail lights count anywhere in the back half (a tractor's sit on its
  fenders, ahead of its linkage).
- `--aircraft` (an aeroplane): its lamps go by exact colours instead: `#FFFFFF` the landing lights, `#FF0000` the red
  anti-collision beacons (top and bottom), `#FF0008` and `#00FF08` the red and green navigation lights, `#FFFFF8` the
  white ones (the wingtips' strobes, the tail's light), `#0000FF` the pin its landing gear lines up at (not drawn:
  `--hide-pins`, which it implies); every other colour, `#FAFAFA` too, is the body. Its nose goes to +x by its landing
  lights. The game puts the red and green lamps on the left and the right wingtip whichever was drawn where
  (`airliner.js`).
- `--led`: running-light white (`#FAFAFA`) is the headlights themselves, for a car with LED lamps and no `#FFFFFF` of its
  own: lit as headlights.
- `--work-low` (implies `--work`): running-light white (`#FAFAFA`) lower down is a work lamp too, not lettering (the
  rubbish truck's lamps at its corners, lighting where the bins are lifted); low reverse-light white stays a reverse light.
- Each lamp of the lights becomes a part of its own, even when they are one group in Tinkercad, so each can be placed
  in the editor. The body and the paint stay one part a Tinkercad shape.

## Size and direction

The model is taken as z up (Tinkercad's), turned so its long side runs along the road (+x) with the white headlights
at the front, scaled to `--length` (so Tinkercad's units don't matter) and stood on the ground, centred. The lengths
now: the yank 5.4, the Volvo 4.8, the Corolla 4.25, the Lada 4.1, the Golf 4, the bus 10.4.

## Imported so far

| Name   | Vehicle                                                                 | Command                                                                                   |
|--------|-------------------------------------------------------------------------|-------------------------------------------------------------------------------------------|
| `yank` | the raggare's fifties cruiser, at their meetups and on the night cruise | `bun scripts/model-import.js scripts/models/yank/tinker.obj scripts/models/yank/obj.mtl --name yank --length 5.4` |
| `golf` | the raggare's eighties hatchback (a mk2), at their meetups | `bun scripts/model-import.js scripts/models/golf/tinker.obj scripts/models/golf/obj.mtl --name golf --length 4` |
| `bus10` | the bus, in its own livery; its orange lamps at the ends are indicators, along the sides side markers (`bus.js`) | `bun scripts/model-import.js scripts/models/bus/tinker.obj scripts/models/bus/obj.mtl --name bus10 --length 11.1` |
| `crane-*` | the tower crane, mast and top (`src/assets/machines/crane.js`: the top slews on the mast at the green block, `userData.jib`; a red warning lamp at the top) | `M=scripts/models/crane; bun scripts/model-import.js --name crane --scale 0.09940694393520395 --part mast $M/mast/tinker.obj $M/mast/obj.mtl --part top $M/top/tinker.obj $M/top/obj.mtl` |
| `airliner-*` | The airliner at the airport, its airframe and its landing gear (`airliner.js`: the gear folds up after take-off and down on the approach, `userData.gearDown`; the navigation lights steady, the wingtips' white strobes a double flash, the red beacons top and bottom a flash each half a beat apart, the landing lights on while it's low, `userData.lights`; the parked ones at the gates only their lamps' glass lit) | `M=scripts/models/plane; bun scripts/model-import.js --name airliner --length 23 --aircraft --part main $M/main/tinker.obj $M/main/obj.mtl --part gear $M/gear/tinker.obj $M/gear/obj.mtl` |
| `hamnkran-*` | Valkom's harbour cranes in Lovisa, portal and top (`src/assets/lovisa/harbourCrane.js`: the top slews on the portal at the blue pin, `userData.jib`; the red is paint, `--tint e91d2d`, each crane its own colour) | `M=scripts/models/hamnkran; bun scripts/model-import.js --name hamnkran --scale 0.09940694393520395 --tint e91d2d --part base $M/base/tinker.obj $M/base/obj.mtl --part top $M/top/tinker.obj $M/top/obj.mtl` |
| `traktor` | the tractor (`tractor.js`: headlights in the bonnet and work lamps on the roof, front and back, warm; tail lights on the fenders; its indicators drawn unlit; `AXLES`) | `bun scripts/model-import.js scripts/models/traktor/tinker.obj scripts/models/traktor/obj.mtl --name traktor --scale 0.09940694393520395 --work` |
| `train-*` | the passenger train, TR Sm3 (`train.js`): the Lok, a car with a pantograph (`vagnp`), a plain car (`vagn`), the Bak, Neste's freight car with a pantograph (`godsp`) and freight wagon (`godsvagn`), Lovisa's DV12 diesel (`dv12`: the same bogies, its blue cubes closer together, and a small blue cylinder at its back where the wagons couple), and the bogie, drawn in one frame with the flanges' bottoms on z = 0 (1 mm below the rails' tops) and the pantograph 51 mm over them; blue blocks: the bogies' pivots (5 mm cubes, 9.73 mm up) and the couplings (the others: the Sm3's taller ones, the freight cars' small ones) | `M=scripts/models/train; bun scripts/model-import.js --name train --scale 0.09940694393520395 --no-drl --part lok $M/lok/tinker.obj $M/lok/obj.mtl --part vagnp $M/vagnp/… --part vagn $M/vagn/… --part bak $M/bak/… --part godsp $M/godsp/… --part godsvagn $M/godsvagn/… --part dv12 $M/dv12/… --part bogie $M/bogie/…` (each `…` is `tinker.obj obj.mtl`) |
| `tanker-cab` | the tanker, a tractor (`tanker-cab.js`) and its tank trailer (`tanker-cab-trailer.js`), hinged at the cylinders (`tanker.js`: low orange lamps at the ends are indicators, the rest side markers, always lit; the beams from the outermost low headlights, the others spotlights) | `bun scripts/model-import.js scripts/models/tanker/cab/tinker.obj scripts/models/tanker/cab/obj.mtl --name tanker-cab --length 13.8 --trailer scripts/models/tanker/trailer/tinker.obj scripts/models/tanker/trailer/obj.mtl` |
| `sopbil` | Lovisa's rubbish truck (`rubbishTruck.js`: work lamps on its roof and at its corners, front and back, lit with its headlights, its beams from the headlights only; the orange lamps sorted as the Skaanja's; a heap behind it while it unloads; only Lovisa loads it) | `bun scripts/model-import.js scripts/models/sopbil/tinker.obj scripts/models/sopbil/obj.mtl --name sopbil --length 9.6 --work-low` |
| `lavett-trailer` | Box Schakt's low-loader for the Skaanja (`lavett.js`: the excavator to a building site; its ramps at the back, up for the road, down 110° to unload; only tail lights and marker lamps, the orange ones at the back flashing with the tractor's) | `bun scripts/model-import.js scripts/models/tanker/cab/tinker.obj scripts/models/tanker/cab/obj.mtl --name lavett-trailer --scale 0.09940694393520395 --trailer scripts/models/lavett/trailer/tinker.obj scripts/models/lavett/trailer/obj.mtl --ramp scripts/models/lavett/ramp/tinker.obj scripts/models/lavett/ramp/obj.mtl --only-trailer` |
| `excavator-*` | Box Schakt's excavator, drawn in its transport pose, in nine files (`excavator.js`: one jointed rig for all of them: on the low-loader, idle at Box and the building sites (`excavatorStatic`, baked into three meshes), and filling the trucks (`excavatorLoader`, `sites.js loaderArm`); `pose(boom, stick, bucket)` within `BOOM` (30° down, 70° up), `STICK` (115° out) and `BUCKET` (150° out); the bucket's four-bar linkage and the cylinders follow; work lamps front and back, the front pair casting a beam (`headlights(userData.upper, night)`)) | `M=scripts/models/excavator; bun scripts/model-import.js --name excavator --scale 0.09940694393520395 --work --part under $M/undercarriage/tinker.obj $M/undercarriage/obj.mtl --part cab $M/cab/… --part boom $M/boom/… --part stick $M/stick/… --part bucket $M/bucket/… --links link $M/bucket-linkage/… --cyl boomCyl $M/boom-cylinders/… --cyl stickCyl $M/stick-cylinder/… --cyl bucketCyl $M/bucket-cylinder/…` (each `…` is `tinker.obj obj.mtl`) |
| `dumper-ifk`, `dumper-jokerit` | Box Schakt's dump trucks, IFK's (its cab paint magenta, in IFK's blue) and Jokerit's (always its dark red), each with its own bed and the club's badge on it, and the tipping cylinder they share (`dumpTruck.js`: the cylinder turns and its rod slides out to follow the bed, `userData.tipTo`; the bed tips as far as the rod stays in the barrel, `TIP_MAX`; Jokerit's own barrel and rod files are deleted, IFK's are used for both) | `bun scripts/model-import.js scripts/models/dumper/ifk/tinker.obj scripts/models/dumper/ifk/obj.mtl --name dumper-ifk --length 9.1 --bed scripts/models/dumper/ifk-bed/tinker.obj scripts/models/dumper/ifk-bed/obj.mtl --cylinder scripts/models/dumper/cylinder/tinker.obj scripts/models/dumper/cylinder/obj.mtl --attach plough scripts/models/dumper/plough/tinker.obj scripts/models/dumper/plough/obj.mtl --attach salter scripts/models/dumper/salter/tinker.obj scripts/models/dumper/salter/obj.mtl` (Jokerit's: `jokerit` for `ifk`, without the gear: its frame is the same, so it wears IFK's plough and spreader) |
| `betta` | an old road car, a saloon with halogen lamps and striped tail lamps, red and amber (42 % of the traffic's old cars, the commonest of them, warm lamps; about an eighth of the parked ones: `car.js` `CARS.betta`, `ROAD_MODELS[4]`; the tail lamps are #FF0000 (material `tail_ff0000` in `obj.mtl`, recoloured from the export's #E91D2D); the thin #E91D2D stripes between the amber ones stay unlit) | `bun scripts/model-import.js scripts/models/betta/tinker.obj scripts/models/betta/obj.mtl --name betta --scale 0.08566` |
| `baris` | a road car, a small hatchback that comes with either lamps, half halogen, half LED (about 33 % of the traffic's old cars and 14 % of its modern ones, `ROAD_MODELS` shares; about a fifth of the parked ones: `car.js` `CARS.baris`, `ROAD_MODELS[3]`) | `bun scripts/model-import.js scripts/models/baris/tinker.obj scripts/models/baris/obj.mtl --name baris --scale 0.08566` |
| `busaru` | a modern road car, a tall estate with LED lamps (43 % of the traffic's modern cars, cool white lamps; about three in ten of the parked ones: `car.js` `CARS.busaru`, `ROAD_MODELS[2]`) | `bun scripts/model-import.js scripts/models/busaru/tinker.obj scripts/models/busaru/obj.mtl --name busaru --scale 0.08566` |
| `bassat` | a modern road car, an estate with LED lamps (43 % of the traffic's modern cars, cool white lamps; about three in ten of the parked ones: `car.js` `CARS.bassat`, `ROAD_MODELS[1]`; its tail lamp a bar across the back) | `bun scripts/model-import.js scripts/models/bassat/tinker.obj scripts/models/bassat/obj.mtl --name bassat --scale 0.08566` |
| `oktania` | an old road car, with halogen lamps (25 % of the traffic's old cars, warm lamps; about a thirteenth of the parked ones): the background traffic and the cars parked along the streets, at Kungsporten and at the work places, a late-nineties family liftback (`car.js`: drawn instanced as its paint, `carGeo`, tinted per car, and the rest in its own colours, `carRestGeo`, so the tint stays off the wheels and the trim; `carParts` for parked cars, with their lamps' glass unlit, `carParkedGeo`; its right indicators, `carBlinkGeo`, mirrored for the left; `CAR_HEAD` where its beams start) | `bun scripts/model-import.js scripts/models/oktania/tinker.obj scripts/models/oktania/obj.mtl --name oktania --length 4.3` |
| `ville206` | Ville's taxi, a silver hatchback in its own colours (no paint, no indicators) | `bun scripts/model-import.js scripts/models/ville/tinker.obj scripts/models/ville/obj.mtl --name ville206 --length 3.85` |
| `polis` | the police's van, a "Maija" (`police.js`: two of them come to the manor in the prison ending; the two #2A6BFF blocks on the roof flash, the #FAFAFA ones between them are lit steadily). In `obj.mtl` the export's materials are split where one colour meant two things: the white paint is #F0F0EE (it was the light bar's #FAFAFA), the tail lamps #FF0000 (was #E91D2D), the reverse lights #FEFEFE (was #FBFBFB), the "stop" sign on the bonnet #E91D2D, unlit (was #FF0009) | `bun scripts/model-import.js scripts/models/polis/tinker.obj scripts/models/polis/obj.mtl --name polis --length 4.7` |
| `corolla` | the raggare's KE70 DX saloon, at their meetups | `bun scripts/model-import.js scripts/models/corolla/tinker.obj scripts/models/corolla/obj.mtl --name corolla --length 4.25` |
| `lada` | the raggare's seventies saloon (a 1200), at their meetups | `bun scripts/model-import.js scripts/models/lada/tinker.obj scripts/models/lada/obj.mtl --name lada --length 4.1` |
| `volvo` | the raggare's eighties estate (a 745), at their meetups | `bun scripts/model-import.js scripts/models/volvo/tinker.obj scripts/models/volvo/obj.mtl --name volvo --length 4.8` |

The yank's flashers on the night cruise: orange parts at the front become its amber flashers (until it has some,
`cruiser.js` adds two lamps of its own at the front corners). It needs none at the back: like an old American car, it
flashes its red tail lights there: the outer one on each side (`cruiserTail.flash`), the inner one stays lit.
