# Roads

The road network, its shapes, heights, junctions, surface, snow and speed limits. Part of [architecture.md](../architecture.md).

## Modules

- **Small roads:** `lanes.js` (DOM- and three-free: the kinds, the lookup of how far a point is from one, `laneD`, and the ribbon geometry), `lanetex.js` (their texture: asphalt, dirt with a grass ridge, cobbles; alpha is the snow cover) and `lanemesh.js` (one mesh per 512-unit square, draped on the ground and pulled a little towards the camera so it doesn't fight the terrain's coarse levels). Their cobbles, and the cobbled road type's with its junctions, are laid by `cobbles.js` (the stones' colour, height, relief and roughness as arrays that repeat; DOM- and three-free) through `cobblemat.js`, by the lane's own width (`ribbons`' `wide`), so a stone is the same size everywhere. On Hög they are deep, near the eye only (`parallax.js`, [optimisations](../optimisations_tricks.md#the-gpu)): only the picture is, sunk below the surface, so feet and wheels stand on top of the stones. The lanes are scenery, not part of the road network: no vehicle drives them. They end at the edge of the roads' and junctions' asphalt (`lanes.js toEdge`, `onasphalt.js asphaltOn`: `L.roadD` alone does not cover a junction's own). `index.js` keeps garages, fields, trees, grass and rocks off them, and lays them again where the ground changes (road tool, cuts, the flood).
- **Road network & live editing:** `roadgraph.js` (nodes, segments, `TYPES` — widened paved roads and lanes across city, country, cobblestone, motorway and ramps while keeping gravel `grus` at 4.8 wide / 1.25 lane, `buildRoad`/`upgrade`/`bulldoze`, `replay`, `keepWhole`), `roadgeom.js` (junction/segment geometry), `roadmesh.js` (meshes per segment/node, the carriageway of country roads, ramps and the motorway from `roadsurface.js` (see Road surface), with the gravel profile and texture blended into paved junctions via `gravelShare`), `gravel.js` (tileable gravel colour and normal maps), `roads.js` (baked 512-unit road squares, visibility & flood copies), `roadtool.js` ("Bygg vägar" UI + `applyLive`), `lots.js` (car parks & spurs), `junctions.js`.
  - Where road surfaces overlap, asphalt draws over gravel and cobbles by polygon offset (`roadmesh.js`: asphalt and the ring's top -4, junction asphalt -3, gravel and cobble -2, the ring's paint -5; the houses' lanes and driveways, `lanemesh.js`, -1, under every road and over the tips' and pits' bare earth at -.5), so a gravel or cobbled road meeting a paved one never shows on top of it.
- **Cars in winter:** what drives carries no snow (`kit.js bareOf`, `bareMat`: the painted materials without it), what is parked does.
- **Car parks in winter:** Snigel's, Kungsporten's (`towns.js`) and Biltema's (`sites.js`) car parks take the snow like the ground (no `noSnow`; `tests/lotsnow.test.js`); Biltema's slab is 1.6 deep so its edge reaches into ground that falls away.
- **Snow on the roads:** lane by lane. In winter the paved roads' materials (`roadmesh.js` `paved`, `winter.js roadSnowify`) take the snow lying on them from `roadsnow.js`: each segment the road layer draws gets a row of cells along it, 2 units long, one row a lane (`CELLS.addSeg`), and each junction or roundabout one cell (`addNode`); `snowTag` puts each paved mesh's cell on its vertices (the attribute `snowCell`: the cell along, and where across the road; instanced lane ticks take a copy of their material without the snow).
  - Each cell holds the level the snow stood at when last ploughed, so a shower only raises one `level` (`DRIFT` all winter, `SHOWER` more in a shower: a ploughed lane shows white again after about 15 s of the heaviest shower). `winter.js` sends the depths as bytes in a 512×512 texture, only when a plough changed some (and every few seconds to take in the rise), and the shader adds the rise since.
  - Each new texture is sent to the GPU at once (`renderer.initTexture`): three re-uploads a static mesh's textures only when something else about it changes (a turn of the camera), which left the levels running ahead of the texture. The dump trucks with their winter gear clear the lane they drive in along the stretch the blade passed (`vehicles.setRoadSnow`, `ploughLane`; the other lane waits for the way back or another truck; inside a junction's reach both the junction's cell and the lane of the road running through it, `laneCells.both` (height-aware: a plough's height picks its own road, not a bridge deck over it or a road under it, `Y_NEAR`)) and flash their roof beacon while ploughing (`dumpTruck.js` `hazard(on, t, beacon)`).
  - The trucks are imported from Tinkercad with their beds and the hydraulic cylinder (`model-import.js --bed --cylinder`); `vehicles.js` tips the bed with `userData.tipTo(f)` (0 down, 1 its `TIP_MAX`), which turns the cylinder and slides its rod out with it. They (and the buses, through `articulate`, with `bus10.js`'s `AXLES`) steer by their axles (`vehicles.js dragAxles`, the dump truck's `userData.axles`, the importer's `AXLES`): the front axle runs in the lane and the axis the rear wheels turn about, the rearmost axle on the ground (the one behind it is always lifted), is dragged after it, so the back cuts inside a bend.
  - Lovisa's rubbish truck (`rubbishTruck.js`, imported from Tinkercad) is not among the models the main game loads (`models.js`): `lovisa.js` adds it (`vehicles.js addModel`) when that board is built, so its geometry is in Lovisa's chunk. A building site's excavator goes out on Box Schakt's low-loader (`lavett.js`), towed by a Skaanja tractor unit (`tanker.js dragbil`, hitched with `hitch`, swung by `articulate`): the dump truck sent for it is drawn as the tractor until it is home again (`roam`'s kit, `v.rig`), and the trailer's ramps swing down 110° for the excavator to drive off and on (`userData.ramp`; tested in `tests/lavett.test.js`).
  - A Tinkercad vehicle's reversing lights (`#FEFEFE` in its body) are drawn apart from it when the game loads (`parts.js splitReverse`: in `vehicle()` and the trailers) and glow while it backs up (`reversing`, from the turns' `back` legs in `roam` and the fleets; a hitched trailer's with it). The passenger trains are Tinkercad's Tyysterin Rautatiet TR Sm3 (`train.js`: `tagCar(kind)`, `trainKinds(n)`: the Lok leading, cars with a pantograph and plain ones by turns (two with a pantograph at most), the Bak at the back, drawn facing back; `trainLength(i)`: each train 4 to 7 cars, by its number, fewer the longer, and a timetable for each length so it stops centred at the platforms): each car posed between its two bogies (`poseOnPath` over `2 * HALF`) and its bogies turned to the track under them (`bogiesOn` in `vehicles.js`)
    - the cars coupled at their blue blocks (`carOffsets`; the Sm3's `PITCH` apart); the Lok's and the Bak's destination displays (`#FBFBFB`: `route(text)`, the bus's `routeTex`) read HELSINGFORS going west and LOVISA going east, KOTKA once the fast train runs (`trains.setEast`, `G.snabb`), EJ I TRAFIK on freight; on Neste's contracts a train's own Lok pulls a freight car with a pantograph and freight wagons in its other cars' places, the Bak's too, on the same bogies, as many trains as the contract lends (`caps.js freightShown`: one drawn train stays a passenger train while any do) (`freightKind`, `setLook`).
  - Lovisa's goods train (`lovisa.js`) is a DV12 diesel (`tagCar('dv12')`, after VR's Dv12) pulling four of the same freight wagons: on the same bogies, closer together (each car's own `userData.half`, `halfOf`; `bogiesOn` is exported from `vehicles.js` for it), coupled at the small blue cylinder at its back; its beams and glares are on its lower pair of headlights, a glare on the middle of each, on the lamp's face (the Lok's too: `addBeams`' `lamp`, the lamps set back about 10.6–10.8 mm in the nose, while the beams start at its front) (`LOW_ROW` in `train.js`: the upper pair, closer together, are its high beams).
  - The track's heights (`rail.js`: `RAIL_TOP`, the contact wire `WIRE` at the pantographs' reach) are shared by `infra.js` and the train. Every excavator is one jointed model (`excavator.js`, imported with `model-import.js --part`: tracks, a house that slews, boom, stick and bucket on the pins drawn in Tinkercad, the bucket's four-bar linkage and the three hydraulic cylinders following, `userData.pose`): the low-loader's works its arm at the site; the idle ones at Box Schakt and the airport's building site are posed once and baked into two meshes (`excavatorStatic`); the ones that fill the trucks at Box and the stops reach by two-link IK (`excavatorLoader`, `armIK`, driven by `sites.js loaderArm`).
  - They have no headlights: the work lamps are plain glass in the body's mesh. Tested in `tests/excavator.test.js`. The plough and the salt spreader are imported with them too (`--attach`, `dumper-ifk-plough.js`, `dumper-ifk-salter.js`); while ploughing the roof beacons flash left and right in turn, and the gear's own amber lamps with the beacon on their side. Coming into a yard, a tip or a site they slow for the yard or track, the trip's end and the bends by the slowest of these, not all of them multiplied (`slowK` in `vehicles.js`, `tests/yardpace.test.js`).
  - The gear goes on at the yard when winter comes and off wherever a truck is when it ends (a load of snow or sand turns to gravel), but a map loaded in winter fits it at once (`dumpers.regear` on the first `weather`). Only the main board shows it (`uRoadOn`).
- **Trucks and buses on the motorway:** `motorway.js` works out the E18's line and its one-way ramps (which side, on or off, the street each meets) from the streets as drawn (the traffic graph has the ramps for the cars, but the planner leaves them out). `ways.js planner` (option `motorway`) plans over it where that is quicker: by time (`byLimit`, from `index.js`), each street costing its time at its speed limit (averaged along it every `SAMPLE` units, town stretches slower) and the trucks' top speed against a country road's, times `smallStreets`' weight, and the motorway and its ramps likewise (`rates`, `motorwayHops`), so a longer way on faster roads wins where it is quicker (without rates, `COST`), and `fleet.js streetWays` lays the pieces (`ramp<id>`, `e18`).
  - Tankers, line 999 and Ville leave the map on the E18 itself (`P.ends`). A dump truck's way home is a path of its own there (`P.hem`, made by `trip`/`turned`); the coffee and Hax trips, driven out and back along one path, keep off it (`plain`). `mergeYield` gives way at both ends of a ramp. They drive the right lane (`LANE`, `TYPES.motorvag.lane`) and indicate on to it and off it (`blinker.js`). Tested in `tests/motorway.test.js`.
- **Speed limits:** `speeds.js` gives each street a limit by its OSM class and road type (E18 120, ramps 80, country roads 80, gravel 50, residential 40; `L.speedLimit(id, x, z)`), 40 where it is town (`townAt`: at least `TOWN_HOUSES` houses within `TOWN_R`), and each vehicle a top speed (trucks 92, buses 100, Ville's taxi 140 whatever the limit: `villeSpeed`). `retraffic` refreshes the limits after the road tool changes the network.
  - Both boards use them. Cars' tours cap `vcap` by it, the trucks' `paceAt` and the buses' clock (`infra.js busWays`) slow to it. The trucks' pace along their way (`vehicles.js bendCost`: bends and `pacedAt`) changes no faster than a laden truck pulls away (`BC_UP`, 1 m/s²) or brakes (`BC_DOWN`, 1.6), so a truck followed by the camera never steps from one speed to another; held up by something still well ahead it slows steadily (`easeF`), hard only when it is close.
  - Where a road's piece meets one laid in its lane already (a ring, the E18), `infra.js route` cuts the road's points whose lane position lies behind the join (`JOIN`), so its way doesn't double back across to the middle line. The speed shown for a vehicle (`userData.mv`, the debug panel) is its last move over the frame time it took (`moverDt`). Tested in `tests/truckpace.test.js` with uneven frames.
  - In winter `vehicles.weather` caps everyone at 100, 80 during snow showers (`snowFall`, which also thins the falling snow). Tested in `tests/speeds.test.js`. Box Schakt's dump trucks fit the plough and salt spreader at the yard in winter (`dumperGear`, `roam`'s `refit`; ones bought in winter come with them) and take them off there in summer; ploughing caps them at 50 (`dumperCap`), the plough throws a puff of snow to the right and the spreader one behind, and their loads are snow from building sites and sand from the yard (`dumperLoad`, the model's `loadKind`).
  - Tested in `tests/winterwork.test.js`. In winter, with work to do, their trips run on as a round (`roam`'s `nextStop`, on `infra.routes.legs` between `infra.routes.stops`): sand from the yard to their own tip; from there to a snow pile (`land.js SNOW_PILES`, by Kungsporten (Tjusterby's was dropped: it stood beside the tip), its heap and loader shown in winter), loaded with snow (`v.fillKind`, `dumpers.stopLoads()` for the loaders); to the snow tip at Svinö (`SNOW_TIPS`, a spur down to the river bank found by `ways.js shoreSpur`, with a quay), where it goes into the river; then for gravel to whichever of the yard and the gravel pits (`GRAVEL_PITS`, by the E18 and in Borgå, heaps, a screen and a loader) makes the shorter way back to their tip.
  - Summer, the coffee or a building site with room send them home from their tip or the snow tip. Sent somewhere else mid-trip (the coffee, the drivers giving up: `reroute`), a truck never turns round in the road: on its way out it drives on to the end of its way and turns there, on its way home on the stretch the new way shares it goes home first (`v.viaHome`), else it turns off where the new way branches (`tests/dumperbreak.test.js`).
  - The stops' heaps, loaders and quay are `sites.js stopSite` (the loader's arm shared with the yard's, `loaderArm`). Tested in `tests/snowtip.test.js`, as is the snow line (`winter.js SNOW_LINE`: the ground's snow starts just above the sea, so the low fields and shores are white too).
- **Roundabouts and their flared mouths:** every ring is `ro` 12.5, `ri` 4.5 (`scripts/worldmap/roads.js collapseRoundabouts`, stored per node in `roads.json`), so its carriageway (8) is wider than any road into it, as a real one. Where each road meets it the kerbs curve out round a 6-unit arc tangent to the road's edge, as it runs there though it seldom points at the ring's middle, and to the ring (`ringflare.js ringMouths`, `FLARE_R`): `roadmesh.js drawRing` lays that asphalt, its edge line (as far in from the kerb arc as the ring's is from its edge, so the two meet in line; the ring's solid line breaks across the mouth exactly where the arc meets the ring) and its lip.
  - `lots.js tuckRingArms` runs each arm in under the ring and keeps it level with the ring out to `FLARE_REACH` past its edge, then eases it back to its own grade over 8 units, so the flares lie flat. Tested in `tests/ringflare.test.js`. The arms are levelled with the ring before the car parks' roads are laid, and once more after the hand edits (`tuckRingArms`).
- **The roundabouts' islands:** each roundabout has a design of its own, picked by the streets that meet there (`roundabouts.js DESIGNS`: a king's crown at Kungsporten, a ball tank and flare on the way to the refinery, a boulder in a horned helmet at Hornhattulavägen, gears at Industrivägen, an anchor in Lovisa; shrubs for any other). The models are `assets/buildings/roundabouts.js`: one mesh with vertex colours an island, with kerbstones and an arrow sign towards each road in.
  - The player's car is kept off the whole island (`env.carSolids` in `walk.js`: the solids and each island as a circle); the walker steps up on it (`createSurface`'s `islands`) and is stopped only by what stands there (`islandSolids`). A car saved on an island is put out on the ring (`offIsland`).
  - The trucks keep off it too: a semi-trailer's wheels, which cut in on so tight a bend, clear the kerb by a little. A road that goes in one side and out the other is cut at the ring on the side the way comes from (`infra.js toRing`), and no way is planned straight on over a ring: not the cars' (`traffic.js`), the trucks' (`ways.js planner` splits the street there) or the GPS's (`gpsroute.js`). A truck coming back along the path it drove out goes on round the ring the right way (`vehicles.js rbacks`), and a car the player hits is kept off the island (`keepOff`). Tested in `tests/roundabouts.test.js`.
- **Level ground under roundabouts and lots:** `roadland.js groundOf` adds each roundabout (`ringsOf`, out to its flares: `ro + FLARE_REACH`) and Snigel's lot and the tankers' apron beside it (`land.js sitePads`, `N.pads`) as `disc` beds, as are the sights' and the stations' car parks (`sights.js lotBeds`, `stationroads.js`); `ground.js heightAt` lies flat at a disc's height to 1.2 past its edge, then eases back to the ground the other roads give. Snigel stands at least 28 units out along its arm of K194 (`lots.js` SPURS `len`); its lot is levelled at the height of the roundabout Snigels infart starts from (`land.js snigelLevel`, the ring node's `y` less `ROAD_UP`; `siteGround` and `sitePads` take it as `level`, else the highest ground under the lot) before its road is laid, so `layRingArm` lays that road level from the ring to the lot (`tests/snigellevel.test.js`, which also keeps the price sign, `sites.js SIGN`, on the lot's green island).
  - Snigel's tankers leave Snigels infart's near lane at `SNIGEL_TANK.leave` in one long S down to the lot's front lane, and come back from its far front lane in another onto the far lane at `join`; both turn off and on just past the lot's east edge, so the apron between the lot and the road (`SNIGEL_TANK.apron`: levelled with it by `siteGround` and `sitePads`, kept clear of trees and houses by `lots.js onLots`/`lotPoints`) is the road's own width, rounded into the lot's edge over `fillet` (`sites.js snigelApron`).
  - The lot and apron are asphalt the shade of the roads' (`sites.js snigel`, `TARMAC`), and `drape` keeps every vertex inside its rectangle, so the lot's clip rectangle (its top's bounding box, `kit.js lotMesh`) ends exactly where its asphalt does and no strip of ground shows where Snigels infart runs in. A tanker going in keeps within that; coming out, its trailer swings in a little over the far edge as it straightens up (at most 1.2, `tests/snigelyard.test.js`): the curves are `land.js snigelTankWays`, radius 8 or more, so a tanker never turns tighter than that between the street and the lot; they never cross, and the next waits at `wait` on the near lane.
  - The player drives through the forecourt and walks into the shop (its door stands open): `land.js snigelSolids` lists the posts, pumps, sign legs, walls and shelves that are in the way, and the station's group carries it as `userData.solids`, which `firstperson.js meshFootprints` takes instead of a box round each mesh. A place drawn as one big mesh that one should get into needs the same (`tests/snigelopen.test.js`).
  - The yard's pieces of their routes are `keep` (not rounded) and `laid` (they start and end in the street's lane, so no lane is blended over the join); tested in `tests/snigelyard.test.js` and `tests/worldfields.test.js`. Tractors drive back-and-forth rows over their fields (`game.js fieldRows`), whose rectangles stay clear of water on a 2-unit grid. Tested in `tests/worldfields.test.js`.

## Road surface (`src/world/roadsurface.js`, `asphalt.js`)

`roadmesh.js drawSeg` draws the carriageway of the country roads, ramps and the motorway (`SURFACED`) with `roadSurface(S, type, { taper, open })`: seven columns of vertices swept along the segment's own samples, lying flat between its edge rows (a junction's rows at its ends, a merge lane's own), so the painted lines (`painter`), the skirts and the junctions' asphalt meet it as they always did.

The vertex colours tint one tileable asphalt picture (`asphalt.js`: seeded flecks and patches of repair as plain arrays, 256 px, with its normal map; made once with the road materials): the edges lighter, the wheel tracks darker, three samples in thirty-seven a darker patch, the motorway a shade darker. The cracks are apart from it, in the alpha of the roads' own copy of the picture: the picture repeats every 2.4 units, so the shader (`roadmesh.js cracked`) shows only a share of its cells' cracks (`CRACK_SHARE`), picked by where they lie. Nothing is drawn beside it: the asphalt ends in a clean edge on the ground's own colour, with a skirt straight down where it stands over the ground (`drawSeg`, `drawNode`).

A segment's surface runs `LAP` in over the junction's asphalt at its ends, so no hairline shows between. The junction's asphalt of country roads and the motorway, the roundabouts' tops and the turning circles wear the same asphalt (`asphaltLook`: the picture in world space at the carriageway's scale, the carriageway's middle tone as vertex colour, normals from their own slope; `M.junction`, `M.ringTop`), and the gravel's blend into a paved junction (`M.approach`) blends into that picture; a street's (`gata`) junction keeps its own.

The carriageway's material is a `paved` one (roadsnow cells, the wet roads' shine, lot clipping), so its meshes get the snow's `snowCell` attribute like the rest. The motorway's lane dashes and median (two white lines round a strip of grass) are painted lines; gravel roads, cobbled streets and city streets (`grus`, `sten`, `gata`) keep their own surfaces (gravel, cobbles, kerbs and parked cars).

A gravel road has no wheel tracks in its picture (`gravel.js`), which would not follow both ways at a junction, and its sides fade out over `DIRT_FADE` by the vertex attribute `soft` (`fading`: the material's opacity, no depth written, drawn at `EDGE_ORDER`); a gravel junction's corners likewise (`dirtEdge`), and its free end. The small roads do the same (`lanemesh.js`), run `TUCK` in under the road they meet, and an asphalt road's asphalt fades out over the first `FEATHER` of a dirt lane that leaves it (`lanes.js feather`). `tests/roadsurface.test.js` builds it headless. Under the road and that see-through edge lies an opaque bank (`roadsurface.js dirtBank`) in the ground's own picture (`terrain.js groundLike`), close under the gravel where that stands clear of the ground and down into the ground from there: without it the road stood in the air, seen from low down.

An asphalt road's sides go down into the ground in a skirt (`roadmesh.js`, `userData.lip`): along every segment and round every junction's corners, run on a little past a segment's ends (`lapped`) so that two meet. It is left out only across a mouth and where other asphalt really carries on beside the edge (`joins`).

## Ground under the roads (`src/world/roadfloor.js`)

The ground is shaped to the roads where it is made (`ground.js roadBeds`, `roadland.js groundOf`: under a road and `SHELF` out from its edge `ROAD_UP` under the surface, then eased back to the natural ground over `EASE` and `BANK` times the height, at most `REACH` out; where a road stands more than `BANKED` over the natural ground the ground is left alone and the road is on a bridge, `banked`; a dirt road's bank goes on up to `FILL`), but the terrain is drawn as a grid of points `q` apart (`lod.js`: 0.5 close by, 1, 2, 4, then 8 beyond 1000 units; coarser on low quality) with flat triangles between them, and a triangle a few units wide bridges over a road in a cutting, on a hillside or round a junction's corners, so the drawn ground rose through the asphalt.

The fix is one guarantee in one place, the terrain's sampling, not a repair of each stretch: the road layer (`roadmesh.js createRoadLayer`) keeps every surface it draws (the materials marked `userData.surface`: carriageway, gravel, cobbles, a street's asphalt, a junction's and a roundabout's top) on a floor of unit cells, 32 x 32 to a tile and only where a road is, each cell with the lowest height of the surface over it (`floorCells`: row by row, the triangle's plane at the cell's corners and its own corners in the cell).

`terrain.js sampleRegionHeights` passes the points' spacing to `yAt(x, z, q)`, and the game's `yAt` (`index.js floorY`, Lovisa's likewise) lowers each point to `UNDER` (0.1) under every cell within `q` of it each way, the square its triangles lie in: a triangle's height is a mix of its corners', each under every road surface the triangle reaches, so the ground lies under every road at every detail.

It only ever lowers, and only where the ground would show through a road. A piece is laid on the floor when the terrain first asks about a tile its box reaches (`createRoadFloor`: lazy, so startup pays only for what is near the camera), and laid again or taken off as the road layer redraws it (the road tool, `update`) or a street is shown or hidden (`setVisible`). `L.height` itself is unchanged: things placed on the ground keep its heights.

Borgå's lots and their ways in have a floor of the same kind (`lotsUnder` in `index.js`, from what `cityaprons.js` draws),
so a neighbour's higher ground never comes up through a lot at a coarser spacing.

`tests/roadfloor.test.js` checks every surface triangle on the main map against the terrain at every spacing, and that without the floor the far terrain poked through in over a thousand places.

The player's car stands on what is drawn, not on the road's line: a gravel road's humps and crown (`roadmesh.js haxBump`) reach .3 over it, a small road lies `LIFT` over the ground, and the ground is flat triangles. The same floor keeps its pieces' triangles by cell, a tile at a time as it is asked about, and `floor.top(x, z, max)` gives the surface's height at a point (`lanemesh.js top` the small roads', `terrain.js drawnAt` the ground's). `walk.js createSurface({ drawn })` puts them together as `wheel(x, z, top)`; `at` is still the smooth line, for walking, the camera and the way ahead. `settle` samples `wheel` under the four wheels and beside the car's middle (the belly stays clear of a crest), the body follows on stiff springs, and each wheel is put on the ground in its arch within `TRAVEL` (`car.ride`, `playercar.js rideWheels`), so small bumps are taken by the wheels. The E18 to Lovisa is flat asphalt and keeps to its line. `tests/wheels.test.js`.

## Road heights and junction corners (`src/world/junctiongrade.js`, `roadgeom.js CURB`)

The map's roads come with the heights of the ground they were drawn on, so a road met another on a hillside at 15 % and more, and a slip road climbed from the motorway to a bridge's end in a kink of over 30 % beside its flat merge lane; the junction's asphalt (a fan from its middle to each road's end row) tilted and creased between them. `levelJunctions(N)` grades every road but the motorway before the network is read into streets (`roads.js buildRoads`, `scripts/lib/mainmap.js`), between the points it must keep: its two ends (the nodes' heights), a merge lane's rows (`p[3]`) and any point within a road's width of where it crosses over or under another (found on the heights as they came: a bridge, an underpass).

Between two such points it may slope no more than `FLAT` (1.5 %) across a junction's platform (`platformOf`: past where its asphalt ends on the furthest road, estimated from the angles between them and their kerb corners, or a roundabout's ring and flares) and `STEEP` (8 %) elsewhere: a rate limit run forward then back, so a road keeps its own heights wherever they are gentler.

Where the two points are further apart in height than those limits allow (the E18's slip roads: 4.5 to 5 up in the 20 to 30 between their merge lane and the bridge road), the climb is spread over the stretch in proportion to the limits, and evenly once it needs three times what they allow, which keeps the steepest slope as low as it can be. Where a limit set in, the bend is eased over 4 units either way (`soften`), and points are put in every 2 units near a junction so the platform's edge bends the road.

Where a ramp leaves an ordinary road, `rampMouths` keeps it no more than `MOUTH` (0.35) under that road's height while the two lie side by side, and spreads what that moved it by evenly over the way on to its lane or the next road it crosses: at the bridges on Nestevägen and Sköldviksvägen the road climbs there while the ramp's own grade already dropped, a step of 2.5 in the asphalt between them. Those two bridges were lowered by up to about 1.1 too, still 5.4 over the motorway for the tallest trucks (`lift` edits in `mapedits.json`), and their six ramps' lanes start 15 further along the motorway (`ramp` edits there), so the ramps have the length to come down at no more than 17 %.

Every road's heights are then evened out along it (`even`, over `EVEN` units). It runs once on loading, about 50 ms on the main map. The kerb corners (`roadgeom.js nodeShape` and `throughShape`) reach `CURB` along the roads they join (7 on country roads and ramps, 8 on the motorway, 5 on gravel and streets, 4 on cobbles: the widest of the two; `RAMP_CURB`, 1, where a ramp meets an ordinary road, each corner where the edges meet on its own side and the kerb along the ramp's edge from there, `edgeFrom`), so a truck keeps to the asphalt round them; the road's edge line goes on across a side road's mouth as a broken line (`roadmesh.js drawSeg`, `mouthDashes`: counted out from the junction's node, so the segments it crosses share one even line).

Where a slip road leaves at a slant and curves away, its edge meets the through road's further out than its first direction says, so `throughShape` moves the corner's start out along the through road until the two edges meet behind it: the kerb no longer hooks back across the slip road's lane (K247, K248). Every kerb corner is a cubic drawn in `CORNER_STEPS` (16) steps, its first control point on the edge it leaves as that edge runs there and its second on the edge it runs into, so it leaves the one and joins the other along them, never at an angle: at the edges' meeting point's distance where they meet behind both ends, at least 0.4 of the span so it turns evenly, no further back than the other end lies, and none where the other end lies ahead along the edge (a wedge's nose), where any would hook back.

A quadratic with its one control point pulled back to keep off a slip road, or left where the edges did not meet, put a cusp at one end, and the grass reached in round it to the lane line (K238, K196). Each side of an arm's corner goes round onto the through segment that runs away from the arm on that side. Where the through segment is short and ends at a mere joint in the road (a plain node with no other road), the corner runs on along the next segment (`lineOf`), so it is not cut short into a sharp turn (K248), and that segment's edge line opens across the mouth too.

The ground is shaped to every junction as it is to a roundabout's ring: a level bed at the junction's height out to its platform (`roadland.js platformsOf`, not one on a bridge or at the motorway), so the land between its roads no longer stands over the corners' asphalt or falls away beside it. The carriageway's picture is laid by the world's x and z, as a junction's and a ring's are, so its flecks and cracks run on across the seam; and its tones (lighter edges, darker wheel tracks, patches of repair) even out to the junction's own over `BLEND` (6) towards an end that meets one and beside an opening onto its asphalt (`roadsurface.js`), so no lighter or darker block shows where the two meet.

What drives or walks on a car park stands on its asphalt as drawn: `lotfloor.js` finds the meshes with a lot's material (`kit.js isLotAsphalt`) in the scene, every 1.5 s while it is asked, and lays them on a floor like the roads' (`walk.js createSurface`, `drawn.lots`). Bays' lines are laid in the lot's own mesh.

The car parks (Snigel's lot and apron, Kungsporten's, Biltema's: `kit.js asphaltLot`) take the same picture and tone on their asphalt-grey parts, given by `roadmesh.js` once it has made it (`setLotAsphalt`), their lines, kerbs and grass as they were. `tests/junctiongrade.test.js` grades small networks (a hill into a T, a road already gentle, a slip road too steep, a bridge over a road, the motorway left alone) and checks the main map: junctions with a road steeper than 12 % within 30 of them (93 before, 9 now, all slip roads), fills steeper than 10 % (40 before, 26 now), the kerb corners' radii (median 2.4 before, 4.9 now), kerb corners cutting more than 1 into a road they join (20 before, 6 now, shallow Y forks), corners turning more than 25° in one step (12 before, none now), corners leaving or joining a road at more than 30° (66 before, 19 now, the noses of wedges), the ground round a junction level with it (K238) and a truck's sides along every fleet route through a junction (within .75 of the asphalt, all but about 0.5 % of the way).

## Junction tools and road clearance (`junctionplot.js`, `junctiontune.js`, `roadclear.js`)

- **Kerb corners widen themselves:** `roadgeom.js nodeShape` builds each junction's kerb corners (cubic curves) and checks
  them (`bends`: the tightest radius and kink along each). Where one is tighter than `TIGHT`, the junction is built again
  with its corners reaching further round (`WIDEN`: up to 1.8×), per arm of a through junction, and the best kept.
  `reachOf(nd, i)` scales a corner by its node's hand tuning (`nd.tune`: `round` for all, `corners[i]` for one).
- **Junction plot (`junctionplot.js`, `bun scripts/junctionplot.js K196|n242|x,z [radius] [out.svg]`, `--tight
  [limit]`):** an SVG of a junction from above (asphalt, kerb corners, tight ones in magenta) and the list of
  tight corners. The same plot is in the game: **Korsningsverktyg på kartan** in Utvecklarverktyg (`src/devtools/junctionedit.js`, developer
  mode) shows the selected junction, lets you change how far its corners reach (all, or one by one) and move
  it, live (`world.tuneJunction`), and lists the tight corners (`world.junctionTight`, Visa flies there). Spara writes
  the tuning to `src/world/junctiontune.json` through the dev server (`vite.config.js junctionSaver`, `/__junctions`);
  without it the panel shows the JSON to copy. ‹ › and a list go through every junction in K order
  (`junctiontune.js junctionList`, `world.junctionList`; `world.junction(nid)`), the view flown to each. It also has a
  page of its own, `map.html?dev&korsningar` (`=K66` opens that one; Korsningar in Utvecklarverktyg, with the asset editor, Fordonsredigerare, beside it):
  `main.js` opens the editor as a panel beside the map with the game's panels hidden (`body.jedpage`; on a phone
  the map on top). `junctiontune.js tuneNet` applies the file to the network as the import
  gives it, keyed by where each junction stood (`"x,z"`), before anything reads it; `moveNode` bends its roads along
  (eased over `EASE`, or at least 1.6 times the move; a node moved onto one of its own roads cuts that road there
  instead, `cutAt`, and points a long move would fold back over are dropped) and records where it stood in `nd.from`.
- **Map editor (Vägar and Hus in the junction editor, developer mode):** roads and houses changed with the mouse.
  `src/world/mapedit.js` (no DOM or three.js, tested in `tests/mapedit.test.js`) holds the edits and applies them:
  road edits `{op:'move', at, to}` (a node or road end, through `moveNode`), `{op:'point', at}` (a handle on a road,
  `N.points`), `{op:'bend', at, to}` (the road pulled at a spot, eased out to the nearest handles or road ends:
  `bendSeg`; with no handles over `max(BEND_MIN, BEND_K × the pull)`) and `{op:'corner', at, i, f}` (a kerb curve's
  reach, as `nd.tune.corners[i]`), and two written by hand in the file: `{op:'straight', at}` (the road laid straight
  between its ends) and `{op:'round', at, r}` (a bend where just two roads meet end to end: each cut `r` along and a
  curve through the old corner laid between, the node at its middle: `roundBend`); for junctions laid out anew,
  also by hand: `{op:'gone', at}` (a road taken away; a node left with just two roads of one street is welded into
  one), `{op:'merge', at, into}` (two junctions side by side made one), `{op:'join', at, end, to}` (an arm taken off a
  crowded junction and joined to another road at a junction of its own), `{op:'lay', at, pts}` (a stretch relaid as a
  smooth curve through points, `curveThrough`, with heights of its own where a point has a third number) and
  `{op:'ramp', at, from, pts, to}` (a motorway ramp built again, `roadgraph.js rampMerge`, over another road where its
  heights say so: K108), `{op:'even', at, to?}` (one even slope along a street between two places, or a ramp's whole way
  from its lane) and `{op:'fork', at}` (a road that ends in two ramps split into them, each from its own lane: Tjusterby's
  bridge); a `build` with `over: 1` crosses every road on a bridge; house edits `{at, to?, a?, gone?}` on the `hlist` rows; and edits
  of the small roads, `lanes`: `{at, gone}`, `{at, cut:[p, q]}`, `{at, pts}` or `{at, kind}` (`editLanes`, on `laneList`). A road's two side lines are
  its centreline offset by half its width, so they stay parallel: the road can be grabbed anywhere across its width
  (`halfOf`) and is pulled by its centreline. Edits are found by where things stand (`at`), in order.
  `src/world/mapedits.json` (`{ board: { roads, houses, lanes } }`) is applied at load, after `tuneNet` (`editNet`,
  `editHouses`), and by `scripts/lib/mainmap.js` too. `src/world/mapdrag.js` is the mouse side (capture-phase pointer events,
  a ghost of the road with both side lines or of the house's footprint while dragging, yellow rings on road handles
  and cyan on kerb curves near the pointer; Shift+click or Lägg till punkt adds a handle; in Hus the wheel or Q/E turns
  a house 15° and Delete removes it). `index.js` picks what is under the pointer (`mapPick`), applies a drop live (roads
  through `applyRoad`, as the road tool; houses redrawn with `buildHouses` and the trees and yards round them grown
  again, `green.free` keeping trees off where a house went) and keeps an undo per edit (Ångra, Ctrl+Z). Edits not yet
  saved are kept in the browser (`localStorage` `tjusterby-mapedits`, joined after the file's: `joinEdits`); Spara kartan
  writes them into the file through the dev server (`vite.config.js mapEditSaver`, `/__mapedits`), or shows the JSON.
  More kinds of road edit made with the mouse: `{op:'lift', at, dy}` (Höjd: a road or junction raised or lowered, eased
  out over `LIFT_K` times that; well over the ground it is drawn as a bridge; `last: true`: `lastRoads` does it after `levelJunctions` has graded the roads, which would even it out again) and `{op:'remove', at}` (Ta bort: the
  bulldozer's, done by `lateRoads` before `keepWhole`, so the vehicles drive the roads as edited).
  `{op:'angle', at, end, a}` turns a road where it ends (the orange handle out from the end, `index.js angleHandles`,
  `mapedit.js turnEnd`), eased back to its line further on; it catches on straight on and right angles to what it meets,
  and square to a house. A small road's is kept as its new points.
  Ny väg draws a new road click by click, a curve through the points (`mapdrag.js` mode `new`, `index.js planNew`,
  `buildNew`): `{op:'build', type, at, to, via}` through `roadgraph.js buildRoad`, joined to what it starts, ends or
  crosses at, by `lateRoads` too, as is every edit made with the mouse (`late: true`), on the network as it was drawn; an edit `editNet`
  finds nothing for (a lot's road, laid after it) is tried again there; a small road
  is a `lanes` edit `{at, add: true, kind, pts}`. A ramp is drawn the same way, from the motorway or to it: its lane
  beside the motorway comes first (`rampMerge`), then the curve through the points, on a bridge over whatever it crosses.
  `pts: true` puts a handle at each point, to shape it by after. Vägtyp makes a road another type (`{op:'type', at,
  type, all?}`, `all` for its whole street) or a small road another kind (`{at, kind}`); between the two it is taken away
  and laid again, one undo for both (`index.js changeType`). A ramp can be
  changed past its lane beside the motorway (`freeOf`), the motorway not at all. Small roads (`lanes`) are dragged, by
  an end to join it to a road, or taken away (`setLane`, `lanemesh.js redraw`). Every road edit is undone exactly
  (`netSnap`, `netDiff`, `putBack`). Edits kept from earlier visits stay in `local`, so the next one adds to them.
  What is drawn here may cross Östbanan only over one of its tunnels (`mapedit.js acrossRail`).
- **The editor's buildings** (`src/world/buildingedit.js`, tested in `tests/buildingedit.test.js`): Hus moves, turns, sizes
  (`s`, times as big) and removes everything that stands on the map, by the same `houses` list: Old Borgå's houses `{at, old:
  true, …}`, one-offs `{id, …}` (`sights.js SIGHTS`, the shops on their lots, the cathedral, and Biltema, Snigel,
  Kungsporten's row and the swim hall, whose roads and car parks follow at the next load) and new houses `{add: kind, at, a,
  s?, wall, roof}` put down with Nytt hus (`NEW_HOUSES`). These, and every building edit made in the browser, are made once
  the town is planned (`applyBuildings`), so they stand on the town as it was drawn when they were made. Live, `index.js`
  `setHouse` and `setOne` move them; a one-off on a lot has its way in to the road laid again (`cityaprons.js`).
- **Loose ends join:** a road drawn or dragged to end against another (its end within that one's width, `mapedit.js besideRoad`) is
  joined to it, at a roundabout from its edge (`fromRing`). Small roads can be laid in round stones too (Bullerstensväg).
- **The new Borgå's own edits:** `src/world/cityedits.json`, made on the map with the new Borgå on (`citydraft.js`; `?stad=0`: the old), applied to it as a browser's
  own; `bun scripts/takeedits.js text.json draft` adds a map check's text to it. Its districts are made by `bun scripts/citygen.js`
  (round the centre) and `bun scripts/citygen.js south` (Estbacka, Ernestas, Ölstens, Hammars, Haikko, Tolkis: `southplan.json`).
- **The editor kept quick:** the map check's page (`index.js mapStill`) has no traffic, clock or sound, and is drawn only
  while something changes (`wake`). The mouse is looked at once a frame (`mapdrag.js flush`). After an edit the road,
  house or lane itself is drawn at once; what stands round it (`growLater`, `GROW`) follows a step at a time, the forest
  last, once no edit has been made for a moment. Houses built again reuse their materials and blocks
  (`scenery.js buildHouses` `kept`) and the old meshes are disposed of.
- **Ramps are one lane wide** (`roadgraph.js TYPES.ramp.w`, 3.7), the ones in `public/map/*/roads.json` too.
- **Ramps drawn by hand:** a ramp may end on another ramp, which it slides into side by side the way that one's traffic The one drawn first runs through and the one joined to it is the side that merges, its mouth dashed: at Kungsporten the loop goes on to the E18 and the short ramp from Mannerheimleden joins it. Where the two lie side by side the joining one is laid level with the other (`junctiongrade.js rampSeams`).
  goes (`roadgraph.js joinRamp`); it has no merge lane of its own, and `streetNet` and `motorway.js` take it on through the
  other. What is drawn beneath a road with room under it stays on the ground (`env.under`, `HEADROOM`). Höjd lifts the
  motorway too (`mapedit.js liftMotorway`), its ramps' lanes with it.
- **What goes with a house:** its garage (`garages.js`), its fence, hedge, shed and apple trees (`yards.js`) are worked
  out from the houses, not stored. After every edit `index.js` `rehouse` plans the garages again (`townplan.js`
  `garagesNow`) and tells the yards the houses changed (`yardmesh.js` `houses()`), so the map looks at once as after a
  reload. What is drawn by lot goes by where the house first stood (`board.js` `lotOf`), so a moved house keeps it. A
  house taken away takes its own drive too (`drives.js` `drivesOf`), one undo for both. A garage keeps clear of the small
  roads except the one that leads up to its door.
- **The driveways out of town** are laid by `bun scripts/redrive.js` (writes `public/map/main/lanes.json`; run it after a
  new map import): small gravel roads straight out from the front door's steps, or the garage's door, then curved to the
  road. It removes those that lead to no building and leaves the ones edited by hand.
- **A map check's text taken in:** `bun scripts/takeedits.js text.json` puts the edits in `src/world/mapedits.json` (a
  house's or small road's many edits made one) and a stamp of the text in `src/world/taken.json`, by which the browser it
  came from drops the same edits and marks at the next load (`taken.js`).
- **Ground under houses and small roads:** `settle.js settleGround`, laid over the roads' ground: a level plot under
  each house, a bed smoothed along and level across each small road, eased back round them, nothing by a bigger road's
  edge. Kept up as houses, small roads and roads change (`beds` in `index.js`).
  A site with a height of its own (`level`: the restaurants' lots) is flat right across, and small roads come to its height.
- **Small roads' bridges:** `lanespans.js` (no three.js) finds where a small road crosses a brook (`spansOf`, up to
  `LONGEST` over the water) or the motorway at its level (`flyoversOf`: `CLEAR` over it, down at `SLOPE` to the ground or
  the next road; none where there is no room to come down, `STEEPEST`). `settle.js` leaves the ground under them be
  (`l.spans`) and `lanebridges.js` draws them: planks over a brook, over the motorway a slim concrete deck with a steel
  railing and thin columns. `deckY` is the height the road's own strip runs at there; `sync()` after a lane changed.
- **Wide dirt road into a small one:** `roadends.js thinEnds` marks the dead ends a small road meets (`node.thin`,
  `node.over`); the road narrows to it over its last `THIN` (`roadgraph.js widthAlong`) and fades out over the small road,
  which is drawn a little way in under it (`runUnder`). Small roads widen at their mouths (`lanes.js FLARE`).
- **Paved road into a small one:** the same for a country road (`vag`) a small road carries on from (`node.tar`): its rows
  narrow to the small road's mouth over its last `THIN_TAR` (`roadgeom.js segShape`), and the small road is drawn from
  its end in a curve (`runTo`), its first bit fading over the asphalt. Two small roads that meet end to end are each
  drawn on over the other's end, so they fade into each other (`drawnLanes`, the list `lanemesh.js` draws).
- **Traffic islands:** `islands.js` (DOM- and three-free) lists the kerbed islands in the widest junctions' mouths by
  hand (`ISLANDS`: junction, arm, how far out, how wide). `streetNet` hangs them on their roads
  (`net.graph.roads[id].isles`), and the lanes swing out round them (`laneBy`: `traffic.js stretch`, `infra.js` for the
  trucks and buses). `islandmesh.js` draws them with their junction (`roadmesh.js drawNode`).
  `tests/islands.test.js` checks that what drives there clears their kerbs.
- **A junction's asphalt** is a fan of triangles from its middle, or, where the middle does not see its whole outline,
  a fan as far as it sees and the rest cut into triangles (`roadgeom.js nodeTriangles`), for drawing and for the ground's lookups alike. Trees, fields
  and yards ask `onasphalt.js fillsOf` to keep off it: `L.roadD` doesn't cover a wide mouth's middle.
- **Map check (Kartgenomgång, `map.html?dev&karta`, or Kartgenomgång in Utvecklarverktyg):** the main map
  gone through by hand, `src/devtools/mapcheck.js`. `src/world/mapchunks.js` cuts it into squares of `CHUNK` units (tests:
  `tests/mapchunks.test.js`); each is shown from straight above with its edge drawn (`world.mapSquare`) and ticked off
  as fine or as having problems, with an overview to go anywhere. Problems are marked on the map (a pin, or a line drawn,
  with a note: `src/world/mapmarks.js`, `world.mapMarks`), or put right with the map editor's modes. All of it is kept in
  the browser (`tjusterby-kartgenomgang`; the edits as above) and copied out as one JSON text: `rutor` (each square's
  state), `problem` (number, square, junction and street near, points, note) and `ändringar` (the edits, to join to
  `mapedits.json`). The page shows the map without the player's roads, on a clear summer's day.
- **Junction pictures (`scripts/junctionshot.cjs`, needs the dev server):** the camera set straight over a junction
  (`world.shotAt`: north up, the side panel's cover cleared so the view isn't offset, nothing followed or flying,
  auto-follow off), and a picture saved only once frames have been drawn since (`world.drawn`), two in a row nearly
  match and the junction is in the middle (`world.shotCheck`). Two files: a clean one, and one with the junction plot
  drawn through the game's camera over it (`world.shotOverlay`, `plotSvg` with `proj`), so the render can be checked
  against the shapes. Don't set `world.paused` for pictures: it stops drawing too.
- **Edges cut at the asphalt:** what would lie on another road's or a junction's asphalt at the same height is cut away
  along its edge (`onasphalt.js`: `asphaltSet` of the junctions' fills and the roads' rows, `cutAway`; `roadmesh.js
  offAsphalt`, for a gravel junction's fading edge). Which side of a corner its asphalt lies on comes from that set
  (`asphaltSide`). A mouth's asphalt runs a little way in under the road it opens on (`roadgeom.js UNDER`), so no ground
  shows between them. `asphaltOn` (where small roads end) leaves out what lies past a junction's straight cut edge
  (`cutCorners`): `L.roadD` reaches past it, and a bridge overhead counts for nothing. The lots' asphalt counts as a road's
  there (`cityaprons.js tar`), so a small road goes over into a car park's way in as into a street.
- **A junction's level ground** reaches no further out than its roads stay near its height (`roadland.js levelOut`), so a
  road that slopes on through one keeps its bank.
- **The bus lines** (`buses.js LINES`): Borgå's own lines and numbers, each as far as the map goes, one bus a line in the order they are bought. A line leaves the map at a street's end (`edge`) or turns round on it (`at`): out to that point, and home with the way behind it barred, so the streets lead it round a block and it never turns in the road. 2H stops in Tjusterby's bays; `calls` are stops in the lane, with a shelter (`L.stops.kerbs`). The number is on the bus's displays (`P.no`). A line with no way past a road block for now keeps its old one (`shuttle reroute`).
- **The bus stop in Tjusterby:** the ground under its bays and shelters is level with the road (`fleet.js stopLevel`, laid over `dirtLevel`).
- **Bridges:** `roadmesh.js bridges` gives a road, ramps included, a deck, parapets and piers wherever it stands 1.4 or
  more over the ground (two such stretches close together are one). The deck is no wider than the road and the parapets
  stand outside it, open only where another road's asphalt lies on past them (a ramp's and the motorway's by their very
  edges, so the two parapets meet where they part); bits a few units long are left out, but not where the bridge runs on in
  the road's next piece. At a mouth it goes on between two samples (`lastShut`), or past the bridge's own end (`toMouth`), to
  meet the one round the junction's corner. Each is a `bar`: flat faces, closed
  ends, its top sloping down where the bridge meets the ground. The motorway's guard rails go on from where they stop.
  Round a raised junction's corners `cornerParapet` carries them on (`drawNode`), and the roads' own open at its mouths
  (`bridges`' `mouth`). Where a road or the railway under a bridge keeps the outermost pier's abutment from the hill the
  deck runs into, another abutment stands on the far side (`abutmentPast`, K108). A railway over the deck is not in the way.
- **A paved road that ends in dirt roads** has its white edge lines carried round the junction's corners, up to the dirt
  (`drawNode`'s `ending`, K119).
- **Kinks eased (`roadkinks.js`):** a road whose middle turns tighter than about half its width had its inner side line
  cross itself (Kulloviksvägen, Emsalövägen's bridge). `easeKinks` smooths just those stretches at load, after
  `clearOfMotorway` and again after `lateRoads` (`index.js`, `scripts/lib/mainmap.js`), and `followRoads` leads the small
  roads that ended there on to the road. The motorway, ramps and the player's own roads are left alone.
- **Kept clear of the motorway (`roadclear.js`):** run after `tuneNet` (`index.js`, `scripts/lib/mainmap.js`).
  `reroute` replaces stretches of the import that wind round for nothing with one curve (`REROUTES`: Karleby gårds
  väg's loop under the E18 at K100); `strandedLanes` are the lanes left without a road by it, left out, and the houses at
  them too (`townplan.js strandedHouse`). `clearOfMotorway` then moves each junction too near the motorway at its level
  out to `JUNCTION_GAP` from its asphalt (K105), and pushes each road running alongside it too close out to `GAP`, but
  not where it must cross the motorway soon after (`SWING`). Houses near a moved junction or pushed road step off it
  (`townplan.js offMovedRoads`). Traffic lights skip `junctions.js UNLIT`, named by where the import has them (K107,
  K105).
