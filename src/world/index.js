// The world (issue #136): the real place at about 1:6, so the roads, houses, trees and cars on it stand about six times
// as big as they would at true scale, built by scripts/worldmap.js into public/map/main/ (and Lovisa's board,
// lovisa.js). createWorld's API is what main.js calls.
import * as THREE from 'three/webgpu'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { pmremTexture } from 'three/tsl'
import { createWorldRenderer, inViewZ } from './material.js'
import { createBudget, mapSteps, stepsFor } from './budget.js'
import { walkMatrices, markCasters, CASTER_LAYER } from './scenewalk.js'
import { createTripDrive } from './tripdrive.js'
import { createRest } from './rest.js'
import { held, freeSteps } from './unload.js'
import { spread, finish, createBreather } from './slices.js'
import { ROAD_OUT, ROAD_IN } from './tripends.js'
import { tuneNet, keyOf, moveNode, movedPlaces, nodeAt, junctionList, evenNodes } from './junctiontune.js'
import { acrossRail, ANGLE_OUT, endHeading, turnEnd, turnsWith, editNetSteps, editHouses, editLanesSteps, lateRoadsSteps, lastRoads, joinEdits, applyRoadEdit, nodeNear, roadNear, laneNear, bendLane, halfOf, freeOf as openPart, reachIn, pointsOn, dropPoint, netSnap, netDiff, putBack, curveThrough, besideRoad } from './mapedit.js'
import { mapChunks, CHUNK } from './mapchunks.js'
import { createMapMarks } from './mapmarks.js'
import EDITS from './mapedits.json'
import CITY_EDITS from './cityedits.json'
import { clearOfMotorwaySteps, reroute, strandedLanes } from './roadclear.js'
import { easeKinks, followRoads } from './roadkinks.js'
import { nameNodes } from '../devtools/debuglog.js'
import { plotSvg, tightCorners } from './junctionplot.js'
import { bends, segShape } from './roadgeom.js'
import { setBoard, easeInOut } from './geo.js'
import { MAPS, project } from './scale.js'
import { ROAD_UP } from './ground.js'
import { loadBoard, paintEdited, roadSurface } from './board.js'
import { terrainSteps, groundLike } from './terrain.js'
import { createChunkPool } from './chunkpool.js'
import { createStream, STREAM_MS, MAP_MS } from './stream.js'
import { waterSteps, dressWaterSteps } from './water.js'
import { waterTime, waterSky, waterSun, waterGlow } from './watershader.js'
import { sunFlare } from './glints.js'
import { shoreLights, shipLights, waterEdge, buildWaterLights } from './waterlights.js'
import { buildRoadsSteps } from './roads.js'
import { groundOf, ringsOf, platformsOf } from './roadland.js'
import { islandsOf } from './roundabouts.js'
import { setRoadActions, actionsOf, replay, cloneNet, keepWhole, streetNet, nearestOn, pointAt, TYPES, motorwayAt, planRoad, snapAt, lenOf } from './roadgraph.js'
import { applyLive, createRoadTool, roadEnv as liveEnv } from './roadtool.js'
import { forestSteps, buildHouses, buildRocks } from './scenery.js'
import { createMapDrag } from './mapdrag.js'
import { planTownSteps, dirtClear } from './townplan.js'
import { SIGHTS, lotPads, lotBeds } from './sights.js'
import { plantChunk, houseGrid } from './forest.js'
import { createTrunks } from './trunks.js'
import { CHURCH_WALLS, churchSize, oldTownLanes } from './oldstreets.js'
import { HALL_TURN } from './bathentry.js'
import { laneList, laneIndex, squaresOf, KIND as LANE, KINDS as LANES } from './lanes.js'
import { buildLanesSteps } from './lanemesh.js'
import { asphaltOn, fillsOf } from './onasphalt.js'
import { createPlants } from './plants.js'
import { createYards } from './yardmesh.js'
import { growsAt, plantable, offWays, TUFT } from './plantplan.js'
import { standsGrid, siteShapes, placeCircles, rockShapes, baleShapes, rectAt, JETTY } from './stands.js'
import { createCrops } from './crops.js'
import { pressPlants } from './pressed.js'
import { MAP_CAP } from '../tycoon/caps.js'
import { tendedFields, onTended, paintField, inside as inField } from './cropplan.js'
import { createPlacedThings, modelOf } from './placedthings.js'
import { createPlacing } from './placing.js'
import { createPlaceTool } from './placetool.js'
import { KINDS, SPOTS } from '../tycoon/placed.js'
import { buildPlacesSteps, buildRefinerySteps, buildSigns, buildCones } from './places.js'
import { planRocks, placeSigns, onMarket, CATHEDRAL_HILL } from './props.js'
import { buildOldPorvooGroup } from '../assets/buildings/oldporvoo.js'
import { buildPorvooBridges } from '../assets/buildings/porvoobridges.js'
import { greenSite, growFree } from './refinerygreen.js'
import { YARD_UP } from './refinerypaving.js'
import { planRefinery, levelRefinery, closeRefineryRoad, clipLanes } from './refinery.js'
import { buildOverlay } from './overlay.js'
import { debugMode } from './debugmode.js'
import { KIND } from './paint.js'
import { levelPlot, visitPlot, onPlot, plotPoly, flatPlot, cutPlot, FLAT, PLOT } from './airport.js'
import { cutEnds, cutHammars, inHammars, HAMMARS_AT, HAMMARS_R } from './cuts.js'
import { layStationRoads } from './stationroads.js'
import { railway, placeStations, isStation, visitDrained } from './railway.js'
import { ALPHA } from '../map/style.js'
import { placeHamari, hamariAt, SCREEN_X, PIER_X } from './hamari.js'
import { useGamePlaces, fieldSteps } from './game.js'
import { buildSitesSteps } from './sites.js'
import { buildParticles } from './particles.js'
import { buildChimneySmoke } from './chimneys.js'
import { buildBalconySmokers } from './balconies.js'
import { smoker } from '../assets/people/smoker.js'
import { vehicleSteps } from './vehicles.js'
import { pickLights } from './junctions.js'
import { routeKit, dirtWorksSteps, railSteps } from './infra.js'
import { planner, smallStreets, byLimit } from './ways.js'
import { motorwayOf } from './motorway.js'
import { mapLimits, townAt, HEAVY, winterCap, KMH as UNITS } from './speeds.js'
import { faceStreets, gateTracks, placeDirtSteps, dirtLevel, stopLevel, pitPatch, fleetRoutesSteps, junctionRoutes } from './fleet.js'
import { createRoadblocks } from './protestplan.js'
import { createProtests } from './protest.js'
import { placeStop, busRoutesSteps } from './buses.js'
import { BAY, BILTEMA_LOT } from './land.js'
import { TIPS, HAULS, SNOW_TIPS, SNOW_PILES, GRAVEL_PITS, TIP_R, snowEnd, tipEnd, haulEnd } from './land.js'
import { clipToBoard } from './geo.js'
import { SITES, DC_SPOTS, TJ, oldAt, runwayLocal, fromRunway, sitePads, siteGround, snigelLevel, krepPads, rinkPads } from './land.js'
import { createKeys, keyStep, keyTyping } from './keys.js'
import { driveKey } from './m5drive.js'
import { createFirstPerson, meshFootprints } from './firstperson.js'
import { DEEP, rayGround } from './walk.js'
import { KUNGS_FRONT, KUNGS_STORES } from '../assets/buildings/kungsporten.js'
import { buildAirForest, buildBoats, buildCanoes, buildBeaches, buildGulls } from './nature.js'
import { buildTanker } from './tanker.js'
import { HULL } from './voyage.js'
import { ROUTE } from './voyage.js'
import { buildFishing } from './fishing.js'
import { FISH_SPOT } from './fishspot.js'
import { jettyModel } from '../assets/buildings/refinerysite.js'
import { seaSdf, harbour, fishSpot } from './sea.js'
import { levelPads, padsOf } from './level.js'
import { settleGround } from './settle.js'
import { createLaneBridges } from './lanebridges.js'
import { drivesOf } from './drives.js'
import { thinEnds, drawnLanes } from './roadends.js'
import { motorwayY } from './lanespans.js'
import { CITY, southOfOld, draftRoads, draftLanes, draftHouses, draftGround, draftHeight, lotSurface, draftPlaces, KUNGS_ROADS, KUNGS_ARMS, ASSA, KGUPI, BRUNN, xz, cityCorners, levelBrunn, oldTownStones, onTrack } from './citydraft.js'
import { cityScene } from './cityscene.js'
import { setYardGround } from '../assets/buildings/industry.js'
import { planAprons, drawApronsSteps } from './cityaprons.js'
import { createRoadFloor } from './roadfloor.js'
import { NEW_HOUSES, applyBuildings, houseOf, isLate, newHouse, resize as sizeBy, sizeOf, SMALLEST, BIGGEST } from './buildingedit.js'
import { homesteadPads, paintHomestead } from './homestead.js'
import { withPlayerHomeDrive, playerHomePads, paintPlayerHome, playerHomeSolids } from './playerhome.js'
import { createMouseLock } from './mouselock.js'
import { createZoom } from './zoom.js'
import { createYouMark } from './youmark.js'
import { buildPlayerHomeExterior } from '../assets/buildings/playerHomeExterior.js'
import { gateWays, gatesOf } from './gateways.js'
import { SPURS, haxPads, ringNear, layRingArm, layAllSteps, parksOn, onLots, tuckRingArms } from './lots.js'
import { createLotFloor } from './lotfloor.js'
import { kungsportenLot } from './towns.js'
import { buildFlood } from './flood.js'
import { KREPPELBY, AIR, SIGNS, MAP_SIGNS } from './data.js'
import { freeRect, viewWindow, easeCover, sameCover } from './view.js'
import { stepTod, starLapse, nightExposure, TIME_MODES, SEASONS, seasonAt, DAY_T, targetOf } from './daytime.js'
import { buildWinter, snowifyScene } from './winter.js'
import { buildSnowGlobe } from './snowglobe.js'
import { GLOBE_AT, GLOBE_TOP } from './globeplan.js'
import { buildListener } from './listen.js'
import { createTrafficEar, earReach } from './trafficear.js'
import { soundPlaces } from './soundplaces.js'
import { NIGHT_MATS, clipUnderLots, updateLotClips } from './kit.js'
import { windowMats, forgetWindows } from '../assets/buildings/house.js'
import { createWeather } from './weather.js'
import { precipitation } from './precipitation.js'
import { autumn, spring, wet as wetGround } from './seasons.js'
import { buildSky } from './sky.js'
import { mirrorSky } from './skymirror.js'
import { setParallax } from './parallax.js'
import { createCloudShade } from './cloudshade.js'
import { createUnseen } from './unseen.js'
import { createNightEvents } from './nightevents.js'
import { homeView, followNext, boughtToFollow, nearestIndex, followDirIndex, followStep, dragLetsGo, CLICK_SLIP, ARROW_DIRS, groundCamera, steadyZoom, CAM_CLEARANCE, snapShadow, heldPose, settleCamera } from './camera.js'
import { buildTable } from './table.js'
import { buildBales } from './towns.js'
import { showScenes, dropScenes } from '../entry.js'
import { buildTabletop } from './tabletop.js'
import { buildWatcher } from './watcher.js'
import { hindharForest, treesInSteps } from './watch.js'
import { wind, updateBreeze } from '../assets/nature/tree.js'

// where each project is built, for its beacon (api.project; read when asked, once the
// places are laid)
const PROJECT_AT = {
  p_lastbil: () => SITES.depot, p_kross: () => SITES.schakt, p_strom: () => SITES.strom, p_biltema: () => SITES.biltema, p_benkku: () => SITES.benkku, p_gupi: () => SITES.tele,
  p_damm: () => SITES.damm, p_haxvag: () => SITES.haxGarage, p_hockey: () => SITES.rink, p_varme: () => SITES.swim, p_station: () => SITES.station, p_buss: () => SITES.busA, p_press: () => TJ, p_turbo: () => TJ,
  p_googol: () => DC_SPOTS[0], p_marbella: () => SITES.townhall, p_styrelse: () => SITES.townhall, p_lobby: () => SITES.townhall, p_pendel: () => SITES.station,
  p_kiosk: () => SITES.station, p_arskort: () => SITES.station, p_ensilage: () => TJ, p_plog: () => SITES.depot, p_nattbuss: () => SITES.busSt,
  p_godstag: () => SITES.station, p_dubbel: () => SITES.station, p_snabb: () => SITES.station, p_bastu: () => SITES.townhall, p_kylning: () => DC_SPOTS[0],
  p_val: () => SITES.townhall, p_hk: () => KREPPELBY, p_krepst: () => SITES.krepSt,
  p_air0: () => [AIR.x, AIR.y], p_air1: () => [AIR.x, AIR.y], p_air2: () => [AIR.x, AIR.y], p_air3: () => [AIR.x, AIR.y + 63], p_air4: () => [AIR.x + 68, AIR.y + 60],
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// the gravel roads that are paved along with something the game builds (infra.pave): Haxvägen and Hax gård's road (p_haxvag), the road up
// past Kreppelby's headquarters, and the one to the airport
const PAVES = { hax: ['Haxvägen', 'Hax gård'], krep: ['v85'], air: ['Fallasvägen'] }
// how long (s) an airport stage takes to go up (sites.airLevel)
const AIR_ANIM = 6


export async function createWorld(container, hooks, opts = {}) {
  const reduce = !!opts.reduceMotion
  let curQuality = opts.quality === 'low' ? 'low' : 'high'
  const progress = opts.onProgress || (() => {})
  // (built while the player is at home: a little a frame, slices.js. opts.breathe: when to wait, and for how long. Else straight through)
  const breathe = opts.breathe ?? (() => null), rest = async () => { const wait = breathe(); if (wait) await wait }, run = steps => spread(steps, breathe)
  const board = 'main', S = MAPS[board]
  setBoard(S)
  // what the player has done to the roads (main.js S.roads, by board; roadgraph.js): the main map's under 'main', Lovisa's
  // under LOVISA_ROADS
  const ROAD_BOARD = board
  setRoadActions(opts.roads)
  const forceWebGL = Boolean(opts.forceWebGL) || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('webgl'))
  const { renderer, backend } = await createWorldRenderer({ antialias: curQuality === 'high', forceWebGL, preserveDrawingBuffer: !!opts.capture })
  // the frame budget (budget.js): when the frame rate stays low, the shadow map every second frame, the far cars looking
  // round themselves less often, then fewer pixels; given back when there is room. ?nobudget: none of it
  // (dynamicRes: whether it may lower the resolution)
  let dynamicRes = opts.dynamicRes !== false
  const newBudget = () => createBudget({ steps: stepsFor(mapSteps(curQuality), dynamicRes) })
  let budget = newBudget()
  // (capture: for a film, each frame drawn when it is asked for and whole: api.captureFrame, cinematics/game-intro/film/glide.js)
  const budgetOn = !opts.capture && !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('nobudget'))
  const pixelRatio = () => opts.capture ? 1 : Math.min(devicePixelRatio, curQuality === 'high' ? 2 : 1) * budget.settings.res
  renderer.setPixelRatio(pixelRatio())
  renderer.shadowMap.enabled = curQuality === 'high'
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const EXPOSURE = 1.05 // (by day; the night's lift: loop)
  renderer.toneMappingExposure = EXPOSURE
  renderer.domElement.className = 'gl3d'
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute('aria-label', '3D-karta över Tjusterby, Borgå och Sköldvik, förenklad. Dra för att panorera, högerklicka och dra för att vrida, scrolla för att zooma.')
  container.prepend(renderer.domElement)
  const el = renderer.domElement

  const scene = new THREE.Scene()
  // (its world matrices worked out once a frame, before it is drawn, passing by what is hidden and the static scenery:
  // scenewalk.js. The renderer's own walk would run for the frame and again for the shadow map)
  // (the scene itself never moves: with its matrix kept by hand, a frame does not mark everything under it as moved)
  scene.matrixWorldAutoUpdate = false; scene.matrixAutoUpdate = false
  const bg = new THREE.Color(0xa9c4d6)
  scene.background = bg
  scene.fog = new THREE.Fog(bg, 1500, 9000)
  // (the parts of the map not open yet, black from above: hooks.dark, story/regions.js darkness())
  const unseen = createUnseen(scene, hooks.dark)
  await rest()
  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new RoomEnvironment()
  // (the light from all round; what shines mirrors the sky itself: skymirror.js)
  scene.environment = pmrem.fromScene(envScene, .04).texture
  mirrorSky(scene, pmremTexture(scene.environment))
  setParallax(curQuality === 'high')
  envScene.dispose(); pmrem.dispose()
  scene.environmentIntensity = curQuality === 'high' ? .5 : 0

  const camera = new THREE.PerspectiveCamera(36, 1, .5, 20000)
  const controls = steadyZoom(new MapControls(camera, el))
  controls.enableDamping = true
  controls.dampingFactor = .09
  controls.minDistance = 8
  controls.maxDistance = 6500
  controls.maxPolarAngle = 1.51
  controls.minPolarAngle = .1
  controls.zoomToCursor = true
  controls.zoomSpeed = 1.2

  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5d6b3a, .9)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff4e0, 3)
  sun.castShadow = curQuality === 'high'
  // (drawn when the frame asks for it: every frame, or every second one on a tight budget, and whenever the shadow's
  // frame moves: the frame loop sets needsUpdate)
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(4096, 4096)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .4
  // (on the main map the shadow camera sees only the casters' layer, which the matrix walk keeps: scenewalk.js. Lovisa's
  // scene is walked by three, its casters unmarked, so there it sees everything, as three's own shadow camera does)
  const shadowLayers = () => sun.shadow.camera.layers.set(CASTER_LAYER)
  scene.add(sun, sun.target)
  const cloudShade = createCloudShade(sun)
  const sunDir = new THREE.Vector3(.45, .78, .44).normalize()

  const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
  progress('Läser kartan…', .06)
  await paint()
  const B = await loadBoard(board, (n, tot) => progress('Läser kartan…', .06 + (n / tot) * .24), { breathe: rest, edited: true }), { meta, N, hlist, places, ground0, G, idx, cv } = B
  // (the junctions tuned in the junction editor: their corners and where they stand, before anything reads the roads)
  tuneNet(N, board)
  // (and the map editor's: roads dragged and houses moved by hand, mapedit.js; the file's, then those kept in the
  // browser since, opts.mapEdits, main.js)
  // (the buildings of the browser's own edits, and of the file's what stands apart from the map's houses, wait until the
  // town is planned: buildingedit.js)
  const ownEdits = (CITY && board === 'main' ? joinEdits(CITY_EDITS, opts.mapEdits) : opts.mapEdits)?.[board] ?? {}, noHouses = { [board]: { roads: ownEdits.roads ?? [], houses: [], lanes: CITY ? [] : ownEdits.lanes ?? [] } }
  const mapEdits = joinEdits(CITY && board === 'main' ? joinEdits(EDITS, { main: { roads: draftRoads, houses: [], lanes: [] } }) : EDITS, noHouses)
  const missedRoads = await run(editNetSteps(N, board, mapEdits)), missedEdits = []
  await rest()
  const lateBuildings = [...(mapEdits[board]?.houses ?? []).filter(isLate), ...editHouses(hlist, board, mapEdits), ...(ownEdits.houses ?? [])]
  // where the edits leave each one-off: { id: { x, z, a, gone } }
  const moves = {}
  for (const e of lateBuildings) if (e.id) { const m = moves[e.id] ??= {}; if (e.gone) m.gone = true; if (e.to) [m.x, m.z] = e.to; if (Number.isFinite(e.a)) m.a = e.a }
  for (const [id, B] of [['assa', ASSA], ['kgupi', KGUPI]]) { const m = moves[id]; if (m?.x != null) B.at = [m.x, m.z]; if (m?.a != null) B.a = m.a }
  // (a road that loops round for nothing straightened, and the roads that run alongside the motorway too close kept clear
  // of it, roadclear.js)
  await rest()
  const rerouted = reroute(N)
  await run(clearOfMotorwaySteps(N))
  // (and the kinks too tight for a road's width eased, roadkinks.js)
  await rest()
  const eased = easeKinks(N)
  // the small roads to and between the houses (lanes.js), less those the straightened roads left without one
  const allLanes = laneList(B.lanes)
  const lateLanes = await run(editLanesSteps(allLanes, board, mapEdits))
  if (!CITY) missedEdits.push(...lateLanes)
  await rest()
  followRoads(allLanes, eased)
  if (CITY) {
    globalThis.__southOfOld = southOfOld
    allLanes.splice(0, allLanes.length, ...draftLanes(allLanes))
    hlist.splice(0, hlist.length, ...draftHouses(hlist))
    draftGround(idx, G, KIND, B.wlev, meta.water, moves)
  }
  await rest()
  const stranded = strandedLanes(allLanes, rerouted)
  const lanes = oldTownLanes(allLanes.filter(l => !stranded.includes(l)), CATHEDRAL_HILL)
  if (CITY) missedEdits.push(...await run(editLanesSteps(lanes, board, { [board]: { lanes: [...lateLanes, ...(ownEdits.lanes ?? [])] } })))
  if (CITY === 'b') oldTownStones(lanes)
  progress('Målar marken…', .34)
  await paint()
  // Move Borgå cathedral onto the hill before grading its pad.
  if (places.sites?.cathedral) {
    places.sites.cathedral = [...CATHEDRAL_HILL]
    if (places.game?.cathedral) places.game.cathedral = [CATHEDRAL_HILL[0], CATHEDRAL_HILL[1]]
    if (places.rooms) places.rooms.cathedral = 25 * (globalThis.__church ?? 1)
    if (globalThis.__townhall) { places.game.townhall = [globalThis.__townhall.x, globalThis.__townhall.z]; if (places.rooms) places.rooms.townhall = 4 }
  }
  await rest()
  draftPlaces(places, SITES, SPURS)
  // (the places the roads are laid to, where the map editor has put them: their roads and car parks follow)
  for (const [id, key] of [['snigel', 'snigelFace'], ['biltema', 'biltemaA'], ['swim', 'swimA']]) {
    const m = moves[id]
    if (m?.x != null && places.game?.[id]) {
      // (Snigel's road, drawn by hand from the roundabout: bent along with it, or the straightest way that can be laid)
      const via = id === 'snigel' && SPURS[1].via, [dx, dz] = [m.x - places.game[id][0], m.z - places.game[id][1]]
      if (via) SPURS[1].vias = [0, 1, 2, 3].map(k => via.slice(0, via.length - k).map(([x, z], i) => [x + dx * i / (via.length - 1), z + dz * i / (via.length - 1)])).concat([via.slice(0, 1), []])
      places.game[id] = [m.x, m.z]
    }
    if (m?.a != null) { SITES[key] = m.a; if (id === 'biltema') globalThis.__biltemaA = m.a; if (id === 'snigel') globalThis.__snigelA = m.a }
  }
  if (moves.kungsporten && places.sites?.kungsporten) { const p = places.sites.kungsporten, m = moves.kungsporten; places.sites.kungsporten = [m.x ?? p[0], m.z ?? p[1], m.a ?? p[2]] }
  // the game's places on this map, before anything is built on them
  placeHamari(places.game)
  placeStations(places.game)
  useGamePlaces(S, places.game ?? {})
  // (Kungsporten's car park turned with its stores, as the import placed them)
  if (places.sites?.kungsporten) SITES.kungsA = places.sites.kungsporten[2]
  if (globalThis.__biltemaA) { SITES.biltemaA = globalThis.__biltemaA; SITES.snigelFace = globalThis.__snigelA }
  // (Snäckviken's name over its snow globe, snowglobe.js)
  const globeAt = oldAt(...GLOBE_AT)
  places.labels = [...places.labels.filter(l => l[0] !== 'Snäckviken'), ['Snäckviken', ...globeAt, 'part', 'middle', GLOBE_TOP + 5]]
  // the airport's plot (airport.js): level, open and clear of streets, houses and water from the start, as on the board;
  // Sköldvik oil refinery (refinery.js): its footprints levelled to a graded industrial pad
  const refPlan = planRefinery({ holes: opts.fenceHoles })
  // (no lane or dirt track runs on across the refinery's paving)
  // (and the dirt road from the player's garage out to Tjusterbyvägen, playerhome.js)
  lanes.splice(0, lanes.length, ...withPlayerHomeDrive(clipLanes(lanes, refPlan), N))
  await rest()
  const plot = levelPlot(ground0), refLevel = levelRefinery(plot.height, refPlan)
  let natural = refLevel.height
  // (the streets across it stay until its earthworks start, then are cut off, cuts.js: each piece on the plot a street
  // of its own, as the board's Borgnäsvägen; and the ones Hammars' flood takes, where the board's road to the bar is)
  const hamC = HAMMARS_AT, hamR = HAMMARS_R, oldK = Math.hypot(oldAt(100, 0)[0] - oldAt(0, 0)[0], oldAt(100, 0)[1] - oldAt(0, 0)[1]) / 100
  // (Fallasvägen up to the plot stays: the road to the airport, its own cones by the plot until the car park is there)
  await rest()
  const { way: airWay, cut: plotCut } = cutPlot(N, (x, z) => plot.height(x, z) + ROAD_UP)
  const cuts = {
    plot: plotCut,
    flood: cutHammars(N),
  }
  const atAir = e => airWay.node && Math.hypot(e.x - airWay.node.x, e.z - airWay.node.z) < 2
  // (Hamnvägen ends at the refinery's gate: no car drives in, refinery.js)
  closeRefineryRoad(N, refLevel.refH + ROAD_UP)
  // Replace the brook with meadow on the airport plot.
  visitPlot(meta.water, .5, k => { B.wlev[k] = -32768 })
  visitPlot(G, 0, k => { idx[k] = KIND.meadow })
  // (and the ponds by a mouth of Östbanan's tunnels, railway.js)
  visitDrained(meta.water, .5, k => { B.wlev[k] = -32768 })
  visitDrained(G, 0, k => { if (idx[k] === KIND.water) idx[k] = KIND.scrub })
  // (the Tjusterby farmhouse's gravel lot, homestead.js, and the player's starting home lawn & driveway, playerhome.js)
  await rest()
  paintHomestead(idx, G, KIND.quarry)
  paintPlayerHome(idx, G, { meadow: KIND.meadow, gravel: KIND.quarry })
  // (the refinery's green ground, and the old industrial ground round it, meadow and forest)
  greenSite(idx, G, (x, z) => refPlan.onRefinery(x, z, 3))
  const { kindAt, water, wet, farm, waterY } = await paintEdited(B, rest)
  natural = draftHeight(natural, water)
  // Östbanan's bed in the ground, its stations' level places and the mounds over its tunnels' mouths (railway.js)
  await rest()
  const line = railway({ ground: natural, wetAt: water })
  natural = line.height(natural)

  // the board's car parks (lots.js): Snigel's and Hax's places fitted to the streets here (each lot clear of them, on
  // land, its road straight out to one), then each lot on a short road of its own, from its way in out to the street
  // (one by one: each fitted to the streets with the roads before it on them)
  // (the roads into the roundabouts run on under their rings first: lots.js tuckRingArms)
  await rest()
  if (CITY === 'b') for (const e of KUNGS_ROADS) if (!applyRoadEdit(N, e, { ground: natural, water, waterY })) console.error('kungsporten road not laid', e.to)
  if (CITY === 'b') { const rb = ringNear(N, [1373, 346]); for (const a of KUNGS_ARMS) if (!layRingArm(N, a, rb, { ground: natural, water, waterY })) console.error('arm not laid', a.name) }
  await rest()
  tuckRingArms(N)
  // (fitted first on a copy of the network: then the ground levelled under every place where it now stands, level.js,
  // and the lots' roads laid for real on that ground, the places left where they were fitted)
  const fitted = await run(layAllSteps(cloneNet(N), { rect: S, natural, water, game: places.game }))
  // (and the Tjusterby farmhouse's + player starting house's plots, homestead.js & playerhome.js)
  await rest()
  natural = levelPads(natural, [...padsOf(places.game, places.rooms).filter(p => !isStation(p.key)), ...homesteadPads(N, ROAD_UP), ...playerHomePads(N, ROAD_UP), ...haxPads(), ...krepPads(), ...rinkPads(), ...lotPads()], { water }).height
  // (Snigel's lot levelled where the lots put it, before its road is laid on the ground: land.js siteGround; at its
  // roundabout's height, so the infart runs level from the ring to the lot)
  const snigelY = snigelLevel(fitted, N)
  natural = siteGround(natural, snigelY)
  const laidLots = await run(layAllSteps(N, { rect: S, natural, water, game: places.game, again: fitted }))
  // (the ground levelled under Snigel's lot, where the lots put it: land.js sitePads)
  N.pads = [...sitePads(natural, snigelY), ...lotBeds(ROAD_UP)]
  const roadEnv = { ground: natural, water, waterY }, roadActs = actionsOf(ROAD_BOARD)
  // (the roads to Östbanan's stations, hidden until each stands: showRoad)
  const stationRoads = layStationRoads(N, line.stations, roadEnv)
  // (the map editor's roads taken away and built: the map's own from here on, so the vehicles drive those)
  missedEdits.push(...await run(lateRoadsSteps(N, board, mapEdits, roadEnv, missedRoads)))
  // (and the kinks those left)
  await rest()
  followRoads(lanes, easeKinks(N))
  if (CITY === 'b') { cityCorners(N, TYPES); levelBrunn(roadNear(N, xz(BRUNN, 20), halfOf)?.seg) }
  // (and the roads those moved at a roundabout level with its ring again)
  tuckRingArms(N)
  await rest()
  keepWhole(N)
  evenNodes(N)
  // the player's roads (roadtool.js) replayed on the network as the map has it, its car parks' roads on it
  await rest()
  const wholeNet = roadActs.length ? streetNet(N) : null, wholeWeight = wholeNet ? smallStreets(wholeNet.roads, N) : null
  replay(N, roadActs, roadEnv)
  // (the wide dirt roads that go over into a small road narrowed to it: roadends.js)
  await rest()
  thinEnds(N, lanes)
  progress('Lägger vägarna…', .48)
  await paint()
  const roads = await run(buildRoadsSteps(scene, N, { natural, water, wet, laneD: laneIndex(lanes).dist, graded: () => missedEdits.push(...lastRoads(N, board, mapEdits)) }))
  roads.setQuality(curQuality === 'low')
  const L = roads.L
  // (how far (x, z) is from the nearest small road's edge: nothing grows or is built on one)
  await rest()
  L.laneD = laneIndex(drawnLanes(N, lanes)).dist
  // the cut pieces' streets (cuts above), by their names
  for (const c of Object.values(cuts)) c.streets = L.roads.filter(r => c.names.includes(r.name)).map(r => r.id)
  const cutIds = new Set(Object.values(cuts).flatMap(c => c.streets))
  // the gravel road out to Hax (and Hax gård's own, lots.js), its potholes until p_haxvag paves it (vehicles.js)
  L.map.haxRoad = 'Haxvägen'
  // (what a road the player builds is planned in, roadtool.js roadEnv: the railway too, once it is laid)
  L.net.env = { ...roadEnv, rail: (x, z) => L.railD?.(x, z) ?? 99 }
  progress('Formar landskapet…', .62)
  await paint()
  // (the ground as drawn: Hammars' flood lowers it where the sea comes, groundY, once it is built below)
  let flood = null
  const drawnY = (x, z) => flood ? flood.groundY(x, z, L.height(x, z)) : L.height(x, z)
  const chunkPool = createChunkPool()
  // (the frame's time for what is built round the camera as it moves, shared: stream.js)
  const stream = createStream()
  // (the terrain's points kept under the roads round them, as far as its triangles reach: roadfloor.js)
  // (and under Borgå's lots and their ways in, lotsUnder: cityaprons.js)
  const lotsUnder = createRoadFloor()
  const floorY = (x, z, q) => Math.min(drawnY(x, z), roads.layer.floor.at(x, z, q), lotsUnder.at(x, z, q))
  const terrain = await run(terrainSteps(scene, { rect: S, tex: { image: cv, ...G }, yAt: floorY, low: curQuality === 'low', worker: chunkPool, stream, unseen: unseen.all }))
  groundLike(roads.layer.bank, terrain.texture, G)
  await rest()
  const rings = ringsOf(N)
  await run(waterSteps(scene, B.wlev, meta.water, terrain.water.material, S))
  // the old board's water on the sea and the lakes (water.js dressWater: by depth, foam, ripples, the sky, the ice): how
  // deep the water stands over the ground as drawn (the sea at 0, a lake or river at its own level; Hammars' flood
  // lowers the ground, and its depth is read again as it does)
  const waterLook = await run(dressWaterSteps(terrain.water.material, S, (x, z) => {
    const lev = waterY(x, z)
    if (ground0(x, z) - lev > 2 && !(flood && Math.hypot(x - hamC[0], z - hamC[1]) < hamR + 40)) return 0
    return lev - drawnY(x, z)
  }))
  const groundAt = (x, z) => Math.max(0, L.height(x, z))
  // Östbanan (railway.js): cut off at the map's edges, as the roads are
  const railLine = clipToBoard(line.line, 0)
  Object.assign(L, { railY: line.railY, railD: line.railD, tunnel: line.tunnel, tunnelAt: line.tunnel.at, tunnelDrop: line.tunnel.drop, inTunnel: line.tunnel.inside })
  L.map.railLine = railLine
  const underground = (x, z) => L.railD(x, z) === 99
  progress('Bygger husen…', .74)
  await paint()
  // the houses that stay and the game's own, and the places' ground (townplan.js)
  const { houses, oldPorvooHouses, garages, garagesNow, allHouses, siteList, freeOf, refSignA } = await run(planTownSteps({ places, hlist, water, L, laidLots, refPlan, globeAt, moved: movedPlaces(N), stranded }))
  // (each house on a level plot and each small road on a smooth bed, as the bigger roads have: settle.js; the ground is
  // drawn from L.height chunk by chunk later, so it shows)
  await rest()
  const fastAt = motorwayY(N)
  // the one-offs as the map editor takes them: the sights and shops, the cathedral, and the places with roads of their own
  // (road: their roads and car park follow when the map is loaded again; keep: not to be taken away; fixed: one size)
  const churchK = globalThis.__church ?? 1, church = places.sites?.cathedral && { id: 'cathedral', name: 'Borgå domkyrka', keep: true, x: places.sites.cathedral[0], z: places.sites.cathedral[1], a: places.sites.cathedral[2], ...churchSize(churchK) }
  const placeOf = (id, name, at, a, w, d) => at && { id, name, x: at[0], z: at[1], a, w, d, keep: true, fixed: true, road: true }
  const ones = [...SIGHTS, church, placeOf('biltema', 'Biltema', SITES.biltema, SITES.biltemaA, 30, 32), placeOf('snigel', 'Snigel', SITES.snigel, SITES.snigelFace, 64 * (SITES.snigelK ?? 1), 30 * (SITES.snigelK ?? 1)),
    placeOf('kungsporten', 'Kungsportens butiker', places.sites?.kungsporten, places.sites?.kungsporten?.[2], 41, 28), placeOf('swim', 'Borgå simhall', SITES.swim, SITES.swimA ?? HALL_TURN, 24 * (SITES.swimK ?? 1), 16 * (SITES.swimK ?? 1))].filter(Boolean)
  for (const h of oldPorvooHouses) h.old = true
  await rest()
  if (lateBuildings.length) {
    missedEdits.push(...applyBuildings({ houses, old: oldPorvooHouses, ones }, lateBuildings))
    SIGHTS.splice(0, SIGHTS.length, ...SIGHTS.filter(s => ones.includes(s)))
    for (const s of SIGHTS) if (s.edited) delete s.level
    if (church?.edited) { places.sites.cathedral = [church.x, church.z, church.a]; if (church.k) globalThis.__church = churchK * church.k }
    garages.splice(0, garages.length, ...garagesNow())
    allHouses.splice(0, allHouses.length, ...houses, ...oldPorvooHouses, ...garages)
  }
  await rest()
  const beds = settleGround(L.height, { roadD: L.roadD, wet, water: L.isWater, fast: fastAt })
  for (const h of [...allHouses, ...SIGHTS.filter(s => !s.yard)]) { beds.house(h); await rest() }
  for (const l of lanes) { beds.lane(l); await rest() }
  // what the player has put down (placedthings.js): its ground levelled before it is drawn, and nothing planted on it
  // (placed: that ground, and the houses moved in the map editor, below)
  const placed = new Set()
  let putNow = opts.things ?? []
  const puts = createPlacedThings(scene, { beds, kept: placed, grown: box => growLater(box), height: (x, z) => L.height(x, z), emit: { burst: (...a) => emit.burst(...a), add: e => emit.add(e), remove: e => emit.remove(e) }, snow: () => snowifyScene(scene) })
  puts.lay(putNow, true)
  L.height = L.groundY = beds.height
  let lotY = null, aprons = null, apronMesh = null, drives = null, underAprons = null, meltLots = null // (those that go under with Hammars, once its flood is built: below)
  // Borgå's lots and yards levelled over the ground h0, by the roads as they are now (N): the ground with them in it. Asked
  // again whenever the ground is made anew (a road edited: infra.refresh)
  const cityGround = (h0, N) => {
    if (CITY !== 'b') return h0
    lotY = lotSurface(Object.values(N.segs).flatMap(s => s.pts))
    // (and Kungsporten's car park, and Biltema's, kept clear of the banks of the streets and the slopes round the shops beside them)
    const lotOf = ([x0, z0], a, [u0, u1, v0, v1]) => { const c = Math.cos(a), n = Math.sin(a), y = h0(x0, z0); return { y, off: (x, z) => { const dx = x - x0, dz = z - z0, u = dx * c - dz * n, v = dx * n + dz * c; return Math.hypot(Math.max(0, u0 - u, u - u1), Math.max(0, v0 - v, v - v1)) } } }
    const [kx, kz, ka] = places.sites.kungsporten, kungs = lotOf([kx, kz], ka, [-23, 19.5, -14, 15.5]), flat = [kungs, lotOf(SITES.biltema, SITES.biltemaA, BILTEMA_LOT)]
    underAprons = (x, z) => { const y = lotY(x, z); return y != null ? y - .25 : kungs.off(x, z) === 0 ? Math.min(kungs.y, h0(x, z)) : h0(x, z) }
    layLots(N)
    return (x, z) => { let y = aprons.height(x, z); for (const l of flat) if (y > l.y) { const d = l.off(x, z) - 1; if (d < 4) y = Math.min(y, l.y + Math.max(0, d) * .5) } return y }
  }
  const drawLots = shown => finish(drawLotsSteps(shown))
  function* drawLotsSteps(shown) {
    apronMesh = yield* drawApronsSteps(scene, aprons)
    lotsUnder.set('lots', apronMesh.userData.floor)
    drives = {}
    for (const k of ['depot', 'krep']) { const g = yield* drawApronsSteps(scene, aprons, k); g.visible = shown.includes(k); drives[k] = g }
  }
  // the lots' heights and their ways in, by the roads and small roads as they are now; drawn again if they are drawn
  function layLots(N) {
    const now = L.height
    L.height = underAprons
    aprons = planAprons(L, N, lotY, places, lanes)
    L.height = now
    if (!apronMesh) return
    const on = Object.entries(drives).filter(([, g]) => g.visible).map(([k]) => k)
    for (const g of [apronMesh, ...Object.values(drives)]) { scene.remove(g); g.traverse(m => m.geometry?.dispose()) }
    drawLots(on)
    meltLots?.()
  }
  await rest()
  L.height = L.groundY = cityGround(L.height, N)
  // (the small roads, not drawn over the roads and roundabouts they run into)
  await rest()
  const laneBridges = createLaneBridges(lanes, { height: drawnY, fast: fastAt })
  scene.add(laneBridges.group)
  // (the lots' asphalt and their ways in as well as the roads', and the slim bridges' decks)
  const withLots = road => { const on = (x, z) => road(x, z) || !!aprons?.tar(x, z) || laneBridges.onDeck(x, z); on.paved = (x, z) => laneBridges.onDeck(x, z) || !!aprons?.tar(x, z, 4) || road.paved(x, z); on.deck = laneBridges.onDeck; return on }
  const laneMesh = await run(buildLanesSteps(scene, lanes, { height: (x, z) => laneBridges.deckY(x, z) ?? drawnY(x, z), asphalt: () => withLots(asphaltOn(L, rings)), drawn: list => drawnLanes(L.net.N, list) }))
  let oldMesh = null
  function drawOldHouses() {
    if (oldMesh) { scene.remove(oldMesh); oldMesh.traverse(o => o.geometry?.dispose()) }
    oldMesh = oldPorvooHouses.length ? buildOldPorvooGroup(oldPorvooHouses, L.height) : null
    if (oldMesh) scene.add(oldMesh)
  }
  await rest()
  drawOldHouses()
  // (the bridge lamps, for their streaks on the river)
  const bridgeLamps = []
  await rest()
  if (places.sites?.cathedral) {
    const pb = buildPorvooBridges(N, water)
    pb.traverse(o => { if (o.userData.lamps) bridgeLamps.push(...o.userData.lamps) })
    if (pb.children.length) scene.add(pb)
  }
  setYardGround(L.height)
  const landmarks = await run(buildPlacesSteps(scene, places, L.height, { manorAt: SITES.manor, lotTop: (x, z) => { const y = lotY?.(x, z); return y == null ? null : y - .05 } }))
  await rest()
  if (CITY) cityScene(scene, L.height, lotY, L.roadD, N, L.laneD)
  // (Kullo åkeri's way in apart: shown once the depot is there)
  if (aprons) await run(drawLotsSteps([]))
  // (the ground already drawn, made again where the lots level it)
  if (aprons) await run(terrain.refreshSteps([...aprons.list, ...aprons.yards].map(({ s }) => { const r = Math.hypot(s.w, s.d) / 2 + 22; return [s.x - r, s.z - r, s.x + r, s.z + r] })))
  await rest()
  let kungsLot = null
  // Kungsporten's car park before its stores (towns.js draws it on the board), its slab deep enough for the ground here
  if (places.sites?.kungsporten) {
    const [x, z, a] = places.sites.kungsporten, lot = kungsportenLot({ up: ROAD_UP, depth: 4 })
    lot.position.set(x, L.height(x, z), z); lot.rotation.y = a
    scene.add(lot)
    kungsLot = lot
  }
  const houseKept = {}
  await rest()
  let houseMesh = buildHouses(scene, houses, L.height, garages, houseKept)
  // the road signs: the E18's shields and the places' (props.js placeSigns, beside the roads where the board has them)
  // (and the small ones set by hand on this map: data.js MAP_SIGNS)
  await rest()
  const signs = [...placeSigns(SIGNS, L.roads, { at: oldAt, roadD: L.roadD, railD: L.railD, houses: allHouses }), ...MAP_SIGNS.map(([text, x, z, a, kind]) => ({ text, x, z, a, kind }))]
  buildSigns(scene, signs, L.height)
  await rest()
  // (putClear: what placing.js keeps off besides, the tips, tracks, signs and stops)
  let hg = freeOf([]), notHouses = null, green = null, putClear = null
  // (the Borgå draft: the shops' lots with their ways in, and the landing at Gamla bron's end in Gamla stan)
  const landing = CITY ? lanes.filter(l => l.old).flatMap(l => l.spans ?? []).map(s => [s.pts[0], s.pts.at(-1)].sort((a, b) => b[0] - a[0])[0]) : []
  const cityKept = (x, z, pad = 0) => !!aprons?.near(x, z, pad) || onTrack(x, z, pad) || landing.some(p => Math.hypot(p[0] + 2 - x, p[1] - 1.5 - z) < 5.5 + pad)
  // (what the lookups of houses and places miss, by its real outline: stands.js)
  // (boulders: the trees and the grass keep off them; baled: the grass off the hay bales)
  let stands = null
  const boulders = standsGrid(), baled = standsGrid()
  {
    const sg = houseGrid(siteList)
    L.houses = allHouses.map(o => [o.x, o.z, Math.hypot(o.w, o.d) / 2])
    L.nearSite = (x, z, pad = 0) => !sg.free(x, z, pad)
    L.keepOut = (x, z, pad = 0) => cityKept(x, z, pad) || onPlot(x, z, pad) || onLots(x, z, pad) || refPlan.onRefinery(x, z, pad) || onMarket(x, z, pad)
  }
  // the dump trucks' tips and haul tracks (fleet.js), on open ground off the streets; then the trees keep off them
  // (the trucks and buses keep to the main roads: ways.js smallStreets)
  // (and the background cars' trips weigh the streets the same: traffic.js)
  await rest()
  L.roadWeight = smallStreets(L.roads, N)
  // each street's speed limit (speeds.js), lower in town, on the map's streets and on the whole network the fleets may route over
  // (the car parks straight on to a street, by their ways in through its kerb, gateways.js: on the network before anything
  // plans on it)
  await rest()
  N.ways = gateWays(L.net, gatesOf(L.height)); L.net.addWays(N.ways)
  L.speedLimit = mapLimits(L.roads, N, wholeNet?.roads, townAt(allHouses))
  await rest()
  const fleetNet = L.net.cut.size && wholeNet ? wholeNet : L.net
  // (by time: each street's limit at the trucks' top speed, so a longer way on faster roads wins where it is quicker: byLimit)
  const fleetTime = byLimit(fleetNet.roads, L.speedLimit, HEAVY, fleetNet === wholeNet ? wholeWeight : L.roadWeight)
  await rest()
  const motorway = motorwayOf(fleetNet.roads), bars = [], ways = planner(fleetNet.graph, { weight: fleetTime.weight, rates: fleetTime.rates, ok: r => r.kind !== 'e18' && !cutIds.has(r.id), motorway, bars })
  faceStreets(ways)
  await run(placeDirtSteps(ways, dirtClear({ water, roadD: L.roadD, laneD: L.laneD, hg }), { line: railLine, railD: L.railD, station: SITES.station, onPlot: (x, z) => onPlot(x, z, 10) }, water))
  // (the tips', piles' and pits' patches levelled, so a truck stands level on them: fleet.js dirtLevel; the ground is
  // drawn from L.height chunk by chunk later, so it shows)
  await rest()
  L.dirtD = (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z))
  L.height = L.groundY = dirtLevel(L.height, L.dirtD, water)
  // the bus stop in Tjusterby (buses.js), its bays and shelters drawn by world/sites.js
  L.stops = {}
  { const st = placeStop(ways, new Map(fleetNet.roads.map(r => [r.id, r]))); if (st) L.stops.busA = st }
  // (the ground under it level with its road)
  L.height = L.groundY = stopLevel(L.height, L.stops.busA)
  // (and the small roads there on it)
  if (L.stops.busA) { const [x, z] = L.stops.busA.Q; laneMesh.refresh(x - 90, z - 90, x + 90, z + 90) }
  {
    const along = ([a, b], w) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + (b[0] - a[0]) * i / n, z: a[1] + (b[1] - a[1]) * i / n, w, d: w })) }
    const extra = [...Object.values(TIPS).flatMap(t => along(t, 9)), ...[...Object.values(SNOW_TIPS), ...Object.values(SNOW_PILES), ...Object.values(GRAVEL_PITS)].flatMap(t => along(t, 30)),
      // (and all of the round of earth at a tip's and a haul track's end: infra.js dirtWorks, up to 12 % out)
      ...[...Object.values(TIPS).map(tipEnd), ...Object.values(HAULS).map(haulEnd)].map(([x, z]) => ({ x, z, w: TIP_R * 1.12 * Math.SQRT2, d: TIP_R * 1.12 * Math.SQRT2 })),
      // (all of a pile's or pit's patch, however far to the side its heaps lie: fleet.js pitPatch)
      ...[...Object.values(SNOW_PILES).map(sp => [sp, false]), ...Object.values(GRAVEL_PITS).map(sp => [sp, true])].map(([sp, pit]) => { const q = pitPatch(sp, L.dirtD, water, pit); return { x: q.x, z: q.z, w: q.R * Math.SQRT2, d: q.R * Math.SQRT2 } }), ...Object.values(HAULS).flatMap(h => along(h, 9)), ...gateTracks(ways).flatMap(t => along(t, 8)),
      ...railLine.filter((p, i) => i % 3 === 0 && !underground(p[0], p[1])).map(p => ({ x: p[0], z: p[1], w: 19, d: 19 })),
      ...line.stations.map(q => ({ x: q.at[0], z: q.at[1], w: 84, d: 46 })), ...line.stations.map(q => ({ x: q.lotAt[0], z: q.lotAt[1], w: 38, d: 38 })),
      ...signs.map(s => s.kind.startsWith('small') ? { x: s.x, z: s.z, w: 4, d: 4 } : { x: s.x, z: s.z, w: 12, d: 12 }),
      ...(L.stops.busA ? Array.from({ length: 13 }, (_, k) => { const st = L.stops.busA, p = st.at((k - 6) * (BAY.L + BAY.T) / 6); return { x: p[0], z: p[1], w: (st.hw + BAY.W + 5) * 2, d: (st.hw + BAY.W + 5) * 2 } }) : [])]
    hg = freeOf(extra)
    // (for what grows: on the refinery's site and by its fence wherever it isn't paved)
    const open = freeOf(extra, true)
    stands = standsGrid(siteShapes(railLine))
    // (the trees keep off where a house was moved to in the map editor, and off what the player has put down: placed)
    const offPlaced = (x, z, r) => { for (const h of placed) if (Math.abs(h.x - x) < 40 && Math.hypot(h.x - x, h.z - z) < Math.hypot(h.w, h.d) / 2 + r) return false; return true }
    green = { free: (x, z, r) => offPlaced(x, z, r) && stands.free(x, z, r) && (refPlan.distToPlant(x, z) > 24 ? hg.free(x, z, r) : open.free(x, z, r) && growFree(x, z, r)) }
    // (the same without the houses, for what stands close up to them: the yards)
    notHouses = houseGrid(extra)
    putClear = houseGrid(extra.filter(s => !(s.w === 19 && s.d === 19)))
  }
  await rest()
  const overlay = buildOverlay(container, { map: { LABELS: places.labels }, height: groundAt, dark: (x, z) => unseen.at(x, z) })

  // ---------- what the game builds (sites.js, at the places on this map) ----------
  progress('Bygger platserna…', .86)
  await paint()
  // (the farm fields: where the hay bales lie and the tractors work)
  L.fields = await run(fieldSteps(S, { farm, ok: (x, z) => !water(x, z) && L.roadD(x, z) > 2 && L.laneD(x, z) > 1 && hg.free(x, z, 2) }))
  // (the ones the tractors work, cropplan.js: tilled on the ground's picture before it is first drawn)
  // (every field one could work, the nearest home first: the first few are tilled from the start, and those the player puts a tractor on, tend)
  L.workable = tendedFields(L.fields, TJ)
  L.tended = L.workable.slice(0, MAP_CAP.traktor)
  L.tendedBase = L.tended.length
  for (const t of putNow) if (t.kind === 'traktor' && !t.auto) { const q = L.workable.find(q => inField(q.f, t.x, t.z)); if (q && !L.tended.includes(q)) L.tended.push(q) }
  const till = ({ f }) => {
    const r = Math.ceil(Math.hypot(f.w, f.d) / 2) + 1, i = Math.floor(f.x - G.x0) - r, j = Math.floor(f.z - G.z0) - r, im = B.cx.getImageData(i, j, 2 * r, 2 * r)
    paintField(im.data, im.width, im.height, G.x0 + i, G.z0 + j, f)
    B.cx.putImageData(im, i, j)
  }
  L.tended.forEach(till)
  await rest()
  terrain.texture.needsUpdate = true
  L.airH = plot.airH
  // the road's surface (board.js)
  roadSurface(L)
  const e18Id = fleetNet.roads.filter(s => s.kind === 'e18').sort((a, b) => b.line.length - a.line.length)[0]?.id
  const streetOf = L.net.street
  L.net.street = id => streetOf(id === 'e18' ? e18Id : id)
  const emit = buildParticles(scene)
  emit.setQuality(curQuality)
  await rest()
  const chimneySmoke = buildChimneySmoke(emit, houseMesh.smokers)
  const balconySmokers = buildBalconySmokers(emit, houseMesh.balconies, i => {
    const figure = smoker(i)
    scene.add(figure)
    return figure
  })
  // Sköldvik oil refinery (refinery.js + places.js): full reworked plant, animated flare, stacks, workers and entrance sign
  const refinery = await run(buildRefinerySteps(scene, refPlan, L.height, emit, { sign: { at: SITES.refSign, a: refSignA } }))
  const rail = await run(railSteps(L, scene))
  // (the ground over its cuttings left open once it is built: world/infra.js attachTerrain, on the chunks' material)
  rail.attachTerrain({ material: terrain.material, parent: scene })
  // ---------- the traffic (world/vehicles.js, issue #141) ----------
  // the background cars on every street, the traffic lights at the big junctions (junctions.js pickLights); the fleets
  // that drive the game's routes (tankers, dump trucks, buses, trains) come with their own pieces (#142 to #144), so
  // they have none here yet and stand idle
  await rest()
  L.map.home = TJ
  // (the car parks on their roads, lots.js; the raggare's meetups in two of them)
  { const { parks, meets } = parksOn([...L.roads, ...N.ways], [...laidLots, ...N.ways.map(w => ({ ...w, end: w.line.at(-1) }))]); L.map.parks = parks; L.map.meets = meets }
  L.map.works ??= []
  await rest()
  L.map.lights = pickLights(L.net.graph, N, L.roads)
  L.map.carEvery = 360
  L.isWater = water
  // the player's trucks' routes along the streets (fleet.js), built with the board's route builder; the dirt roads
  // (each street's line carries its surface's height at every point, as the roads are drawn: the routes keep to it)
  const out = Object.fromEntries(fleetNet.roads.map(r => [r.id, clipToBoard(r.line, .2)]))
  const dirtG = new THREE.Group(); scene.add(dirtG)
  const dirt = await run(dirtWorksSteps(L, dirtG, HAULS, TIPS, [...Object.values(SNOW_TIPS).map(sp => [sp[0], snowEnd(sp)]), ...[...Object.values(SNOW_PILES).map(sp => [sp, false]), ...Object.values(GRAVEL_PITS).map(sp => [sp, true])].map(([sp, pit]) => [sp[0], tipEnd(sp), pitPatch(sp, L.dirtD, water, pit)])])), kit = routeKit(L, out)
  // the roads closed to traffic (traffic.js drives round them, vehicles.js fades out the cars on them), and a counter that
  // moves on each change (as world/infra.js has them)
  const closed = Object.assign(new Set(), { gen: 0 })
  const close = (id, on) => { if (on === closed.has(id)) return; if (on) closed.add(id); else closed.delete(id); closed.gen++ }
  // cones and a barrier across each cut road's way in (places.js buildCones), shown while it is cut
  // (their ways in as the streets are now: the map editor's late changes took some away)
  const cutLine = { edge: e => { const S = segShape(N, e.seg, L.net.shapes).S; return (e.end ? S.at(-1) : S[0]).row }, topAt: (x, z, y) => { const t = roads.layer.floor.top(x, z, y + 1); return t > y - 1.5 ? t : y } }
  await rest()
  for (const c of Object.values(cuts)) c.cones = buildCones(scene, cutEnds(N, c.ids).filter(e => !atAir(e)), cutLine)
  const airCones = buildCones(scene, cutEnds(N, cuts.plot.ids).filter(atAir), cutLine)
  const cutNow = {}, shownNow = {}
  const paved = {}
  const routes = { ...await run(fleetRoutesSteps(L, kit, ways)), ...await run(busRoutesSteps(L, kit, ways, L.stops.busA)) }
  const infra = {
    routes, closed,
    // (debug mode's summoned vehicles: ways through a junction from each arm to each other, fleet.js)
    junctionRoutes: node => junctionRoutes(L, kit, node, { P: ways }),
    // a cut (cuts: 'plot' or 'flood') on or off: its streets hidden and closed, its cones up
    cutRoad(which, on) {
      const c = cuts[which]
      if (!c || cutNow[which] === !!on) return
      cutNow[which] = !!on
      for (const id of c.streets) { roads.setVisible(id, !on); close(id, !!on) }
      c.cones.visible = !!on
    },
    // a street built and open, or not there yet and closed (Biltema's road before Biltema, the stations' before those)
    showRoad(id, on) {
      if (shownNow[id] === !!on || !L.roads.some(r => r.id === id)) return
      shownNow[id] = !!on
      roads.setBuilt(id, on)
      close(id, !on)
    },
    // the gravel roads the game paves: each of PAVES' streets a paved road while on[key], else as the map has it (once drawn, only the
    // ones that change are drawn again). Returns the segments changed
    pave(on) {
      const changed = []
      for (const [key, streets] of Object.entries(PAVES)) {
        if (!!paved[key] === !!on[key]) continue
        paved[key] = !!on[key]
        for (const seg of Object.values(L.net.N.segs)) {
          if (!streets.includes(seg.street)) continue
          if (paved[key] && seg.type === 'grus') { seg.type = 'vag'; seg.paved = true; changed.push(seg.id) }
          else if (!paved[key] && seg.paved) { seg.type = 'grus'; delete seg.paved; changed.push(seg.id) }
        }
      }
      if (changed.length) redrawSegs(changed)
      return changed
    },
    haulRoads: (done, working) => dirt.haulRoads(done, working), tips: grey => dirt.tips(grey),
    // the road tool changed the network (roadtool.js applyLive): its roads drawn again, and the ground shaped to the
    // streets as they are now (applyRoad draws the terrain and forest round the change again)
    refresh(change) {
      roads.refresh(change)
      const G = groundOf(L.roads, { natural, wet, rings: ringsOf(L.net.N), pads: [...(L.net.N?.pads ?? []), ...platformsOf(L.net.N, natural)] })
      beds.rebase(G.height, G.roadD); roadSurface(L)
      L.roadD = G.roadD; L.beds = G.beds
      L.height = L.groundY = stopLevel(dirtLevel(cityGround(beds.height, L.net.N), (x, z) => Math.min(G.roadD(x, z), L.laneD(x, z)), L.isWater), L.stops?.busA)
      // (and the airport's plot flat again, if it is)
      if (plotFlat) levelIt()
    },
  }
  // (the cars aren't drawn where the map is black)
  L.dark = unseen.black
  const vehicles = await run(vehicleSteps(L, scene, infra, rail, emit, {
    onTrip: (kind, pos) => { const t = hooks.tripText?.(kind); if (t) overlay.pop(pos, t) },
    // Ville's blind overtaking (the game's toll and the paper), and the raggare's meetups (the news)
    onVilleCrash: pos => hooks.onVilleCrash?.(pos),
    onMeet: place => hooks.onMeet?.(place),
  }))
  vehicles.stops = infra.routes.stops
  // the villagers who stand by the roads and block them (the game's villages, sync): where (protestplan.js), and the crowds
  const roadblocks = createRoadblocks({
    roads: L.net.graph.roads, routes, planner: ways, bars, vehicles, y: s => L.roadY(s.x, s.z, s.id), run: steps => spread(steps, createBreather(2)),
    remake: function* () { return { ...yield* fleetRoutesSteps(L, kit, ways), ...yield* busRoutesSteps(L, kit, ways, L.stops.busA) } },
    // (room for them on the verge: about level with the road, out of the water, off the railway and clear of the houses)
    ok: (x, z, q, r) => { const d = L.height(x, z) - L.roadY(q.x, q.z, r.id); return d > -1 && d < .8 && !L.isWater(x, z) && L.railD(x, z) > 15 && hg.free(x, z, 1) },
  })
  const protests = createProtests(scene, { ground: (x, z) => L.height(x, z), roadY: (x, z, id) => L.roadY(x, z, id), passing: vehicles.passing })
  const sites = await run(buildSitesSteps(L, scene, rail, emit, vehicles))
  // (trees stand a little nearer a small road than one of the game's)
  // (nothing grows on a junction's asphalt either: L.roadD is only the roads' own)
  const fills = fillsOf(L)
  const treeRoadD = (x, z) => fills.at(x, z) || cityKept(x, z, 2.6) ? 0 : Math.min(L.roadD(x, z), L.laneD(x, z) + 1.8)
  // the forest on the airport's plot (world/nature.js), felled by the first airport step (p_air0)
  // (only its trees on the plot: the outline given is the plot's own, a little inside it)
  const airPlot = { u0: -AIR.len / 2 - 10, u1: AIR.len / 2 + 10, v0: PLOT.v0 + 4, v1: PLOT.v1 - 4, local: runwayLocal, at: fromRunway }
  // (and none off it: what the board asks of the ground round the plot, this map leaves out)
  const offPlot = { haulD: () => 99, inField: () => false, keepOut: () => true, builtUp: () => false, nearSite: () => false, riverD: () => 99 }
  await rest()
  const airForest = buildAirForest(Object.assign(Object.create(L), offPlot), scene, airPlot, [plotPoly(airPlot)])
  let felling = null
  // (how far from the shore each point is, as the board's modules ask: L.sdf)
  await rest()
  L.sdf = seaSdf(water, S)
  // the harbour on this coast: the pier out from the shore where the board has it, the tanker alongside, and its way
  // out down the fjord as the board has it, on to beyond the south edge
  const port = harbour(L.sdf, oldAt(368, 548), ROUTE.slice(2).map(p => oldAt(...p)))
  if (port) stands.add(rectAt(port.pier.x, port.pier.z, port.pier.a, JETTY))
  // (the bathing beaches; none in Hammars, which the sea takes)
  const beaches = (places.beaches ?? []).filter(b => Math.hypot(b.x - hamC[0], b.z - hamC[1]) > hamR + 30)
  // boulders along the shores and in the woods (props.js planRocks), off the roads, fields and places, and out of Hammars
  // (the sea takes it); planned before the trees, which keep off them
  await rest()
  const rocks = planRocks(S, {
    sdf: L.sdf, roadD: L.roadD, railD: L.railD, field: farm,
    free: (x, z) => hg.free(x, z, 3) && L.laneD(x, z) > 2 && !L.keepOut(x, z, 3) && !L.nearSite(x, z, 3) && Math.hypot(x - hamC[0], z - hamC[1]) > hamR + 10 && beaches.every(b => Math.hypot(b.x - x, b.z - z) > b.half + 4),
  })
  boulders.add(...rockShapes(rocks))
  // (the trees in Hammars go down with it, and are gone once the sea is in; whole-map LOD 2 super-chunks pre-built for rect S)
  const localTrees = (ci, cj) => plantChunk(ci, cj, { kindAt, roadD: treeRoadD, water, houses: green, rect: S })
    .filter(t => boulders.free(t.x, t.z, .8) && !(flood?.done && flood.wet(t.x, t.z)) && !onTended(L.tended, t.x, t.z, 2))
  const forest = await run(forestSteps(scene, { yAt: drawnY, rect: S, low: curQuality === 'low', worker: chunkPool, stream, plant: localTrees, unseen: unseen.all }))
  // standing grass and grain round the camera (world/plants.js), off the roads, the railway and everything built; none
  // where Hammars has sunk. ?noplants: none at all (to measure what they cost)
  const plantHere = plantable({ G, idx, wet, sites: SITES, flooded: (x, z) => flood?.on && flood.wet(x, z) }), canPlant = (x, z) => plantHere(x, z) && !fills.at(x, z)
  const clearOfWays = offWays({ roadD: (x, z) => L.roadD(x, z), laneD: (x, z) => L.laneD(x, z), railD: (x, z) => L.railD(x, z), fill: (x, z) => fills.at(x, z) })
  // (a clump keeps its blades off everything: TUFT is how far they reach. Asked only as they are planted, when yards,
  // just below, is built)
  const byShelter = (x, z) => (L.stops?.kerbs ?? []).some(k => Math.hypot(k.x - x, k.z - z) < 5) || sites.tipDiggers.some(d => Math.hypot(d[0] - x, d[1] - z) < 5)
  const growFreely = (x, z) => clearOfWays(x, z) && !byShelter(x, z) && green.free(x, z, TUFT + .3) && (refPlan.inFence(x, z) || !L.keepOut(x, z, TUFT)) && boulders.free(x, z, TUFT) && baled.free(x, z, TUFT) && canPlant(x, z) && (yards?.clear(x, z, TUFT) ?? true)
  const noPlants = typeof location !== 'undefined' && new URLSearchParams(location.search).has('noplants')
  // (and the crops on the tractors' fields: crops.js)
  await rest()
  const crops = noPlants ? null : createCrops(scene, L.tended, { yAt: drawnY, low: curQuality === 'low', free: growFreely })
  const plants = noPlants ? null : createPlants(scene, {
    yAt: drawnY, low: curQuality === 'low', stream, crops,
    grows: (x, z) => { const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0); return i >= 0 && j >= 0 && i < G.w && j < G.h ? growsAt(idx[j * G.w + i]) : -1 },
    free: (x, z) => !onTended(L.tended, x, z) && growFreely(x, z),
  })
  // the hedges, fences, apple trees and sheds round the houses near the camera (world/yardmesh.js). ?noyards: none
  await rest()
  const yards = typeof location !== 'undefined' && new URLSearchParams(location.search).has('noyards') ? null : createYards(scene, {
    houses, all: allHouses, yAt: drawnY, low: curQuality === 'low', stream,
    juts: h => houseMesh.juts(h),
    free: (x, z) => clearOfWays(x, z, .5, 3) && notHouses.free(x, z, .5) && stands.free(x, z, .5) && boulders.free(x, z, .5) && !L.keepOut(x, z, 1) && !L.nearSite(x, z, .5) && canPlant(x, z),
  })
  function* sunkSteps([x0, z0, x1, z1], n) {
    const w = (x1 - x0) / n, d = (z1 - z0) / n
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { terrain.refresh(x0 + i * w, z0 + j * d, x0 + (i + 1) * w, z0 + (j + 1) * d); yield }
    for (const o of [forest, plants, yards, waterLook, laneMesh]) { o?.refresh(x0, z0, x1, z1); yield }
  }
  // Hammars sinks (world/flood.js), after everything else is built: it collects what stands there
  await rest()
  flood = buildFlood(L, scene, {
    groundCanvas: cv, groundTex: terrain.texture, texScale: 1, board: { x0: G.x0, z0: G.z0 }, emit, at: hamC, R: hamR, inside: inHammars,
    material: terrain.material, top: (x, z) => floorY(x, z, 2),
    // (soon: the same a square of the ground or one of the others a frame, while the lid hides it)
    chunks: { refresh: (...b) => finish(sunkSteps(b, 1)), soon: (...b) => spread(sunkSteps(b, 5), createBreather(1)) },
  })
  // (its roads go under with it: a copy of each, which the flood sinks, shown in place of the road while the sea is in)
  await rest()
  const sunkRoads = new THREE.Group()
  sunkRoads.visible = false
  scene.add(sunkRoads)
  { const g = roads.copyOf(cuts.flood.streets); sunkRoads.add(g); flood.add(g) }
  // the roads and their markings stop at a car park's edge and inside a roundabout's ring (kit.js clipUnderLots): every
  // material on them drawn with an offset. The baked squares share the road layer's materials, so a square baked again
  // later is clipped too
  roads.group.traverse(o => { if (o.material?.polygonOffset) clipUnderLots(o.material) })
  updateLotClips()
  // the airport's plot flat all over once its earthworks start (airport.js flatPlot: the cut streets' beds and the banks
  // under its dirt gone), the ground as it was again if they are undone; the terrain, forest, plants and lanes round it
  // drawn again
  let plotFlat = false, plotWas = null
  const levelIt = () => { plotWas = L.height; L.height = L.groundY = flatPlot(plotWas, L.airH, L.roadD) }
  function flattenPlot(on) {
    if (on === plotFlat) return
    plotFlat = on
    if (on) levelIt(); else if (plotWas) { L.height = L.groundY = plotWas; plotWas = null }
    const m = FLAT.out + FLAT.blend + 2, P = plotPoly(), xs = P.map(p => p[0]), zs = P.map(p => p[1])
    const box = [Math.min(...xs) - m, Math.min(...zs) - m, Math.max(...xs) + m, Math.max(...zs) + m]
    terrain.refresh(...box); forest.refresh(...box); plants?.refresh(...box); yards?.refresh(...box); laneMesh.refresh(...box)
  }
  // a change to some segments of the network (Haxvägen paved): drawn again, and the ground and forest round them
  function redrawSegs(ids) {
    infra.refresh({ changed: ids })
    const box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const id of ids) for (const p of L.net.N.segs[id]?.pts ?? []) { box[0] = Math.min(box[0], p[0] - 16); box[1] = Math.min(box[1], p[1] - 16); box[2] = Math.max(box[2], p[0] + 16); box[3] = Math.max(box[3], p[1] + 16) }
    if (box[0] < box[2]) { terrain.refresh(...box); forest.refresh(...box); plants?.refresh(...box); yards?.refresh(...box); laneMesh.refresh(...box) }
    snowifyScene(scene)
  }
  // (the bar, the sights there, the car parks' slabs)
  flood.add(sites.bar)
  for (const m of landmarks.sights) if (inHammars(m.position.x, m.position.z) > 0) flood.add(m)
  meltLots = () => {
    const lots = aprons ? [...aprons.list, ...aprons.yards].filter(o => inHammars(o.s.x, o.s.z) > 0) : []
    // (a lot, its kerbs and the way in at its front)
    if (lots.length) flood.melt(apronMesh, (x, z) => lots.some(({ s }) => { const dx = x - s.x, dz = z - s.z, u = dx * Math.cos(s.a) - dz * Math.sin(s.a), t = dx * Math.sin(s.a) + dz * Math.cos(s.a); return Math.abs(u) < s.w / 2 + 1 && t > -s.d / 2 - 1 && t < s.d / 2 + 10 }))
  }
  await rest()
  meltLots()
  // the hay bales on the fields nearest Tjusterby (world/towns.js), as far round as on the board
  const bales = buildBales(Object.assign(Object.create(L), { height: drawnY }), scene, { reach: 170 * oldK, taken: (x, z) => onTended(L.tended, x, z, 2) })
  baled.add(...baleShapes(bales.spots))
  // The player's starting house exterior ensemble in Tjusterby (separate open garage, fenced yard, greenhouse, swing, dog)
  await rest()
  const playerHomeExt = buildPlayerHomeExterior(scene, drawnY)
  // ---------- the board on its table (table.js), and what lies on it (world/tabletop.js) ----------
  // the dice, play money and spare houses beside the board
  await rest()
  const stand = buildTable(scene, drawnY, 'main')
  await rest()
  const tabletop = buildTabletop(Object.assign(Object.create(L), { height: drawnY }), scene, { table: stand.tableY })
  // some rare nights a man sits on a stool in the forest round Hindhår (world/watcher.js): in a gap between this map's
  // trees there (watch.js), facing the nearest road, out of the fields and villages
  const hindhar = hindharForest(S)
  const watchLand = Object.assign(Object.create(L), { height: drawnY, inField: (x, z) => farm(x, z), builtUp: (x, z) => !hg.free(x, z, 12) })
  await rest()
  const hindharMan = buildWatcher(watchLand, scene, await run(treesInSteps(hindhar, localTrees)), hindhar)
  // ---------- the sea (sea.js): the tanker at Sköldvik, the boats, the gulls and the fishing spot ----------
  await rest()
  let tanker = null, jetty = null
  if (port) {
    // (the jetty: its trestle, platform and marine loading arms, reaching to the ship while it lies at the berth)
    jetty = jettyModel()
    jetty.group.position.set(port.pier.x, 1, port.pier.z); jetty.group.rotation.y = port.pier.a
    scene.add(jetty.group)
    tanker = buildTanker(scene, emit, { berth: port.berth, route: port.route, turn: port.turn, k: oldK })
  }
  await rest()
  const beachDays = buildBeaches(L, scene, beaches, water)
  buildRocks(scene, rocks, L.height)
  // the fishing spot: in the bay east of the berth, a little out from the shore
  { const p = fishSpot(L.sdf, oldAt(FISH_SPOT.x, FISH_SPOT.z)); if (p) { FISH_SPOT.x = p[0]; FISH_SPOT.z = p[1] } }
  await rest()
  const fishing = buildFishing(L, scene)
  // Snäckviken's snow globe, in its bay
  await rest()
  const globe = buildSnowGlobe(scene, globeAt, { quality: curQuality, reduce })
  await rest()
  const boats = buildBoats(L, scene, { z0: oldAt(0, 200)[1], n: 16 })
  // canoes on the smaller lakes and rivers, off the roads and the railway, and out of Hammars (the sea takes it)
  await rest()
  const canoes = buildCanoes(L, scene, { water, waterY, free: (x, z) => L.roadD(x, z) > 3 && L.railD(x, z) > 3 && Math.hypot(x - hamC[0], z - hamC[1]) > hamR + 10 })
  const gulls = buildGulls(scene, oldAt, L.height)
  // the lights' streaks on the water at night (waterlights.js): the houses by the shore, the bridge lamps, Hammars'
  // screen, restaurant and pier, the refinery's flare and the tanker's lamps
  // (each fixed in the world, running (dx, dz) from where it starts)
  const hamLight = (x, z, color, w, len) => {
    const [wx, wz] = hamariAt(x, z), [sx, sz] = hamariAt(x, z + 1)
    return { x: wx, y: 0, z: wz, dx: sx - wx, dz: sz - wz, color, w, len }
  }
  // (the flares', each from the shore between it and the harbour)
  const flareLights = !port ? [] : refPlan.flares.flatMap(([fx, fz], flare) => {
    const l = Math.hypot(port.pier.x - fx, port.pier.z - fz) || 1, dx = (port.pier.x - fx) / l, dz = (port.pier.z - fz) / l
    const e = waterEdge(water, fx, fz, dx, dz, l + 60)
    return e ? [{ x: e.x, y: 0, z: e.z, dx, dz, color: 0xff8a2a, w: 4, len: 40, flare }] : []
  })
  const SHIP_LIGHTS = shipLights(HULL)
  await rest()
  const waterLights = [
    ...shoreLights([...houses, ...oldPorvooHouses], { water, waterY }),
    // (a bridge lamp's runs out from the deck on its own side)
    ...bridgeLamps.filter(([x, , z]) => water(x, z)).map(([x, , z, dx, dz]) => ({ x, y: waterY(x, z), z, dx, dz, color: 0xffcc76, w: 1, len: 10 })),
    hamLight(SCREEN_X, 11, 0xbfd4ff, 4, 18), hamLight(2, 7, 0xffb45a, 3, 15), hamLight(PIER_X, 24, 0xffd9a0, 1, 9),
    ...flareLights,
  ]
  const shipAt = waterLights.length, flareAt = shipAt - flareLights.length
  if (tanker) waterLights.push(...SHIP_LIGHTS.map(({ color }) => ({ x: 0, y: 0, z: 0, dx: 0, dz: 1, color, w: 1.4, len: 15 })))
  const streaks = buildWaterLights(waterLights, { depth: waterLook.depth, ripples: waterLook.ripples })
  scene.add(streaks.mesh)
  let shipX = NaN, shipZ = NaN, doused = false
  const flareLit = flareLights.map(() => -1)
  // (the lights move with the ship, and go out with the flare and under Hammars' flood)
  function tendStreaks() {
    if (tanker) {
      const s = tanker.ship, on = s.visible
      const x = on ? s.position.x : Infinity, z = on ? s.position.z : Infinity
      if (!(Math.abs(x - shipX) < .3 && Math.abs(z - shipZ) < .3) && !(x === shipX && z === shipZ)) {
        shipX = x; shipZ = z
        const c = Math.cos(s.rotation.y), sin = -Math.sin(s.rotation.y)
        for (let i = 0; i < SHIP_LIGHTS.length; i++) {
          const l = waterLights[shipAt + i]
          l.x = x + c * SHIP_LIGHTS[i].at; l.z = z + sin * SHIP_LIGHTS[i].at
          l.dx = -sin; l.dz = c
          streaks.set(shipAt + i, on ? l : null)
        }
      }
    }
    // (the flares burn in turn: the streak of the one that does, growing and shrinking with its flame)
    for (let i = 0; i < flareLights.length; i++) {
      const l = flareLights[i], lit = l.flare === refinery.burning.i ? Math.round(refinery.burning.flame * 20) / 20 : 0
      if (lit === flareLit[i]) continue
      flareLit[i] = lit
      streaks.set(flareAt + i, lit ? { ...l, w: l.w * lit, len: l.len * lit } : null)
    }
    const under = !!flood?.done
    if (under !== doused) {
      doused = under
      for (let i = 0; i < flareAt; i++) if (flood.wet(waterLights[i].x, waterLights[i].z)) streaks.set(i, under ? null : waterLights[i])
    }
  }

  let VW = 1, VH = 1, pxScale = 1, cover = { ...opts.cover }, coverTo = { ...opts.cover }, free = { x: 0, y: 0, w: 1, h: 1 }

  // ---------- the boards ----------
  // Lovisa (lovisa.js): built the first time the player goes there; where: the board on show, 'main' or 'lovisa'
  let lv = null, where = 'main'
  const here = () => where === 'lovisa' ? lv : null
  const groundHere = (x, z) => where === 'lovisa' ? lv.groundAt(x, z) : groundAt(x, z)

  // ---------- the camera ----------
  const view = (x, z, dist = 260, phi = .9, theta = 0) => ({ target: [x, groundHere(x, z), z], dist, phi, theta })
  function setView(v) {
    controls.target.set(...v.target)
    camera.position.setFromSpherical(new THREE.Spherical(v.dist, v.phi, v.theta)).add(controls.target)
    controls.update()
  }
  let fly = null, follow = null, cine = null, shooting = false
  // (a camera held for a picture, api.lookFrom: { eye, target }, or null)
  let heldCam = null
  function flyTo(v, dur = 1.8) {
    // (nothing to see there)
    if (unseen.at(v.target[0], v.target[2])) return
    if (reduce) { setView(v); return }
    follow = null
    const sph = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, controls.target))
    let dTheta = v.theta - sph.theta
    while (dTheta > Math.PI) dTheta -= Math.PI * 2
    while (dTheta < -Math.PI) dTheta += Math.PI * 2
    fly = { t: 0, dur, from: { target: controls.target.clone(), dist: sph.radius, phi: sph.phi, theta: sph.theta }, to: { target: new THREE.Vector3(...v.target), dist: v.dist, phi: v.phi, theta: sph.theta + dTheta } }
  }
  // Grabbing the map stops a flight; one on its way to a vehicle to follow goes on as following it.
  // The camera is locked onto what is followed (camera.js followStep): the right button or a finger turns the view round
  // it and the wheel or a pinch zooms straight at it, while a drag with the left button lets go of it (dragLetsGo, below)
  const folCam = { o: null, last: null }
  controls.addEventListener('start', () => {
    if (fly?.follow) startFollow(fly.follow)
    fly = null
  })
  const PAN_ONE = controls.touches.ONE
  function lockControls(on) {
    controls.touches.ONE = on ? THREE.TOUCH.ROTATE : PAN_ONE
    controls.zoomToCursor = !on
  }
  // ---------- following ----------
  // what can be followed: the player's vehicles (world/vehicles.js all, each an Object3D with userData.kind); the follow
  // chip's arrows go through their kinds in camera.js FOLLOW_ORDER
  const followable = vehicles.all
  // (in Lovisa its own: its vehicles and the freight train)
  // (and the boats on the water: the tanker, sailing and motor boats, canoes and the anglers' rowboats)
  const vessels = [tanker?.ship, ...boats.objects, ...canoes.objects, ...fishing.boats].filter(Boolean)
  const followNow = () => where === 'lovisa' ? lv.followable() : [...followable, ...vessels]
  let autoFollow = opts.autoFollow !== false
  // (afresh each time: where it was when last followed would jerk the view)
  function startFollow(o) { follow = o; fly = null; folCam.last = null; hooks.onFollow?.(o.userData.kind, o) }
  const _fp = new THREE.Vector3()
  function followTo(o, dist = 80) {
    if (!o?.parent || cine) return
    const sph = new THREE.Spherical().setFromVector3(_fp.subVectors(camera.position, controls.target))
    o.getWorldPosition(_fp)
    if (unseen.at(_fp.x, _fp.z)) return
    if (reduce) { setView(view(_fp.x, _fp.z, dist, .9, sph.theta)); startFollow(o); return }
    flyTo(view(_fp.x, _fp.z, dist, .9, sph.theta), 1.6)
    // (the chip changes at once, while the camera is on its way)
    if (fly) { fly.follow = o; hooks.onFollow?.(o.userData.kind, o) }
  }
  // an event: follow o, or (autoFollow off) fly to where it is
  function eventAt(o, dist = 90) {
    if (!o) return
    if (autoFollow) followTo(o, dist)
    else if (!reduce) flyTo(view(o.position.x, o.position.z, dist, .9, .3), 2)
  }
  function followCycle(dir) {
    const objs = followNow().filter(o => o.visible !== false && o.parent && !unseen.at(o.getWorldPosition(_fp).x, _fp.z))
    const cur = follow ?? fly?.follow
    const key = o => o.userData.kind === 'dumper' ? (o.userData.jokerit ? 'dumper-jok' : 'dumper-ifk') : o.userData.kind
    const o = followNext(objs.map(o => ({ o, kind: key(o), d: o.getWorldPosition(_fp).distanceToSquared(controls.target) })), cur ? key(cur) : null, dir)
    if (o) followTo(o, clamp(camera.position.distanceTo(controls.target), 60, 170))
  }
  // (the camera starts over Tjusterby)
  const tj = places.labels.find(l => l[0] === 'Tjusterby') ?? [0, (S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2]
  const home = (room = free) => { const v = homeView(tj[1], tj[2], room); return view(v.x, v.z, v.dist, v.phi, v.theta) }
  setView(home())

  // ---------- day, night and the seasons ----------
  // tod: .34 is midday, .85 midnight (world/daytime.js); timeMode: a fixed time or the cycle. opts.clock: { tod, year }, where
  // the cycles go on from (climate.js)
  let timeMode = TIME_MODES.includes(opts.time) ? opts.time : opts.night ? 'night' : 'cycle'
  let tod = opts.clock?.tod ?? targetOf(timeMode) ?? DAY_T, night = 0, winterK = 0
  let manualStart = null
  // a night cruise in Kreppelby makes it night until cruiseNight (seconds, performance clock), darker than most (deep)
  let cruiseNight = 0, deep = 0
  let seasonMode = SEASONS.includes(opts.season) ? opts.season : opts.winter ? 'winter' : 'cycle', yearT = opts.clock?.year ?? 0
  const clouds = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'clouds.webp')
  const deck = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'clouds-deck.webp')
  const moonMap = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'moon.webp')
  moonMap.colorSpace = THREE.SRGBColorSpace
  await rest()
  const sky = buildSky(scene, renderer, { hemi, sun, bg, clouds, deck, moonMap, quality: curQuality, air: { lift: .11 } })
  // (?bloodmoon, ?aurora and ?meteors hold a rare night on, to look at it)
  const asked = new URLSearchParams(location.search)
  const nightEvents = createNightEvents(Math.random, [['bloodmoon', 'blood'], ['aurora', 'aurora'], ['meteors', 'meteors']].filter(a => asked.has(a[0])).map(a => a[1]))
  let rare = nightEvents(0, 0)
  const auroraWater = new THREE.Color(0x1fae7c)
  const weather = createWeather(), air = new THREE.Group(), drawWeather = precipitation(air)
  // (the morning mist keeps off the game's places, Kullo åkeri's lot too: weather.js mistBanks)
  const mistClear = placeCircles(places.game, places.rooms)
  weather.setMode(opts.weather)
  scene.add(air)
  const surface = (x, z) => Math.max(waterY(x, z), drawnY(x, z))
  let season = seasonAt(seasonMode, yearT)
  spring.value = +(season === 'spring')
  autumn.value = +(season === 'autumn')
  const winter = buildWinter(scene, { water: terrain.water, boats: boats.objects, quality: curQuality, reduce, roads: true, renderer })
  winter.set(season === 'winter', true)
  winterK = +winter.on
  // (Borgå torg dresses for the season: market.js, marketplan.js)
  landmarks.marketObj.setSeason(season)
  function changeSeason() {
    const next = seasonAt(seasonMode, yearT)
    if (season === next) return
    season = next
    landmarks.marketObj.setSeason(next)
    winter.set(next === 'winter')
    lv?.winter.set(next === 'winter')
  }
  progress('Förbereder utsikten…', .95)
  await paint()
  snowifyScene(scene)
  // ---------- what the camera hears (world/listen.js) ----------
  await rest()
  const listen = (() => {
    // (the forest as points, from the ground picture: listen.js counts trees a cell; the trees themselves are planted
    // only round the camera)
    const trees = []
    for (let z = S.z0; z < S.z1; z += 6) for (let x = S.x0; x < S.x1; x += 6) if (kindAt(x, z) === ALPHA.forest) trees.push({ x, z })
    return buildListener({ sdf: (x, z) => natural(x, z) < 0 ? -1 : 1, farm, e18Line: L.e18Line }, trees, undefined, { houses: allHouses, heard: soundPlaces() })
  })(), trafficEar = createTrafficEar(), heardNow = []

  // ---------- the game's state on the map (main.js worldState) ----------
  const shown = {}, state = { dc: 0 }
  // (putting: something is being put down by hand right now: the camera stays where it is, the player is looking at it)
  let putting = false
  // the field at (x, z) tilled for a tractor put down there
  function tend(x, z) {
    const q = L.workable.find(q => inField(q.f, x, z))
    if (!q || L.tended.includes(q)) return
    L.tended.push(q); till(q); terrain.texture.needsUpdate = true; crops?.add(q)
    const r = Math.hypot(q.f.w, q.f.d) / 2 + 3
    growLater([q.f.x - r, q.f.z - r, q.f.x + r, q.f.z + r])
  }
  // (a flight the game asks for on the main map: none while the player is in Lovisa, as on the board's flyTo(…, 'main'))
  const flyMain = (v, dur) => { if (where === 'main') flyTo(v, dur) }
  const look = (x, z, dist = 210, phi = .88) => { if (!reduce) flyMain(view(x, z, dist, phi, 0), 2.2) }
  // Östbanan built: laid down the line over a few seconds (railAnim), then the trains run
  const railState = { rail: false, p: 0, station: false }
  const airState = { level: 0, cut: false, air: null }
  let railAnim = null
  const railMid = railLine[railLine.length >> 1]
  // the building sites' dirt roads and digs, there while the trucks work at them (infra.js haulsShown): seen to each second
  let bought = [], haulsAt = 0
  const working = id => vehicles.dumpers.atJob(infra.routes.jobs[id])
  const showHauls = () => infra.haulRoads(bought, working)
  // G.villages: [{ v, a, out, talk }] the ones angry enough to stand by the road (out: on it; talk: they have not been talked to)
  let upset = []
  function syncVillages(G) {
    const was = new Set(upset.filter(q => q.out).map(q => q.v.id))
    upset = (G.villages ?? []).map(q => ({ ...q, spot: roadblocks.spotOf(q.v) })).filter(q => q.spot)
    protests.set(upset)
    roadblocks.set(upset.filter(q => q.out).map(q => q.spot))
    overlay.moods(Object.fromEntries((G.villages ?? []).map(q => [q.v.n, q.out ? 2 : 1])))
    for (const q of upset) if (q.out && !was.has(q.v.id)) {
      overlay.label('block-' + q.v.id, 'Vägen blockerad', q.spot.x, q.spot.z, 'block')
      if (G.animate) sites.beacon(q.spot.x, q.spot.z, 0xff7a5c)
    }
    for (const id of was) if (!upset.some(q => q.out && q.v.id === id)) overlay.unlabel('block-' + id)
  }
  function sync(G) {
    if (G.rail && !railState.rail) {
      railState.rail = true
      if (G.animate && !reduce) { railAnim = { t: 0, dur: 7 }; flyMain(view(railMid[0], railMid[1], 900, .78, 0), 2.6) } else { railState.p = 1; rail.show(1) }
    }
    if (!G.rail) { railState.rail = false; railState.p = 0; railAnim = null }
    vehicles.trains.set(railState.p >= 1 ? G.tag : 0)
    vehicles.trains.setFreight(G.freight || 0)
    // (the trains' displays: east to Lovisa, or to Kotka once the fast train runs)
    vehicles.trains.setEast?.(G.snabb ? 'KOTKA' : 'LOVISA')
    if (G.station && !railState.station) overlay.label('station', 'Tjusterby C', SITES.station[0], SITES.station[1] + 14)
    if (!G.station) overlay.unlabel('station')
    railState.station = G.station
    // the airport, stage by stage: go and watch each one being built
    const lev = G.airLevel || 0
    if (lev !== airState.level && G.air !== 'done' && G.air !== 'building') {
      sites.airLevel(lev, G.animate && !reduce, AIR_ANIM)
      if (lev > airState.level && G.animate && !reduce) flyMain(view(AIR.x, AIR.y + 45, 330, .88, 0), 2.4)
    }
    airState.level = lev
    // the forest on the plot: felled tree by tree when the first step is bought, gone once the earthworks start
    if (G.airCut && !airState.cut) {
      if (G.animate && !reduce) { felling = 0; flyMain(view(AIR.x, AIR.y + 45, 300, .88, 0), 2.4) } else airForest.setCut(1)
    }
    if (!G.airCut) { felling = null; airForest.setCut(0) }
    airForest.hide(lev >= 1 || G.air === 'done')
    airState.cut = !!G.airCut
    if (G.air === 'done' && airState.air !== 'done') { sites.setAirport(2); vehicles.plane.show(true); overlay.label('air', 'Helsingfors-Tjusterby flygplats', AIR.x, AIR.y + 63, 'big') }
    if (!G.air && airState.air) { sites.setAirport(0); vehicles.plane.show(false) }
    if (!G.air) overlay.unlabel('air')
    airState.air = G.air
    // the sea rises in Hammars; the first time, the camera goes to have a look
    // (and the road into it cut off at the streets that stay, its own going down with it)
    infra.cutRoad('flood', !!G.flood)
    sunkRoads.visible = !!G.flood
    if (drives) { drives.depot.visible = !!G.depot; drives.krep.visible = !!G.hq }
    if (!!G.flood !== flood.on) {
      flood.set(G.flood, !G.animate || reduce)
      if (G.flood && G.animate && !reduce) flyMain(view(hamC[0], hamC[1] + 6, 520, .8, 0), 2.6)
    }
    // the trucks (fleet.js routes)
    const had = new Set(vehicles.all)
    // (what the player has put down: the ground under it first, then a tractor's field, tilled)
    putNow = G.things ?? []
    puts.lay(putNow)
    const farms = putNow.filter(t => t.kind === 'traktor' && !t.auto)
    for (const t of farms) tend(t.x, t.z)
    vehicles.tractors.set(G.traktor, farms); vehicles.tractors.setTurbo(!!G.turbo)
    vehicles.buses.set(G.buss); vehicles.ville.set(G.ville, G.villeTrip)
    vehicles.trucks.set(G.lastbil)
    vehicles.hax.pave(G.haxPaved); infra.pave({ hax: G.haxPaved, krep: G.hq, air: lev >= 3 || G.air === 'done' }); bought = G.done || []; showHauls(); infra.tips(!!G.grus)
    // the streets across the airport's plot cut off once its earthworks start; Biltema's road only once it is built
    infra.cutRoad('plot', lev >= 1 || G.air === 'done')
    airCones.visible = lev >= 1 && lev < 3 && G.air !== 'done'
    flattenPlot(lev >= 1 || G.air === 'done')
    infra.showRoad('Biltemas infart', !!G.biltema || CITY === 'b')
    for (const { key, name } of stationRoads) infra.showRoad(name, railState.p >= 1 && (key === 'borgaSt' || !!G[key]))
    vehicles.dumpers.set(G.dumper || 0); vehicles.dumpers.sponsors(G.jok || [], G.jokBust); vehicles.dumpers.mode(G.dumpMode || 'work')
    // newly spawned fleet vehicles get the snow shader patch without per-frame scene polling
    if (vehicles.all.length > had.size) { snowifyScene(scene) }
    // a vehicle just bought: go and follow it, if it is the first of its kind on the map, or wears Jokerit's sticker
    // (camera.js boughtToFollow: only on the main board, and only the kinds the camera follows)
    if (G.animate && autoFollow && !putting) { const o = boughtToFollow(had, vehicles.all, where); if (o) followTo(o) }
    puts.sync(putNow, G.animate)
    sites.sync({
      things: G.things, dc: G.dc, railProgress: railState.p, railPlan: G.railPlan, airPlan: G.airPlan, air: G.air, station: G.station && railState.p >= 1,
      depot: G.depot, flood: G.flood, grav: G.grav, kross: G.kross, strom: G.strom, biltema: G.biltema, benkku: G.benkku, gupi: G.gupi, lax: G.lax, damm: G.damm, schakt: G.schakt ?? G.grav > 0, rink: G.rink, swim: G.swim, busStops: G.busStops, krepSt: G.krepSt, ang: G.ang, blockade: G.blockade, police: G.police, krep: G.krep, hq: G.hq, animate: G.animate,
    })
    // something new built: a beacon over it, and the camera goes to have a look
    for (const k of ['depot', 'schakt', 'biltema', 'rink', 'swim', 'station', 'busStops', 'krepSt']) {
      const on = k === 'schakt' ? G.schakt ?? G.grav > 0 : G[k]
      if (on && shown[k] === false && G.animate && !putting) { const p = { busStops: L.stops.busA?.Q ?? SITES.busA }[k] ?? SITES[k]; sites.beacon(p[0], p[1]); look(p[0], p[1]) }
      shown[k] = !!on
    }
    if (G.dc > state.dc && G.animate && !putting) { const [x, z] = DC_SPOTS[Math.min(G.dc, DC_SPOTS.length) - 1]; sites.beacon(x, z, 0x3ee08f) }
    state.dc = G.dc
    // the E18 tractor blockade: have a look when it starts (where the board has it, sites.js)
    if (G.blockade && !state.blockade && G.animate && !reduce) { const [x, z] = oldAt(268, 322); flyMain(view(x, z, 170, .9, .35), 2.4) }
    state.blockade = G.blockade
    if (G.police && !state.police && G.animate) look(SITES.manor[0] + 4, SITES.manor[1] + 8, 120)
    state.police = G.police
    syncVillages(G)
    // (each skyscraper watched as it goes up: the view raised and looking more from the side, to see the tower)
    if ((G.krep || 0) > (state.krep || 0) && G.animate && !reduce && !putting) { const v = view(KREPPELBY[0], KREPPELBY[1], 330, 1.08, 0); v.target[1] += 28; flyMain(v, 2.6) }
    if ((G.krep >= 4) !== (state.krep >= 4)) {
      if (G.krep >= 4) overlay.label('krepbig', 'Metropolen Kreppelby', KREPPELBY[0] - 10, KREPPELBY[1] + 44, 'big')
      else overlay.unlabel('krepbig')
    }
    state.krep = G.krep || 0
    if (G.hq && !state.hq && G.animate && !putting) look(KREPPELBY[0], KREPPELBY[1], 200, .9)
    state.hq = !!G.hq
    // Lovisa runs the same trains; without Östbanan (a new game) there is no way there, and the player comes home
    lastG = G
    lv?.sync(G, lovisaOk())
  }
  // ---------- picking ----------
  // what the pointer is over: a vehicle that can be followed, or one of the game's buildings; a tip
  // names it (main.js hooks.tip), a click follows the vehicle or flies to the building
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  // (the buildings named by what they are, for the tips: main.js tip)
  for (const t of sites.towers) t.userData.kind = 'krep'
  for (const [obj, kind] of [[sites.depotObj, 'depot'], [sites.schaktObj, 'schakt'], [sites.stromObj, 'strom'], [sites.biltemaObj, 'biltema'], [sites.benkkuObj, 'benkku'], [sites.gupiObj, 'gupi'], [sites.gupiLow, 'gupi'], [sites.snigelObj, 'snigel'], [sites.rinkObj, 'rink'], [sites.swimObj, 'swim'], [refinery.gate.group, 'refinery'], [sites.footballObj, 'football'], [sites.stationGroup, 'station'], [sites.borgaStGroup, 'borgaSt'], [sites.krepStGroup, 'krepSt'], [landmarks.marketObj, 'market'], [landmarks.kungsObj, 'kungsporten'], [globe.group, 'globe']]) if (obj) obj.userData.kind = kind
  // (the airport once it is open: its finished buildings, sites.js airport.done, named 'airport' in pick)
  const airDone = () => sites.airport?.sock?.visible && sites.airport.group.visible ? sites.airport.done : null
  const pickables = () => [...protests.pickables(), ...playerHomeExt.pickables, ...puts.objects, ...followable, ...vessels, ...sites.dcs, ...sites.towers, sites.hq, sites.depotObj, sites.schaktObj, sites.stromObj, sites.biltemaObj, sites.benkkuObj, sites.gupiObj, sites.gupiLow, sites.snigelObj, sites.rinkObj, sites.swimObj, refinery.gate.group, sites.footballObj, sites.stationGroup, sites.borgaStGroup, sites.krepStGroup, airDone(), landmarks.marketObj, landmarks.kungsObj, ...landmarks.sights, globe.group].filter(o => o && o.visible !== false)
  const pickHere = () => where === 'lovisa' ? lv.pickables() : pickables()
  // (the canvas's place on the page, kept from the last resize and pointer entering it: the hover picks several times a
  // second, and reading it fresh after the labels were moved would lay the page out again each time)
  let elRect = null
  el.addEventListener('pointerenter', () => { elRect = el.getBoundingClientRect() })
  const rectOf = () => elRect ??= el.getBoundingClientRect()
  function pick(x, y) {
    const r = rectOf()
    ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1)
    ray.setFromCamera(ndc, camera)
    // (the raycaster also hits hidden meshes, an unbuilt stage: the nearest one that is shown)
    const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true }
    const hit = ray.intersectObjects(pickHere(), true).find(h => shown(h.object))
    if (!hit || unseen.at(hit.point.x, hit.point.z)) return null
    let o = hit.object
    while (o && !o.userData.kind) o = o.parent
    if (!o) {
      const done = where === 'main' && airDone()
      if (done) for (let p = hit.object; p; p = p.parent) if (p === done) return { kind: 'airport', obj: p, point: hit.point }
      return null
    }
    // (the excavators are drawn together: which one; and the number of the thing it is, to move it)
    return { kind: o.userData.kind, obj: o, point: hit.point, thing: o.userData.thing ?? null }
  }
  // where a clicked place is: the middle of its shown meshes (some are groups at the origin with their parts on the map)
  const focusBox = new THREE.Box3(), partBox = new THREE.Box3()
  function focusOf(o) {
    focusBox.makeEmpty()
    o.updateWorldMatrix(true, true)
    o.traverseVisible(m => {
      if (!m.isMesh) return
      if (m.isInstancedMesh) { if (!m.count) return; m.computeBoundingBox(); partBox.copy(m.boundingBox) }
      else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); partBox.copy(m.geometry.boundingBox) }
      focusBox.union(partBox.applyMatrix4(m.matrixWorld))
    })
    return focusBox.isEmpty() ? o.getWorldPosition(new THREE.Vector3()) : focusBox.getCenter(new THREE.Vector3())
  }
  // debug mode (world/debugmode.js, as on the old board): the roads as the cars see them, the routes, the held-up marks,
  // following a background car or a junction, the ids, the traffic log; on the main map (in Lovisa it waits, as its
  // traffic does)
  const dm = debugMode({
    scene, L, infra, vehicles, overlay, camera, controls, el, container,
    follow: { get: () => follow, start: o => startFollow(o), stop: () => { follow = null; hooks.onFollow?.(null) } },
    onMain: () => where === 'main',
    // the season on show now (with the cycle: where the year has got to)
    get season() { return season },
    meta: () => ({ board: where, backend, time: timeMode, tod: +tod.toFixed(3), season: seasonMode, weather: weather.mode, winter: winter.on }),
    fps: () => api.fps,
    backend,
    render: () => { const sc = where === 'lovisa' ? lv.scene : scene; walkMatrices(sc); renderer.render(sc, camera) },
  })
  let down = null, mouse = null, hoverAcc = 0, roadEd = null, placeTool = null
  // the camera from the keyboard (world/keys.js): the keys in the WASD places on any layout, the arrows, Q and E to turn, R up, F down, Shift fast;
  // not while typing in a field. (They replace MapControls' arrow keys, which only worked with the map focused.)
  const keys = createKeys()
  // (Space and the arrows would scroll the page, and Space press a button just clicked: the camera has them instead)
  const typing = e => {
    const a = document.activeElement
    return keyTyping(e, a === document.body ? null : a, !!a?.matches?.(':focus-visible'))
  }
  const own = e => e.code.startsWith('Arrow')
  // ---------- first person (firstperson.js, walk.js) ----------
  // Zooming in past the closest the map goes steps down to the ground there: WASD walks, the mouse looks round, F (or
  // the button main.js shows) gets into a car and out again, Esc (main.js) goes back up. What blocks
  // the way is gathered when it starts: the houses, the refinery's tanks and buildings, and the landmarks' and the
  // game's built places as their meshes stand
  // (boxes in a place's own frame, [x, z, a] on the map: { x, z, w, d } each, turned with it as three.js turns it)
  const turned = (at, list) => at ? list.map(b => { const c = Math.cos(at[2]), s = Math.sin(at[2]); return { x: at[0] + b.x * c + b.z * s, z: at[1] - b.x * s + b.z * c, w: b.w, d: b.d, a: at[2] } }) : []
  // the cathedral (assets/buildings/cathedral.js: the nave on its plinth, the south porch, the north sacristy; its bell
  // tower as its meshes stand) and Kungsporten's stores, as their models lay them out
  const landmarkSolids = () => [
    ...turned(places.sites?.cathedral, [...CHURCH_WALLS, { x: 0, z: 0, w: 43.2, d: 21.2 }, { x: -12.3, z: 13, w: 8.4, d: 6.8 }, { x: 11.1, z: -12.8, w: 8, d: 6.4 }]),
    ...meshFootprints([landmarks.catObj?.getObjectByName('bellTower')], drawnY),
    ...turned(places.sites?.kungsporten, KUNGS_STORES.map(([x, w, d]) => ({ x, z: KUNGS_FRONT - d / 2, w, d }))),
  ]
  // a guest on the main map (api.host): the story's drive to the refinery (story/outside.js), which has the clock, its own
  // ways in, and the film of nightfall (cinematics/nightfall/), which has the camera. { tod (the hour, held by it), cam ({ eye, target }, or null), solids(), driveAt(x, z, h) (as placeAt, at the wheel), placeAt(x,
  // z) → { id, near (show its prompt), enter (walked in), by (which way in) } or null, prompt(id), you() (where the player is
  // while the map is seen from above: { x, z, board }), back() (into first person there), go(id, by), update(dt, fp) }
  let guest = null, mainTrunks = null
  // what it needs of the board it is on: the main map's here, Lovisa's from lovisa.js
  const lotFloor = createLotFloor(scene)
  const fpMain = {
    scene, emit,
    ground: drawnY,
    water: (x, z) => (water(x, z) && waterY(x, z) - drawnY(x, z) > DEEP) || !!(flood?.on && flood.wet(x, z)),
    level: (x, z) => water(x, z) ? waterY(x, z) : flood?.on && flood.wet(x, z) ? 0 : -Infinity,
    roads: () => L.roads,
    segments: () => L.net.N.segs,
    shapes: () => L.net.shapes,
    islands: () => islandsOf(L.net.N, ringsOf(L.net.N)),
    // (the same as drawn, for the car's wheels: walk.js createSurface)
    drawn: { ground: terrain.drawnAt, lots: lotFloor.top, tops: [roads.layer.floor.top, laneMesh.top, (x, z) => refPlan.onYard(x, z) ? refLevel.refH + YARD_UP : -Infinity], paved: refPlan.onYard },
    roadSnow: () => winter.on ? winter.roadSnow : null,
    solids: () => [
      ...allHouses,
      ...playerHomeSolids(),
      ...refPlan.solids(),
      ...(guest?.solids() ?? []),
      ...landmarkSolids(),
      ...meshFootprints([...puts.objects, landmarks.manorObj, ...landmarks.sights, ...sites.dcs, ...sites.towers, sites.hq, sites.depotObj, sites.schaktObj, sites.stromObj, sites.biltemaObj, sites.benkkuObj, sites.gupiObj, sites.gupiLow, sites.snigelObj, sites.rinkObj, sites.swimObj, sites.stationGroup, sites.borgaStGroup, sites.krepStGroup, airDone(), globe.group], drawnY),
    ],
    // (every tree: the forest's, the airport plot's until it is felled, and the gardens' apple trees)
    trunks: () => mainTrunks ??= createTrunks([forest, airForest.trunkSource, yards?.trunkSource].filter(Boolean)),
    vehicles: (x, z, y, r, out) => vehicles.nearVehicles(x, z, y, r, out),
    onVehicleHit: (obs, nx, nz, kmh) => vehicles.hitVehicle(obs, nx, nz, kmh),
  }
  let fpLovisa = null
  const fpBoard = () => where !== 'lovisa' ? fpMain : fpLovisa ??= {
    scene: lv.scene, emit: lv.emit,
    ground: (x, z) => lv.L.height(x, z),
    water: lv.water, level: lv.level,
    roads: () => lv.L.roads,
    segments: () => lv.L.net.N.segs,
    shapes: () => lv.L.net.shapes,
    islands: () => islandsOf(lv.L.net.N, ringsOf(lv.L.net.N)),
    drawn: lv.drawn,
    roadSnow: () => null,
    solids: lv.solids,
    trunks: () => lv.trunks,
    vehicles: (x, z, y, r, out) => lv.vehicles.nearVehicles(x, z, y, r, out),
    onVehicleHit: (obs, nx, nz, kmh) => lv.vehicles.hitVehicle(obs, nx, nz, kmh),
  }
  // the view of a board's end of the E18, where Esc out on the road between them goes
  const roadEnd = to => {
    const [x, z] = to === 'lovisa' ? [ROAD_IN.x + 40, ROAD_IN.z + 4] : [ROAD_OUT.x - 40, ROAD_OUT.z + 22], v = view(x, z, 150, .95, to === 'lovisa' ? -1.2 : -.6)
    const target = new THREE.Vector3(...v.target)
    return { target, pos: new THREE.Vector3().setFromSpherical(new THREE.Spherical(v.dist, v.phi, v.theta)).add(target) }
  }
  // the mouse captured in every first-person view, on the map and in the places (mouselock.js); main.js shows a note to
  // click while it is wanted and not yet captured. (dev: why a browser refused it)
  const mouseLock = createMouseLock(el, {
    onChange: s => hooks.onMouseLock?.(s),
    log: import.meta.env.DEV ? err => console.warn('world: the mouse was not captured', err?.message ?? err) : null,
  })
  const zoom = createZoom({ reduce, may: () => fp.active })
  const fp = createFirstPerson({
    camera, controls, el, keys, reduce, hooks, lock: mouseLock, zoom, carView: opts.carView,
    board: () => where, between: (x, z) => !!tripDrive?.between(x, z), fade: hooks.onRecover,
    get scene() { return fpBoard().scene },
    get emit() { return fpBoard().emit },
    ground: (x, z) => { const t = tripDrive?.trip; return t && tripDrive.between(x, z) ? t.plan.ground(x - t.off[0], z - t.off[1]) : fpBoard().ground(x, z) },
    get water() { return fpBoard().water },
    get level() { return fpBoard().level },
    roads: () => fpBoard().roads(),
    segments: () => fpBoard().segments(),
    shapes: () => fpBoard().shapes(),
    islands: () => fpBoard().islands(),
    get drawn() { return fpBoard().drawn },
    solids: () => fpBoard().solids(),
    trunks: () => fpBoard().trunks(),
    roadSnow: () => fpBoard().roadSnow(),
    get vehicles() { return fpBoard().vehicles },
    get onVehicleHit() { return fpBoard().onVehicleHit },
    bounds: { x0: S.x0 + 4, z0: S.z0 + 4, x1: S.x1 - 4, z1: S.z1 - 4, shut: (x, z) => where !== 'lovisa' && refPlan.shut(x, z) },
    weather, winter: () => winterK, snowFall: () => (here()?.winter ?? winter).fall,
    night: () => night,
    join: env => tripDrive ? tripDrive.join(env) : env,
    // (out between the boards: a cut to the nearer one's end of the road, the fade's colour clearing over it)
    awayView: (x, z) => { if (!tripDrive?.between(x, z)) return null; curtain(); return roadEnd(where) },
    letGo: () => { fly = null; if (follow) { follow = null; hooks.onFollow?.(null) } },
    fov: f => { camera.fov = f; frameView() },
  })
  // Space: follow the vehicle nearest the middle of the view, or let go of the one followed. While following, the arrows go to the next vehicle that way on the
  // screen (camera.js followDirIndex), the player's or, in debug mode, a background car (they would only let go of it
  // otherwise)
  const mods = e => e.ctrlKey || e.metaKey || e.altKey
  const following = () => follow ?? fly?.follow ?? null
  const letGo = () => { fly = null; follow = null; hooks.onFollow?.(null) }
  const candidates = () => {
    const out = followNow().filter(o => o.visible !== false && o.parent).map(o => { o.getWorldPosition(_fp); return { x: _fp.x, z: _fp.z, o, go: () => startFollow(o) } })
    for (const c of dm.cars()) out.push({ x: c.x, z: c.z, car: c, go: () => dm.followCar(c) })
    return out
  }
  function spaceTap() {
    if (following()) { letGo(); return }
    const list = candidates(), i = nearestIndex(list, controls.target.x, controls.target.z)
    if (i >= 0) list[i].go()
  }
  function arrowTo(code) {
    const f = following()
    f.getWorldPosition(_fp)
    const at = { x: _fp.x, z: _fp.z }, theta = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)
    const now = dm.car, list = candidates().filter(c => c.o !== f && !(now && c.car === now))
    const i = followDirIndex(list, at, ARROW_DIRS[code](theta))
    if (i >= 0) list[i].go()
  }
  addEventListener('keydown', e => {
    if (fp.active) {
      // (first person: E goes in where a way in is near (the guest's), or into a car that is; F gets into the car or out;
      // Space jumps and C crouches on foot, legs.js; Space skips the crash camera, C changes the view while driving)
      if (e.code === 'KeyE' && fp.mode === 'walk' && (doorPrompt || talkTo) && !mods(e) && !typing(e)) { e.preventDefault(); if (!e.repeat) { if (doorPrompt) goIn(doorPrompt); else talkNow() } return }
      if (e.code === 'KeyE' && fp.near && !mods(e) && !typing(e)) { e.preventDefault(); if (!e.repeat) fp.toggleCar(); return }
      if (fp.driven && !mods(e) && !typing(e) && driveKey(fp.driven.box, e.code, e.repeat)) { e.preventDefault(); return }
      if (e.code === 'KeyC' && (fp.mode === 'drive' || fp.mode === 'boat') && !mods(e) && !typing(e)) { e.preventDefault(); if (!e.repeat) fp.toggleView(); return }
      if (e.code === 'KeyF' && !mods(e) && !typing(e)) { e.preventDefault(); if (!e.repeat) fp.toggleCar(); return }
      // (B, bärga: the car back on the nearest road)
      if (e.code === 'KeyB' && (fp.mode === 'drive' || fp.mode === 'crash') && !mods(e) && !typing(e)) { e.preventDefault(); if (!e.repeat) fp.recover(); return }
      // (and at the wheel Space is the handbrake)
      if ((fp.mode === 'walk' || fp.mode === 'drive') && keys.legs(e, typing(e))) { e.preventDefault(); return }
      if (e.code === 'Space' && !typing(e)) { e.preventDefault(); if (!e.repeat && fp.mode === 'crash') fp.skipCrash(); return }
    }
    if (e.code === 'Space' && !mods(e) && !typing(e)) { e.preventDefault(); if (!e.repeat) spaceTap(); return }
    if (e.code.startsWith('Arrow') && !mods(e) && !typing(e) && following()) { e.preventDefault(); if (!e.repeat) arrowTo(e.code); return }
    if (keys.down(e, typing(e)) && own(e)) e.preventDefault()
  })
  addEventListener('keyup', e => {
    if (e.code === 'Space' && !typing(e)) { keys.up(e); e.preventDefault(); return } // (some browsers press a focused button on keyup)
    if (keys.up(e) && own(e) && !typing(e)) e.preventDefault()
  })
  addEventListener('blur', () => { keys.clear(); rightDrag = false })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); rightDrag = false } })
  // releasing a right-click drag off the canvas (e.g. over the panel) would open the browser menu; suppress it, and if
  // a menu still opens (Firefox opens it on Shift+right-click regardless), drop held keys so none stick after it closes
  let rightDrag = false, rightUp = -1e9
  addEventListener('pointerup', e => { if (e.button === 2 && rightDrag) { rightDrag = false; rightUp = performance.now() } })
  addEventListener('pointercancel', () => { rightDrag = false })
  addEventListener('contextmenu', e => { if (fp.active || rightDrag || performance.now() - rightUp < 100) e.preventDefault() }, true)
  addEventListener('contextmenu', e => { if (!e.defaultPrevented || e.shiftKey) keys.clear() })
  el.addEventListener('pointerdown', e => { if (!mouseLock.locked) keys.syncShift(e); if (e.button === 2) rightDrag = true; down = { x: e.clientX, y: e.clientY, t: performance.now(), button: e.button, mod: e.ctrlKey || e.metaKey || e.shiftKey } })
  el.addEventListener('pointermove', e => {
    if (mouseLock.locked) return
    mouse = { x: e.clientX, y: e.clientY }; overlay.moveTip(e.clientX, e.clientY)
    // (not while the road tools drag something, with the controls off)
    if (controls.enabled && following() && dragLetsGo(down, e)) letGo()
  })
  el.addEventListener('pointerleave', () => { mouse = null; overlay.tip(null); el.style.cursor = '' })
  el.addEventListener('pointerup', e => {
    if (roadEd || placeTool || fp.active) return // (the road tools, and a thing in hand, have the clicks; in first person a click takes the mouse)
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > CLICK_SLIP || performance.now() - down.t > 600 || e.button !== 0) return
    let h = pick(e.clientX, e.clientY)
    // (debug mode: a junction's K label, a background car, or near a junction, unless one of the player's vehicles was hit)
    if (!e.shiftKey && !(h && followNow().includes(h.obj)) && dm.click(e.clientX, e.clientY, !!h)) return
    // a gull near the click (they're small, so near is enough), unless a vehicle was hit
    // (the gulls are the main board's)
    if (where === 'main' && !followNow().includes(h?.obj)) { const g = gulls.near(e.clientX, e.clientY, camera, el.getBoundingClientRect()); if (g) h = { kind: 'mås', obj: g } }
    hooks.onThing?.(h?.thing ?? null)
    if (!h) return
    // (developer mode: shift-click one of the player's trucks to send it back to its depot, a bus to the bus station
    // and on to another line, to clear a jam)
    if (dev && e.shiftKey && h.obj && where === 'main') {
      const did = vehicles.sendHome(h.obj)
      if (did) { const p = h.obj.position; overlay.pop({ x: p.x, y: p.y + 5, z: p.z }, did === 'station' ? 'Till busstationen' : 'Hem till depån'); return }
    }
    if (h.kind === 'mås') startFollow(h.obj)
    // (the player's own house: home; and to a level whose mission is completed, by what stands for it here. Nobody travels anywhere
    // else by clicking on the map: the marker for where the player is, youmark.js, is the way back down)
    else if (h.kind === 'playerHome') guest?.go('home')
    else if (guest?.travels(h.kind)) guest.travel(h.kind)
    else if (NO_CLICK.has(h.kind)) return
    else if (followNow().includes(h.obj)) startFollow(h.obj)
    else if (h.kind === 'thing' || h.kind === 'grav') return
    else { const p = focusOf(h.obj); flyTo(view(p.x, p.z, h.kind === 'market' ? 30 : 150, .85, 0), 2.4) }
  })
  // a double click on the ground flies in to it
  el.addEventListener('dblclick', e => {
    if (roadEd || placeTool || fp.active) return
    const r = el.getBoundingClientRect()
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects((here()?.terrain ?? terrain).group?.children ?? [])[0]
    if (hit) { const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); flyTo({ target: hit.point.toArray(), dist: Math.max(70, sph.radius * .45), phi: sph.phi, theta: sph.theta }, 1.2) }
  })
  // (developer mode: B shows or hides the collision boxes, but not while typing in a field)
  let dev = false
  addEventListener('keydown', e => { if (dev && (e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) vehicles.showBoxes() })
  const NO_CARS = [], MURK = new THREE.Color(0x1d5560)
  const NO_CLICK = new Set(['refinery', 'swim', 'borgaSt', 'lovisaSt']), pressable = h => !!h && (!NO_CLICK.has(h.kind) || !!guest?.travels(h.kind))
  function updateHover() {
    if (!mouse) return
    if (fp.active) { if (el.style.cursor) el.style.cursor = ''; overlay.tip(null); return }
    if (roadEd || placeTool) { el.style.cursor = 'crosshair'; overlay.tip(null); return }
    let h = pick(mouse.x, mouse.y)
    if (where === 'main' && !followNow().includes(h?.obj)) { const g = gulls.near(mouse.x, mouse.y, camera, rectOf()); if (g) h = { kind: 'mås', obj: g } }
    const cursor = pressable(h) ? 'pointer' : ''
    if (el.style.cursor !== cursor) el.style.cursor = cursor
    overlay.tip(h ? hooks.tip?.(h.kind, h) || null : null, mouse.x, mouse.y)
  }

  // ---------- size ----------
  // the map fills the window and the panel floats over it: cover is how many px of the canvas the UI covers on each
  // side (main.js setCover), and the camera frames the part left free (world/view.js), easing to coverTo as it slides
  function frameView() {
    const v = viewWindow(VW, VH, cover)
    free = v.free
    camera.aspect = v.aspect
    camera.setViewOffset(...v.view)
    // PointsNodeMaterial multiplies sizeNode by screenDPR internally, so pxScale stays in logical CSS pixels
    pxScale = v.height / (2 * Math.tan(camera.fov * Math.PI / 360))
    emit.setScale(pxScale); lv?.emit.setScale(pxScale)
  }
  function resize() {
    VW = Math.max(1, container.clientWidth); VH = Math.max(1, container.clientHeight)
    renderer.setSize(VW, VH, false)
    elRect = null
    frameView()
  }
  new ResizeObserver(resize).observe(container)
  resize()

  // ---------- every frame ----------
  let last = performance.now(), frames = 0, fpsAt = last, waiting = 0, planting = 0, clock = 0, cpuAt = 0, cpuSum = 0, checkStill = null, stillAt = 0
  const off = new THREE.Vector3()
  // what moves on the main map, and what is built round the camera there: the refinery (animated flare, day/night workers
  // and stacks), the sea (tanker, boats, gulls, anglers), the fleets, the terrain and the forest
  function animateMain(dt, dist, elapsed) {
    refinery.update(clock, night, reduce, vehicles.naste?.list, camera.position)
    tanker?.update(guest ? 0 : clock, reduce, winterK) // (Eagle S lies at the jetty in the story)
    if (jetty && tanker) { const on = !!tanker.docked; jetty.arms.on.visible = on; jetty.arms.off.visible = !on }
    tendStreaks()
    if (!reduce) boats(clock)
    gulls(clock, night, reduce, unseen.at)
    const beachWeather = season === 'summer' && winterK < .2 && night < .4 && weather.rain < .25
    beachDays(beachWeather)
    canoes(reduce ? 0 : clock, beachWeather)
    fishing.update(clock, winterK, night, reduce)
    // (winter's speed caps on the roads: 100 km/h, 80 while it snows, speeds.js)
    vehicles.weather(winterK, winter.fall)
    vehicles.setRoadSnow(winter.on ? winter.roadSnow : null)
    // (the background cars round where the camera looks look round themselves every frame, those further off 30 times a
    // second: vehicles.js setFocus)
    vehicles.setFocus(controls.target.x, controls.target.z, 80 + dist * .15, budget.settings.think)
    // (gone into the car or to Lovisa: nothing in hand there)
    if (placeTool) { if (fp.active || where !== 'main') placeTool.end(); else placeTool.update(clock) }
    vehicles.update(clock, dt, reduce, night)
    protests.update(clock, dt, camera, reduce)
    puts.update(clock, reduce)
    if (clock - haulsAt > 1 || clock < haulsAt) { haulsAt = clock; showHauls() }
    sites.update(clock, dt, night, reduce, winterK, elapsed)
    playerHomeExt.update(clock, dt, camera.position, reduce, winterK, night, winterK + autumn.value + spring.value < .5)
    hindharMan.update(clock, night, reduce)
    houseMesh.updateDetails(camera.position)
    waiting = terrain.update(camera.position)
    planting = forest.update(controls.target, dist, camera)
    crops?.drive(vehicles.tractors.round, vehicles.tractors.starts)
    plants?.update(controls.target, dist, winterK > .5)
    yards?.update(camera.position)
  }
  // The map check's page (api.mapStill): the map alone, to edit. No traffic, nothing that moves, no clock; and it is drawn
  // only while something changes: for STILL_MS after the mouse or a key, while the camera glides or something is being
  // built. A look at it otherwise costs nothing
  const STILL_MS = 700, seenFrom = new THREE.Matrix4()
  let still = false, awakeTo = 0
  const wake = (ms = STILL_MS) => { awakeTo = Math.max(awakeTo, performance.now() + ms) }
  function stillFrame() {
    houseMesh.updateDetails(camera.position)
    waiting = terrain.update(camera.position)
    forest.update(controls.target, off.subVectors(camera.position, controls.target).length(), camera)
    plants?.update(controls.target, off.length(), false)
    yards?.update(camera.position)
    if (waiting) wake()
  }
  function frame(now) {
    if (!opts.capture) requestAnimationFrame(frame)
    if (still && !fly && performance.now() > awakeTo) { last = now; return }
    cpuAt = performance.now()
    stream.begin(fp.active && !guest?.cam ? STREAM_MS : MAP_MS)
    // Construction follows game time even at low frame rates. Keep physics steps small.
    const elapsed = Math.max(0, Math.min(1, (now - last) / 1000))
    const dt = Math.min(.1, elapsed)
    last = now
    // (the dev tools' fast-forward holds the world still between its steps: api.debugStep)
    if (api.paused) return
    if (!sameCover(cover, coverTo)) { cover = easeCover(cover, coverTo, dt, reduce).cover; frameView() }
    if (cruiseNight && performance.now() / 1000 > cruiseNight) cruiseNight = 0
    guest?.update(dt, fp)
    const nextTime = guest?.tod != null ? { tod: guest.tod, to: null } : stepTod(tod, timeMode, dt, { season, cruise: !!cruiseNight, reduce, manual: manualStart != null })
    tod = nextTime.tod
    if (cruiseNight || reduce || tod === nextTime.to) manualStart = null
    { const to = cruiseNight ? 1 : 0; if (deep !== to) deep = reduce ? to : clamp(deep + Math.sign(to - deep) * dt * .35, 0, 1) }
    rare = nightEvents(dt, night)
    if (seasonMode === 'cycle') yearT += dt
    changeSeason()
    const fall = +(season === 'autumn')
    if (fall !== autumn.value) autumn.value = reduce ? fall : clamp(autumn.value + (fall ? dt : -dt) / 2.5, 0, 1)
    const green = +(season === 'spring')
    if (green !== spring.value) spring.value = reduce ? green : clamp(spring.value + (green ? dt : -dt) / 2.5, 0, 1)
    weather.update(dt, tod, season, reduce)
    wetGround.value = weather.wet
    // a scripted camera (cinematic) overrides flights and following
    lockControls(!!(follow || fly?.follow))
    // (first person ends at once when something else takes the camera: a cinematic, the road tools, the other board)
    if (fp.active && (cine || roadEd || travelling)) fp.leave(true)
    // (near the E18's way to Lovisa: what it needs loaded, and the board changed under way, before the car moves)
    tripDrive.before(dt)
    if (cine) { fly = follow = null; setView(cine(dt)) }
    // (on foot on the main map: the ways in there)
    doors()
    // (first person poses the camera itself: firstperson.js)
    const firstPerson = tripDrive.holding || fp.frame(dt) || !!heldCam?.eye, held = guest?.cam ?? (heldCam?.eye ? heldCam : null), driving = !held && (fp.mode === 'drive' || fp.mode === 'crash')
    const simDt = dt * fp.timeScale
    vehicles.setPlayerCars(where === 'main' ? fp.carsHere : NO_CARS)
    if (plants) pressPlants(fp.models, scene)
    lv?.vehicles.setPlayerCars(where === 'lovisa' ? fp.carsHere : NO_CARS)
    hooks.onDrive?.(fp.audibleCar, fp.cockpit, fp.engineDistance)
    hooks.onBoat?.(fp.boat)
    if (held) { camera.position.copy(held.eye); controls.target.copy(held.target); camera.lookAt(controls.target) }
    if (firstPerson) { /* the map's camera stays as it is */ } else if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.dur)
      if (fly.follow) fly.follow.getWorldPosition(fly.to.target)
      const k = easeInOut(fly.t), a = fly.from, b = fly.to
      controls.target.lerpVectors(a.target, b.target, k)
      const dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * k)
      camera.position.setFromSpherical(new THREE.Spherical(dist, a.phi + (b.phi - a.phi) * k, a.theta + (b.theta - a.theta) * k)).add(controls.target)
      if (fly.t >= 1) { const o = fly.follow; fly = null; if (o?.parent && o.visible !== false) startFollow(o) }
    } else if (follow) {
      if (!follow.parent || follow.visible === false) { follow = null; hooks.onFollow?.(null) }
      else {
        follow.getWorldPosition(_fp)
        // (into the dark it goes alone)
        if (unseen.at(_fp.x, _fp.z)) { follow = null; hooks.onFollow?.(null) } else {
          if (folCam.o !== follow) { folCam.o = follow; folCam.last = null }
          followStep(folCam, _fp, camera.position, controls.target, dt)
        }
      }
    }
    // (the keyboard moves the camera: that lets go of a vehicle or gull followed, or stops a flight, as a drag would)
    if (!cine && !firstPerson && keyStep(keys, camera.position, controls.target, dt, null, { min: controls.minDistance, max: controls.maxDistance })) {
      fly = null
      if (follow) { follow = null; hooks.onFollow?.(null) }
    }
    if (!firstPerson) controls.update()
    // Keep the camera clear of the ground and glide controls.target onto the ground along the view ray so flying or
    // panning stays level without bumping camera.position.y over distant terrain; skip during cine/fly/follow.
    if (firstPerson) { /* walk.js keeps it on the ground */ } else if (!cine && !fly && !follow) {
      groundCamera(camera.position, controls.target, groundHere, dt, { min: controls.minDistance, max: controls.maxDistance })
    } else if (follow) {
      const floor = groundHere(camera.position.x, camera.position.z) + CAM_CLEARANCE
      if (camera.position.y < floor) { camera.position.y = floor; camera.lookAt(controls.target) }
    }
    const dist = off.subVectors(camera.position, controls.target).length()
    settleCamera(camera, fp.cockpit && !held ? .045 : clamp(dist / 200, .3, 30), dist * 6 + 9000)
    const lapse = starLapse(manualStart, tod, timeMode)
    const lights = sky.apply(tod, { lapse, far: camera.far, deep, blood: rare.blood, aurora: rare.aurora, meteors: rare.meteors, winter: winterK, autumn: autumn.value, spring: spring.value, weather, clock: reduce ? 0 : clock, at: controls.target, eye: camera.position, lit: NIGHT_MATS, windows: windowMats })
    // When even the top edge of the offset view points down, skip the dome.
    const proj = camera.projectionMatrix.elements
    if (off.y > Math.hypot(off.x, off.z) * ((1 + proj[9]) / proj[5] + .04)) sky.dome.visible = false
    // Aerial perspective at low sun, with the foreground kept clear even in the overhead view.
    const haze = Math.max(lights.twilight * .82, weather.cloud, weather.mist)
    // (whoever is out there sees where they are, and no place names in the air)
    const fromAbove = !fp.active && !guest?.cam && !tripDrive.holding
    if (unseen.show(where === 'main' && fromAbove)) { terrain.relook(); forest.relook(); sun.shadow.needsUpdate = true }
    scene.fog.near = dist * .81 + 330 * (1 - haze)
    scene.fog.far = dist * 1.42 + 4300 - 3440 * haze
    // what the water reflects at low angles: the sky, as bright as it is; its ripples and foam on the clock (watershader.js)
    waterSun.value.copy(lights.disc)
    sunFlare.value.set(0xff7a24).multiplyScalar(1.5 * lights.twilight * (1 - weather.cloud))
    waterGlow.value.copy(lights.glow).multiplyScalar(5 * (1 - weather.cloud))
    waterSky.value.copy(scene.background).lerp(hemi.color, .5).multiplyScalar(hemi.intensity * .9)
    // (the northern lights shine in it too)
    waterSky.value.lerp(auroraWater, rare.aurora * night * (1 - weather.cloud) * .65)
    // (first person's eyes under the water, behind a car that sank: only the murk there, and no sky)
    if (!held && fp.under) {
      scene.background.copy(MURK).multiplyScalar(1 - .85 * lights.night); scene.fog.color.copy(scene.background)
      scene.fog.near = 1; scene.fog.far = 24
      sky.dome.visible = false
    }
    if (!reduce) { waterTime.value = clock; waterLook.update(clock) }
    night = lights.night
    renderer.toneMappingExposure = EXPOSURE * nightExposure(night)
    streaks.update(night, winterK, reduce ? 0 : clock)
    drawWeather(weather, dt, reduce ? 0 : clock, camera.position, controls.target, dist,
      here()?.S ?? S, tripDrive.s != null ? tripGround : here()?.surface ?? surface, night, curQuality === 'low', reduce, here() ? undefined : mistClear)
    sunDir.set(...lights.dir)
    cloudShade.update(reduce ? 0 : clock, weather, sunDir.y)
    if (sun.castShadow) {
      const s = clamp(dist * .75, 60, 650), sc = sun.shadow.camera
      if (Math.abs(sc.right - s) > s * .15 || sun.target.position.distanceTo(controls.target) > s * .25) {
        sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 10; sc.far = 3000
        sc.updateProjectionMatrix()
        snapShadow(controls.target, sunDir, 2 * s / sun.shadow.mapSize.x, sun.target.position)
        sun.shadow.needsUpdate = true
      }
      // (driving, the shadow map every frame: drawn every second one, the car's own shadow would jump off it and back)
      budget.keepShadows = driving
      if (!budgetOn || budget.shadowNow(driving)) sun.shadow.needsUpdate = true
      sun.position.copy(sun.target.position).addScaledVector(sunDir, 1200)
    } else {
      sun.target.position.copy(controls.target)
      sun.position.copy(controls.target).addScaledVector(sunDir, 1200)
    }
    emit.setLight(sky.tint)
    if (!still) clock += simDt
    const windy = !reduce && curQuality === 'high'
    if (windy) wind.value = clock
    updateBreeze(wind.value, autumn.value, winterK, windy)
    // (a car park can move, sink with Hammars or be hidden)
    updateLotClips(where === 'lovisa' ? lv.scene : scene)
    if ((hoverAcc += dt) > .08) { hoverAcc = 0; updateHover() }
    // in Lovisa only its board is animated: the fleets here run on the clock, so they are where they should be on the
    // way back, and the background traffic waits where it was; both boards' seasons ease along, the one on show last
    if (where === 'lovisa') {
      winter.update(dt, camera, dist, pxScale, night, weather.snow)
      winterK = lv.winter.update(dt, camera, dist, pxScale, night, weather.snow)
      lv.vehicles.weather(winterK, lv.winter.fall)
      lv.emit.setLight(sky.tint)
      lv.scene.environmentIntensity = scene.environmentIntensity
      waiting = lv.update(clock, simDt, night, reduce, { eye: camera.position, at: controls.target, dist, camera })
      lv.overlay.update(camera, VW, VH, dt, fromAbove)
      markYou()
      drawTrip(simDt, dist)
      if (!api.noRender) { walkMatrices(lv.scene); renderer.render(lv.scene, camera); api.drawn++ }
      frames++
      const cpuNow = performance.now() - cpuAt
      cpuSum += cpuNow
      if (budgetOn && budget.frame(elapsed * 1000, cpuNow)) applyBudget()
      if (now - fpsAt > 1000) { api.fps = Math.round(frames * 1000 / (now - fpsAt)); api.cpuMs = +(cpuSum / frames).toFixed(2); frames = 0; fpsAt = now; cpuSum = 0 }
      return
    }
    if (still) {
      stillFrame()
      // (the camera still gliding: on until it stands)
      if (!seenFrom.equals(camera.matrixWorld)) { seenFrom.copy(camera.matrixWorld); wake() }
      if (!api.noRender) { walkMatrices(scene); renderer.render(scene, camera); api.drawn++ }
      return
    }
    lv?.winter.update(dt, camera, dist, pxScale, night, weather.snow)
    winter.roadShare = tripDrive.s != null ? roadSnowShare(tripDrive.s) : 1
    winterK = winter.update(dt, camera, dist, pxScale, night, weather.snow)
    drawTrip(simDt, dist)
    emit.update(simDt, reduce)
    // (far out on the E18 the whole map is at rest behind the fog, as it is while the player is in Lovisa)
    const awake = tripDrive.resting !== 'main'
    if (awake) {
      globe.update(simDt, { pxScale, night, dark: unseen.at(...globeAt) })
      landmarks.marketObj.update(reduce ? 0 : clock, night, winterK)
      chimneySmoke(simDt, camera.position, winter.on)
      balconySmokers(simDt, camera.position, night)
      flood.update(clock, simDt, reduce, winterK > .5)
    }
    if (felling != null) { felling = Math.min(1, felling + elapsed / 7); airForest.setCut(felling); if (felling >= 1) felling = null }
    if (railAnim) {
      railAnim.t += elapsed
      railState.p = Math.min(1, railAnim.t / railAnim.dur)
      rail.show(railState.p)
      // (dust where the line is being laid)
      const f = rail.frontAt(railState.p)
      if (Math.random() < dt * 30) emit.puff(f.x, f.y + 1, f.z, { color: 0xa88a62, size: 4, grow: 10, life: 1.8, rise: 2, drift: 3 })
      if (railState.p >= 1) { railAnim = null; hooks.onRailDone?.() }
    }
    if (awake) animateMain(simDt, dist, elapsed)
    else waiting = 0
    // debug mode: the followed vehicle's state, its way ahead, the marks, the log
    dm.update(clock, dt)
    overlay.update(camera, VW, VH, dt, fromAbove)
    markYou()
    if (checkStill && now - stillAt > 2000) { stillAt = now; checkStill() }
    // (api.noRender: the dev tools' fast-forward and look.js's waits, the world updating without being drawn)
    if (!api.noRender) { walkMatrices(scene); renderer.render(scene, camera); api.drawn++ }
    frames++
    // (cpuMs: the main thread's time a frame, updating and handing the frame to the GPU, averaged over the second)
    const cpuNow = performance.now() - cpuAt
    cpuSum += cpuNow
    if (budgetOn && budget.frame(elapsed * 1000, cpuNow)) applyBudget()
    if (now - fpsAt > 1000) { api.fps = Math.round(frames * 1000 / (now - fpsAt)); api.cpuMs = +(cpuSum / frames).toFixed(2); frames = 0; fpsAt = now; cpuSum = 0 }
  }
  // (the frame budget's step changed: the resolution and the shadow map's size; how often the shadow map is drawn and the
  // cars' looks follow it each frame)
  let budgetRes = 1
  function applyBudget() {
    const b = budget.settings
    if (b.res !== budgetRes) { budgetRes = b.res; renderer.setPixelRatio(pixelRatio()); resize() }
    // (three's shadow node sizes its map from mapSize each time it draws it)
    if (sun.shadow.mapSize.x !== b.shadowSize) { sun.shadow.mapSize.set(b.shadowSize, b.shadowSize); sun.shadow.needsUpdate = true }
  }
  const noop = () => {}
  // ---------- the road tools (world/roadtool.js), on this map's network ----------
  const groundUnder = (cx, cy) => {
    const r = el.getBoundingClientRect()
    ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects((here()?.terrain ?? terrain).group?.children ?? [])[0]
    return hit ? [hit.point.x, hit.point.z] : null
  }
  // a change to the roads, live (applyLive), and the terrain and forest drawn again over the box it covers: the
  // segments it adds, changes and takes away, and the junctions it touched, with the ground's ease round them
  // (bd: the board's { scene, L, infra, vehicles }, and the terrain and forest drawn again)
  const applyOn = (bd, terrain, forest) => act => {
    const L = bd.L, was = { ...L.net.N.segs }
    // (no traffic to tell about it in the map check)
    const change = applyLive(still ? { ...bd, vehicles: null } : bd, act), segs = L.net.N.segs
    if (bd.scene === scene) fills.changed()
    const box = [Infinity, Infinity, -Infinity, -Infinity], grow = P => { for (const p of P) { box[0] = Math.min(box[0], p[0] - 16); box[1] = Math.min(box[1], p[1] - 16); box[2] = Math.max(box[2], p[0] + 16); box[3] = Math.max(box[3], p[1] + 16) } }
    for (const id of [...(change.segs ?? []), ...(change.changed ?? [])]) if (segs[id]) grow(segs[id].pts)
    for (const id of change.removed ?? []) if (was[id]) grow(was[id].pts)
    for (const nid of change.nodes ?? []) { const n = L.net.N.nodes[nid]; if (n) grow([[n.x, n.z]]) }
    if (box[0] < box[2] && bd.scene === scene && mapDrag?.mode) growLater(box)
    else if (box[0] < box[2]) { const [x0, z0, x1, z1] = box; terrain.refresh(x0, z0, x1, z1); forest.refresh(x0, z0, x1, z1); if (bd.scene === scene) { plants?.refresh(x0, z0, x1, z1); yards?.refresh(x0, z0, x1, z1); laneMesh.refresh(x0, z0, x1, z1) } }
    snowifyScene(bd.scene)
    return change
  }
  // ---------- putting things down (placetool.js, placing.js) ----------
  // where there is room: the houses and the places on the map, but not the spots the game itself would have for the data
  // centres (SPOTS), which are as free as any other ground
  let placing = null
  function makePlacing() {
    const mine = s => SPOTS.dc.some(([x, z]) => Math.hypot(s.x - x, s.z - z) < 14)
    const solid = standsGrid([...allHouses, ...[...siteShapes(railLine), ...siteList].filter(s => !mine(s))].map(s => ({ x: s.x, z: s.z, a: s.a ?? 0, w: s.w, d: s.d, r: s.r })))
    return createPlacing({
      things: () => putNow,
      map: {
        rect: S, height: (x, z) => L.height(x, z), water: (x, z) => water(x, z) || !!(flood?.on && flood.wet(x, z)),
        roadD: (x, z) => L.roadD(x, z), laneD: (x, z) => L.laneD(x, z), railD: (x, z) => L.railD(x, z), dark: (x, z) => unseen.at(x, z),
        free: (x, z, pad) => solid.free(x, z, pad) && boulders.free(x, z, pad) && baled.free(x, z, pad) && putClear.free(x, z, pad) && !L.keepOut(x, z, pad) && !onTended(L.tended, x, z, pad) && inHammars(x, z) <= 0,
        fields: () => L.workable,
        plot: plotAt,
      },
    })
  }
  // the one place of what has one (placing.js): where it is built, or sets out from; the excavators' the yard's, then one at each
  // tipping site, and the yard's again once all have theirs
  function plotAt(kind) {
    const depa = SIGHTS.find(s => s.id === 'depa'), P = {
      lastbil: () => SITES.depot, dumper: () => SITES.schakt, buss: () => depa ? [depa.x, depa.z] : SITES.busSt, tag: () => lastG?.station ? SITES.station : SITES.borgaSt,
      grav: () => sites.tipDiggers[(lastG?.grav ?? 0) - sites.yardDiggers] ?? SITES.schakt, p_schakt: () => SITES.schakt, p_ostbanan: () => SITES.borgaSt, p_buss: () => L.stops.busA?.Q ?? SITES.busA,
      p_flyg: () => [AIR.x, AIR.y], p_googol: () => SITES.townhall,
    }
    return sites.plots[kind] ?? (P[kind] ?? PROJECT_AT[kind])?.() ?? null
  }
  // something that drives has been bought: it sets out from its home, a bus from the depot if its line goes by there
  function setOut(kind) {
    const [x, z] = plotAt(kind), F = { lastbil: vehicles.trucks, dumper: vehicles.dumpers, buss: vehicles.buses }[kind]
    if (kind === 'tag') return vehicles.trains.place(x, z, true)
    const o = F.list.at(-1)?.obj
    return o && (kind === 'buss' && F.place(x, z, true, { own: true, reach: 110 }) || F.sendHome(o))
  }
  // kind in hand (thing: the one that is moved, { id, a }). on: { put(at) → whether another one comes in hand, state, end }. Returns the
  // tool, or null where nothing can be put down now
  function place(kind, on, thing = null) {
    placeTool?.end()
    if (where !== 'main' || fp.active || !KINDS[kind]) return null
    closeRoads(); follow = null; fly = null; hooks.onFollow?.(null)
    placing ??= makePlacing()
    // (a tractor where every field has one: bought without a place)
    const nowhere = () => KINDS[kind].on === 'field' && !placing.openFields(kind, thing?.id).length
    if (nowhere()) return null
    placeTool = createPlaceTool({
      scene, camera, el, controls, ground: groundUnder, height: (x, z) => Math.max(0, L.height(x, z)), placing, model: modelOf, wake,
      middle: () => { const r = el.getBoundingClientRect(); return groundUnder(r.left + free.x + free.w / 2, r.top + free.y + free.h / 2) ?? [controls.target.x, controls.target.z] },
      lead: (x, z) => flyTo(view(x, z, 190, .85, 0), 1.6),
    }, { kind, not: thing?.id ?? null, a: thing?.a ?? null, from: thing && [thing.x, thing.z] }, {
      put(at) {
        putting = true
        const had = vehicles.all.length
        try {
          const more = on.put(at)
          // (one of a fleet the map draws them all of already is only counted)
          if (more !== null && /^(lastbil|dumper|buss|tag)$/.test(kind) && vehicles.all.length > had) setOut(kind)
          if (KINDS[kind].on === 'ground') sites.beacon(at.x, at.z, 0x9fe07a)
          return !!more && !nowhere()
        } finally { putting = false }
      },
      state: s => on.state?.(s),
      end() { placeTool = null; on.end?.() },
    })
    return placeTool
  }
  function openRoads(on) {
    closeRoads(); placeTool?.end()
    fp.leave(true)
    follow = null; fly = null; hooks.onFollow?.(null)
    const bd = where === 'lovisa' ? { scene: lv.scene, L: lv.L, infra: lv.infra, vehicles: lv.vehicles, terrain: null } : roadBoard
    const apply = where === 'lovisa' ? applyOn(bd, lv.terrain, lv.forest) : applyRoad
    roadEd = createRoadTool({ scene: bd.scene, camera, el, container, controls, ground: groundUnder, board: bd, apply }, on)
    roadEd.board = where
    return roadEd
  }
  function closeRoads() { roadEd?.dispose(); roadEd = null }
  const roadBoard = { scene, L, infra, vehicles, terrain: null }, applyRoad = applyOn(roadBoard, terrain, forest)

  // ---------- the map editor (the junction editor's Vägar and Hus modes, developer mode: mapdrag.js, mapedit.js) ----------
  // Roads dragged are changed as the road tool changes them (applyRoad); a house moved, turned or taken away is drawn
  // again with all the houses (buildHouses), and the trees and yards round where it was and where it went grown again,
  // none where it stands now. The edits made here are kept apart (local, for main.js to keep in the browser), each
  // with how to undo it.
  // (those kept in the browser since earlier first: they are saved together)
  const kept = opts.mapEdits?.main, local = { main: { roads: [...(kept?.roads ?? [])], houses: [...(kept?.houses ?? [])], lanes: [...(kept?.lanes ?? [])] } }, undo = []
  const inHouse = (h, p, pad = 1) => {
    const c = Math.cos(h.a), sn = Math.sin(h.a), dx = p[0] - h.x, dz = p[1] - h.z
    // (the inverse of scenery.js's turn)
    const u = dx * c - dz * sn, v = dx * sn + dz * c
    return Math.abs(u) <= h.w / 2 + pad && Math.abs(v) <= h.d / 2 + pad
  }
  // (a motorway is left alone, and a ramp's lane beside it)
  const fast = (sg, s = null) => { const f = openPart(sg); return !f || (s != null && !(s > f[0] + 1 && s < f[1] - 1)) }
  // the kerb curves of the junctions near p: { nid, i, mid (the handle), V (where its two kerbs would meet), pts, f0 }
  function cornersNear(p, r) {
    const N = L.net.N, out = []
    for (const nd of Object.values(N.nodes)) {
      if (Math.abs(nd.x - p[0]) > r || Math.abs(nd.z - p[1]) > r) continue
      ;(L.net.shapes[nd.id]?.corners ?? []).forEach((c, i) => {
        const P = c.pts, n = P.length
        if (n < 3) return
        const mid = P[n >> 1], a = P[0], b = P[n - 1], da = [P[1][0] - a[0], P[1][1] - a[1]], db = [P[n - 2][0] - b[0], P[n - 2][1] - b[1]]
        // (the two kerbs' lines, along the curve's ends, where they cross; the junction's middle if they don't)
        const den = da[0] * db[1] - da[1] * db[0]
        const t = Math.abs(den) > 1e-6 ? ((b[0] - a[0]) * db[1] - (b[1] - a[1]) * db[0]) / den : null
        const V = t == null ? [nd.x, nd.z] : [a[0] + da[0] * t, a[1] + da[1] * t]
        out.push({ nid: nd.id, i, mid: [mid[0], mid[1]], V, pts: P, f0: nd.tune?.corners?.[i] ?? 1 })
      })
    }
    return out
  }
  // Vägar's angle handles near p: out from each road's end, on the way it leaves it (dragged round the end, it turns the
  // road there: mapedit.js turnEnd). ends: what turns ({ pts, atA, far, w }); meets(): the ways of what it meets there, for it to catch on: straight on
  // from and square to the roads it meets, and square to a house it leads up to
  const QUARTERS = [0, 1, 2, 3].map(k => k * Math.PI / 2)
  function angleHandles(p, r = 40) {
    const N = L.net.N, out = [], close = q => Math.abs(q[0] - p[0]) < r && Math.hypot(q[0] - p[0], q[1] - p[1]) < r
    const add = (end, h, len, o) => { const d = Math.min(ANGLE_OUT, len * .6); out.push({ kind: 'angle', end, h, d, at: [end[0] + Math.cos(h) * d, end[1] + Math.sin(h) * d], ...o }) }
    const at = new Map()
    for (const nd of Object.values(N.nodes)) if (close([nd.x, nd.z])) at.set(nd.id, [])
    for (const s of Object.values(N.segs)) { at.get(s.a)?.push(s); if (s.b !== s.a) at.get(s.b)?.push(s) }
    for (const [nid, all] of at) {
      const nd = N.nodes[nid], seen = new Set()
      for (const sg of all) {
        const ends = !seen.has(sg.id) && sg.a !== sg.b && turnsWith(N, sg, nid, all)
        if (!ends) continue
        // (one handle where a road runs straight on)
        for (const e of ends) seen.add(e.seg.id)
        const len = lenOf(sg.pts), own = new Set(ends.map(e => e.seg)), out5 = Math.min(5, len / 2)
        add([nd.x, nd.z], endHeading(sg.pts, sg.a === nid), len, { on: pointAt(sg.pts, sg.a === nid ? out5 : len - out5), ends: ends.map(e => ({ pts: e.seg.pts, atA: e.atA, far: e.far, w: halfOf(e.seg) - 1.5 })), meets: () => all.filter(s => !own.has(s)).map(s => endHeading(s.pts, s.a === nid)) })
      }
    }
    for (const lane of lanes) for (const atA of [true, false]) {
      const end = atA ? lane.pts[0] : lane.pts.at(-1)
      if (!close(end)) continue
      const len = lenOf(lane.pts)
      if (len < 3) continue
      add([end[0], end[1]], endHeading(lane.pts, atA), len, { lane, on: pointAt(lane.pts, len / 2), ends: [{ pts: lane.pts, atA, far: Infinity, w: lane.w / 2 }], meets: () => laneMeets(lane, end) })
    }
    return out
  }
  // the way of what small road lane meets at its end: the road there, or another small one, or the house it leads up to
  function laneMeets(lane, end) {
    const P = roadNear(L.net.N, end, halfOf)?.seg.pts ?? lanes.find(l => l !== lane && nearestOn(l.pts, end).d < 1.5)?.pts
    if (P) { const s = nearestOn(P, end).s, a = pointAt(P, Math.max(0, s - 1)), b = pointAt(P, Math.min(lenOf(P), s + 1)); return [Math.atan2(b[1] - a[1], b[0] - a[0])] }
    const h = houses.find(o => Math.hypot(o.x - end[0], o.z - end[1]) < Math.hypot(o.w, o.d) / 2 + 5)
    return h ? [-h.a] : []
  }
  // how far handle t is turned with the pointer at `to`: { a, caught (on one of its snaps) }
  function angleOf(t, to) {
    const h = Math.atan2(to[1] - t.end[1], to[0] - t.end[0]), turn = v => Math.atan2(Math.sin(v), Math.cos(v))
    const snap = t.snaps.map(s => turn(s - h)).sort((a, b) => Math.abs(a) - Math.abs(b))[0], caught = Math.abs(snap ?? 9) < .06
    return { a: Math.max(-1.9, Math.min(1.9, turn(h + (caught ? snap : 0) - t.h))), caught }
  }
  function mapPick(p, mode) {
    const N = L.net.N
    if (mode === 'roads') {
      // (a kerb curve's handle first, then a point on a road, a node, and the road itself; never the motorway's)
      const c = cornersNear(p, 60).find(o => Math.hypot(o.mid[0] - p[0], o.mid[1] - p[1]) < 2)
      if (c) {
        const d0 = Math.hypot(c.mid[0] - c.V[0], c.mid[1] - c.V[1]) || 1
        const ratio = to => Math.max(.4 / c.f0, Math.min(3 / c.f0, Math.hypot(to[0] - c.V[0], to[1] - c.V[1]) / d0))
        return { kind: 'corner', at: c.mid, nid: c.nid, i: c.i, f0: c.f0, V: c.V, pts: c.pts, ratio }
      }
      const q = (N.points ?? []).find(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 2)
      if (q) {
        const hit = roadNear(N, q, 2)
        if (hit && !fast(hit.seg, hit.s)) {
          // (its reach: to the points either side, as mapedit.js bends it)
          const pts = pointsOn(N, hit.seg), total = hit.seg.pts.reduce((l, v, k, P) => k ? l + Math.hypot(v[0] - P[k - 1][0], v[1] - P[k - 1][1]) : 0, 0)
          const prev = pts.filter(o => o.s < hit.s - 2).at(-1)?.s ?? 0, next = pts.find(o => o.s > hit.s + 2)?.s ?? total
          return { kind: 'bend', at: [q[0], q[1]], sid: hit.seg.id, s: hit.s, reach: reachIn(hit.seg, hit.s, [Math.max(1, hit.s - prev), Math.max(1, next - hit.s)]) }
        }
      }
      const turn = angleHandles(p, ANGLE_OUT + 3).map(o => ({ o, d: Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) })).filter(o => o.d < 1.8).sort((a, b) => a.d - b.d)[0]?.o
      if (turn) { let snaps = null; return { ...turn, turned: to => { snaps ??= turn.meets().flatMap(h => QUARTERS.map(q => q + h)); return angleOf({ ...turn, snaps }, to) } } }
      const nd = nodeNear(N, p, 4)
      if (nd && Object.values(N.segs).some(sg => (sg.a === nd.id || sg.b === nd.id) && !fast(sg))) return { kind: 'node', at: [nd.x, nd.z], nid: nd.id }
      const hit = roadNear(N, p, halfOf)
      if (hit && !fast(hit.seg, hit.s)) {
        const P = hit.seg.pts
        let acc = 0, q = P[0]
        for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc + l >= hit.s) { const t = l ? (hit.s - acc) / l : 0; q = [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; break } acc += l }
        // (taken by its side or anywhere across it: the pull is the pointer's, the road's middle where it was taken)
        const pts = pointsOn(N, hit.seg)
        let reach
        if (pts.length) { const total = hit.seg.pts.reduce((l, v, k, P) => k ? l + Math.hypot(v[0] - P[k - 1][0], v[1] - P[k - 1][1]) : 0, 0); reach = [Math.max(1, hit.s - (pts.filter(o => o.s < hit.s).at(-1)?.s ?? 0)), Math.max(1, (pts.find(o => o.s > hit.s)?.s ?? total) - hit.s)] }
        if (hit.seg.type === 'ramp') reach = reachIn(hit.seg, hit.s, reach ?? [60, 60])
        return { kind: 'bend', at: [q[0], q[1]], sid: hit.seg.id, s: hit.s, reach, grab: p }
      }
      const l = laneNear(lanes, p)
      return l && { kind: 'lane', at: l.q, s: l.s, lane: lanes[l.i], pts: lanes[l.i].pts }
    }
    if (mode === 'height') {
      const nd = nodeNear(N, p, 5), own = nd && Object.values(N.segs).filter(sg => sg.a === nd.id || sg.b === nd.id)
      if (own?.length && nd.kind !== 'merge' && !own.some(sg => fast(sg))) return { kind: 'lift', at: [nd.x, nd.z], y: nd.y ?? 0 }
      const hit = roadNear(N, p, halfOf)
      if (!hit || (hit.seg.type !== 'motorvag' && fast(hit.seg, hit.s))) return null
      const o = nearestOn(hit.seg.pts, p)
      return { kind: 'lift', at: [o.q[0], o.q[1]], sid: hit.seg.id, s: hit.s, y: pointAt(hit.seg.pts, hit.s)[2] }
    }
    if (mode === 'remove') {
      const hit = roadNear(N, p, halfOf)
      if (hit) { const o = nearestOn(hit.seg.pts, p); return hit.seg.type === 'motorvag' ? null : { kind: 'gone', at: [o.q[0], o.q[1]], sid: hit.seg.id, pts: hit.seg.pts, w: halfOf(hit.seg) * 2 - 3 } }
      const l = laneNear(lanes, p)
      return l && { kind: 'gone', at: l.q, lane: lanes[l.i], pts: lanes[l.i].pts, w: 2.5 }
    }
    if (mode === 'type') {
      // (a road, or its whole street; a small road)
      const hit = roadNear(N, p, halfOf)
      if (hit) {
        const o = nearestOn(hit.seg.pts, p), sg = hit.seg
        if (TYPES[sg.type].kind !== 'road') return null
        const all = typeAll && NEW[typeTo].type && sg.street ? Object.values(N.segs).filter(t => t.street === sg.street && t.type === sg.type) : [sg]
        return { kind: 'type', at: [o.q[0], o.q[1]], sid: sg.id, pts: sg.pts, lines: all.map(t => t.pts), w: halfOf(sg) * 2 - 3 }
      }
      const l = laneNear(lanes, p)
      return l && { kind: 'type', at: l.q, lane: lanes[l.i], pts: lanes[l.i].pts, lines: [lanes[l.i].pts], w: 2.5 }
    }
    if (mode === 'houses') {
      // (the smallest there, where a house stands on another's lot)
      const h = [...houses, ...oldPorvooHouses, ...ones].filter(o => Math.abs(o.x - p[0]) < 40 && Math.abs(o.z - p[1]) < 40 && inHouse(o, p, .6)).sort((a, b) => a.w * a.d - b.w * b.d)[0]
      return h ? houseTarget(h) : null
    }
    return null
  }
  // a building as the editor's mouse takes it, and what it is called
  const OLD_NAMES = { hall: 'Gamla rådhuset', storehouse: 'Strandbod', mansion: 'Köpmansgård', chapel: 'Lilla kyrkan' }
  const nameOf = h => h.name ?? (h.old ? OLD_NAMES[h.style] ?? 'Gammalt trähus' : Object.values(NEW_HOUSES).find(k => !k.old && k.style === h.style)?.name ?? 'Hus')
  const houseTarget = h => ({ kind: 'house', at: [h.x, h.z], h, w: h.w, d: h.d, a0: h.a, name: nameOf(h), fixed: !!h.fixed, keep: !!h.keep, road: !!h.road })
  const growBack = (xs, zs) => growLater([Math.min(...xs) - 30, Math.min(...zs) - 30, Math.max(...xs) + 30, Math.max(...zs) + 30])
  // What stands round an edit drawn again over its box, a step at a time so the page never stops for long: the ground and
  // the small roads on it at once, then the yards, the grass and the forest, once nothing has been edited for a while
  // (one box for the edits made there meanwhile). GROW: the steps, and how long each waits after the last edit
  const GROW = [[terrain, 0], [laneMesh, 0], [yards, 250], [plants, 250], [forest, 700]].filter(([o]) => o)
  const growing = GROW.map(() => [])
  let growTimer = 0, grownAt = 0
  function growLater(box) {
    grownAt = performance.now()
    for (const list of growing) {
      let b = box
      // (with those it touches)
      for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (o[0] <= b[2] && o[2] >= b[0] && o[1] <= b[3] && o[3] >= b[1]) { b = [Math.min(o[0], b[0]), Math.min(o[1], b[1]), Math.max(o[2], b[2]), Math.max(o[3], b[3])]; list.splice(i, 1) } }
      list.push(b)
    }
    growTimer ||= setTimeout(growStep, 0)
  }
  function growStep() {
    growTimer = 0
    const k = growing.findIndex(l => l.length)
    if (k < 0) return
    const wait = GROW[k][1] - (performance.now() - grownAt)
    if (wait > 0 || (mapDrag?.dragging && GROW[k][1])) { growTimer = setTimeout(growStep, Math.max(100, wait)); return }
    GROW[k][0].refresh(...growing[k].shift())
    wake(1500)
    growTimer = setTimeout(growStep, 20)
  }
  // (the chimneys that smoke and the balconies someone smokes on, the houses' as drawn: the lists their smoke goes by)
  const smokers = houseMesh.smokers, balconies = houseMesh.balconies
  function redrawHouses() {
    const old = houseMesh, used = new Set()
    scene.remove(old)
    houseMesh = buildHouses(scene, houses, L.height, garages, houseKept)
    // (the old ones off the graphics card, but for what the new ones use on)
    houseMesh.traverse(o => used.add(o).add(o.geometry))
    old.traverse(o => { if (o.geometry && !used.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh && !used.has(o)) o.dispose() })
    smokers.splice(0, smokers.length, ...houseMesh.smokers); balconies.splice(0, balconies.length, ...houseMesh.balconies)
    houseMesh.smokers = smokers; houseMesh.balconies = balconies
  }
  // The garages planned again after an edit (garages.js), so that one goes with its house, or with the road drawn over it:
  // the corners of the ones that came or went, [] when none did
  function regarage() {
    const id = g => [g.x, g.z, g.a, g.open].join(), now = garagesNow(), had = new Set(garages.map(id)), has = new Set(now.map(id))
    const gone = garages.filter(g => !has.has(id(g))), come = now.filter(g => !had.has(id(g)))
    if (!gone.length && !come.length) return []
    for (const g of gone) { beds.drop(g); garages.splice(garages.indexOf(g), 1); allHouses.splice(allHouses.indexOf(g), 1) }
    for (const g of come) { beds.house(g); garages.push(g); allHouses.push(g) }
    return [...gone, ...come].map(g => [g.x, g.z])
  }
  // what stands by the houses after an edit round the points pts: their garages, yards and smoke
  function rehouse(pts, redraw = false) {
    const g = regarage()
    if (redraw || g.length) { L.houses = allHouses.map(o => [o.x, o.z, Math.hypot(o.w, o.d) / 2]); redrawHouses(); yards?.houses() }
    const P = [...pts, ...g]
    if (P.length) growBack(P.map(p => p[0]), P.map(p => p[1]))
  }
  const drop = (list, o) => { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1) }
  // a house as an edit leaves it: moved to `to` (null: taken away) and turned to a
  function setHouse(h, to, a) {
    const was = [h.x, h.z]
    const list = h.old ? oldPorvooHouses : houses
    if (!to) { placed.delete(h); beds.drop(h); drop(list, h); drop(allHouses, h) }
    else {
      const has = list.includes(h)
      if (!has) { list.push(h); allHouses.push(h) }
      if (has || !h.added) h.from ??= h.map ?? was
      h.x = to[0]; h.z = to[1]; h.a = a
      beds.house(h)
      placed.add(h)
    }
    rehouse([was, to ?? was], !h.old)
    if (h.old) drawOldHouses()
  }
  // a one-off (ones) as an edit leaves it, st: { x, z, a, w, d, k }, or null when taken away: its model moved, the ground
  // under it and, for one on a lot, the lot's way in to the road laid again
  function setOne(o, st) {
    const was = [o.x, o.z], S = SIGHTS.includes(o) || o.sight, M = S ? [landmarks.sights.find(m => m.userData.sight === o.id)] : { cathedral: [landmarks.catObj], kungsporten: [landmarks.kungsObj, kungsLot], biltema: [sites.biltemaObj], snigel: [sites.snigelObj], swim: [sites.swimObj] }[o.id]
    if (S) o.sight = true
    if (!st) { drop(ones, o); if (S) drop(SIGHTS, o); beds.drop(o); placed.delete(o) }
    else {
      if (!ones.includes(o)) { ones.push(o); if (S) SIGHTS.push(o) }
      Object.assign(o, st)
      if (o.level != null) delete o.level
      beds.house(o); placed.add(o)
    }
    if (aprons) layLots(L.net.N)
    for (const m of M) {
      if (!m) continue
      m.visible = !!st
      if (!st) continue
      m.position.set(o.x, L.height(o.x, o.z), o.z); m.rotation.y = o.a
      if (!o.fixed) m.scale.setScalar((o === church ? churchK : 1) * (o.k ?? 1))
      const bt = o === church && m.getObjectByName('bellTower')
      if (bt) { const k = m.scale.x, c = Math.cos(o.a), n = Math.sin(o.a), bx = o.x + (bt.position.x * c + bt.position.z * n) * k, bz = o.z + (-bt.position.x * n + bt.position.z * c) * k; bt.position.y = (L.height(bx, bz) - m.position.y) / k }
      m.updateMatrixWorld(true)
    }
    if (S) landmarks.parkOnLots()
    const R = Math.hypot(o.w, o.d) / 2, to = [o.x, o.z]
    rehouse([was, to].flatMap(([x, z]) => [[x - R, z - R], [x + R, z + R]]))
    wake(1500)
  }
  const stateOf = o => ({ x: o.x, z: o.z, a: o.a, w: o.w, d: o.d, h: o.h, rh: o.rh, k: o.k })
  // Nytt hus: one of a kind (NEW_HOUSES) put down at p
  function placeHouse(kind, p, a, s) {
    const e = newHouse(kind, p, a, s), h = houseOf(e)
    setHouse(h, [h.x, h.z], h.a)
    local.main.houses.push(e)
    undo.push({ list: 'houses', back: () => setHouse(h, null, h.a) })
    hooks.onMapEdit?.(local)
  }
  // a road edit done live and kept, with the network's pieces it changed as they were, to be put back by undoing it;
  // whether it found its road
  function roadEdit(e, env = undefined) {
    // (done last when the map loads, on the network as it stands now: mapedit.js lateRoads)
    if (e.op !== 'remove' && e.op !== 'build') e.late = true
    if (e.op === 'lift') e.last = true
    const N = L.net.N, was = netSnap(N), join = (a, b = []) => [...new Set([...a, ...b])]
    let own = null
    applyRoad(() => {
      own = applyRoadEdit(N, e, env)
      if (own) thinEnds(N, lanes)
      const c = netDiff(N, was).change
      return own ? { ...c, changed: join(c.changed, own.changed).filter(id => N.segs[id]), nodes: join(c.nodes, own.nodes).filter(id => N.nodes[id]) } : { changed: [], nodes: [] }
    })
    if (!own) return false
    rehouse([])
    // (as it is once drawn: that levels the junctions too)
    const { back } = netDiff(N, was)
    local.main.roads.push(e)
    undo.push({ list: 'roads', back: () => applyRoad(() => { const c = putBack(N, back); c.changed.push(...thinEnds(N, lanes)); return { ...c, changed: join(c.changed, own.changed).filter(id => N.segs[id]), nodes: join(c.nodes, own.nodes).filter(id => N.nodes[id]) } }) })
    return true
  }
  // a small road (one of lanes) laid along pts instead, or taken away (null), or put back
  function setLane(lane, pts) {
    const i = lanes.indexOf(lane), keys = new Set(i < 0 ? [] : squaresOf([lane]).keys()), was = lane.pts
    if (!pts) { if (i >= 0) lanes.splice(i, 1); beds.drop(lane) }
    else { if (i < 0) lanes.push(lane); lane.pts = pts; beds.lane(lane); for (const k of squaresOf([lane]).keys()) keys.add(k) }
    laneBridges.sync()
    const ends = thinEnds(L.net.N, lanes)
    L.laneD = laneIndex(drawnLanes(L.net.N, lanes)).dist
    laneMesh.redraw(keys)
    if (ends.length) applyRoad(() => ({ changed: ends, nodes: [] }))
    rehouse([...was, ...(pts ?? [])])
  }
  // Vägtyp: the kind roads clicked become (NEW's), and whether their whole street does
  let typeTo = 'grusvag', typeAll = false
  // the road or small road t made that kind: null, or why not. Between the network's roads and the small ones it is
  // taken away and laid again as the other, one undo for both
  function changeType(t, pt) {
    const k = NEW[typeTo], M = local.main
    if (k.type === 'ramp') return 'En väg kan inte bli en ramp.'
    const both = (first, then) => {
      const n = undo.length, lists = ['roads', 'houses', 'lanes'].map(l => [l, M[l].length]), error = first() ?? then()
      const did = undo.splice(n), back = () => { for (const u of did.reverse()) u.back() }
      if (error) { back(); for (const [l, m] of lists) M[l].length = m; return error }
      undo.push({ lists: did.map(u => u.list), back })
      return null
    }
    const newLane = pts => { const i = LANE[k.lane], lane = { kind: i, w: LANES[i].w, pts }; setLane(lane, pts); M.lanes.push({ at: pts[0], add: true, kind: k.lane, pts }); undo.push({ list: 'lanes', back: () => setLane(lane, null) }) }
    const noLane = lane => { const was = lane.pts; setLane(lane, null); M.lanes.push({ at: pt(t.at), gone: true }); undo.push({ list: 'lanes', back: () => setLane(lane, was) }) }
    if (t.lane) {
      if (k.lane) {
        const l = t.lane, was = l.kind, kind = LANE[k.lane], set = v => { l.kind = v; l.w = LANES[v].w; setLane(l, l.pts) }
        if (was === kind) return null
        set(kind)
        M.lanes.push({ at: pt(t.at), kind: k.lane })
        undo.push({ list: 'lanes', back: () => set(was) })
        return null
      }
      // (through points on it far enough apart for the wider road's curves)
      const P = t.lane.pts, L0 = lenOf(P), n = Math.max(1, Math.round(L0 / 12)), Q = Array.from({ length: n + 1 }, (_, i) => pointAt(P, L0 * i / n)).map(q => [q[0], q[1]])
      return both(() => { noLane(t.lane); return null }, () => buildNew(typeTo, Q, 1.5))
    }
    const sg = L.net.N.segs[t.sid]
    if (k.type) return sg.type === k.type && !typeAll ? null : roadEdit({ op: 'type', at: pt(t.at), type: k.type, ...(typeAll && { all: true }) }, undefined) ? null : 'Den vägen går inte att ändra.'
    const pts = sg.pts.filter((_, i, A) => i % 2 === 0 || i === A.length - 1).map(pt)
    return both(() => roadEdit({ op: 'remove', at: pt(t.at) }) ? null : 'Den vägen går inte att ändra.', () => { newLane(pts); return null })
  }
  function mapDrop(t, to, a, s = 1) {
    const r2 = v => Math.round(v * 100) / 100, pt = p => p && [r2(p[0]), r2(p[1])]
    if (t.kind === 'type') {
      hooks.onMapDraw?.({ n: 0, error: changeType(t, pt) })
      hooks.onMapEdit?.(local)
      return
    }
    if (t.kind === 'house') {
      const h = t.h, map = h.map, was = stateOf(h)
      if (!to && h.keep) { hooks.onMapSay?.(`${t.name} går inte att ta bort.`); return t }
      if (h.fixed) s = 1
      s = r2(Math.max(SMALLEST / (h.k ?? 1), Math.min(BIGGEST / (h.k ?? 1), s)))
      const e = { ...(h.id ? { id: h.id } : { at: pt(map ?? t.at), ...(h.old && { old: true }) }), ...(!to ? { gone: true } : { ...(map || to[0] !== t.at[0] || to[1] !== t.at[1] ? { to: pt(to) } : {}), a: r2(a), ...(s !== 1 && { s }) }) }
      delete h.map
      // (taken away, its own drive goes with it, one undo for both)
      const own = to || h.id || h.old ? [] : drivesOf(h, houses, lanes, L.net.N).map(lane => ({ lane, pts: lane.pts, at: pt(pointAt(lane.pts, lenOf(lane.pts) / 2)) }))
      for (const o of own) { local.main.lanes.push({ at: o.at, gone: true }); setLane(o.lane, null) }
      const at = to && [e.to?.[0] ?? h.x, e.to?.[1] ?? h.z]
      if (h.id) setOne(h, to && { x: at[0], z: at[1], a: e.a, w: h.w * s, d: h.d * s, k: (h.k ?? 1) * s })
      else { if (to && s !== 1) sizeBy(h, s); setHouse(h, at, to ? e.a : h.a) }
      local.main.houses.push(e)
      undo.push({ lists: ['houses', ...own.map(() => 'lanes')], back() {
        if (h.id) setOne(h, was)
        else { const { x, z, a: a0, ...size } = was; Object.assign(h, size); setHouse(h, [x, z], a0); if (map) h.map = map }
        for (const o of [...own].reverse()) setLane(o.lane, o.pts)
      } })
      hooks.onMapEdit?.(local)
      return to ? houseTarget(h) : null
    } else if (t.kind === 'corner') {
      const nd = L.net.N.nodes[t.nid], f = r2(t.f0 * t.ratio(to)), e = { op: 'corner', at: pt([nd.x, nd.z]), i: t.i, f }
      roadEdit(e)
    } else if (t.kind === 'angle') {
      const { a: turn } = t.turned(to), a = Math.round(turn * 1e4) / 1e4
      if (!a) return
      if (t.lane) {
        const was = t.lane.pts, [o] = t.ends, pts = turnEnd(was, o.atA, a, o.far).map(pt)
        setLane(t.lane, pts)
        local.main.lanes.push({ at: pt(t.on), pts })
        undo.push({ list: 'lanes', back: () => setLane(t.lane, was) })
      } else roadEdit({ op: 'angle', at: pt(t.on), end: pt(t.end), a })
    } else if (t.lane) {
      const was = t.pts, pts = to && bendLane(was, t.s, to[0] - t.at[0], to[1] - t.at[1]).map(pt)
      setLane(t.lane, pts)
      local.main.lanes.push(pts ? { at: pt(t.at), pts } : { at: pt(t.at), gone: true })
      undo.push({ list: 'lanes', back: () => setLane(t.lane, was) })
    } else if (t.kind === 'gone' || t.kind === 'lift') {
      roadEdit(t.kind === 'gone' ? { op: 'remove', at: pt(t.at) } : { op: 'lift', at: pt(t.at), dy: a })
    } else {
      const e = { op: t.kind === 'node' ? 'move' : 'bend', at: pt(t.at), to: pt(to) }
      roadEdit(e)
      // (a road's loose end put down against another road joins it, one undo for both)
      const N = L.net.N, nd = t.kind === 'node' && nodeNear(N, e.to), own = nd ? Object.values(N.segs).filter(s => s.a === nd.id || s.b === nd.id) : []
      const by = own.length === 1 && TYPES[own[0].type].kind === 'road' && besideRoad(N, e.to, TYPES[own[0].type].w, own[0]), len = by && lenOf(own[0].pts)
      if (by && N.nodes[by.node]?.kind !== 'ring' && roadEdit({ op: 'join', at: pt(pointAt(own[0].pts, own[0].a === nd.id ? Math.min(4, len / 2) : len - Math.min(4, len / 2))), end: e.to, to: pt(by.at), late: true })) {
        const [u1, u2] = undo.splice(-2)
        undo.push({ lists: ['roads', 'roads'], back() { u2.back(); u1.back() } })
      }
    }
    hooks.onMapEdit?.(local)
  }
  // Ny väg: a new road of a kind through points P ([x, z], as clicked), planned as it would be built: { line, w, error,
  // parts (P's points snapped to what they meet) }. NEW: the kinds, the network's roads (type) and the small roads (lane)
  const NEW = { vag: { type: 'vag' }, grusvag: { type: 'grus' }, ramp: { type: 'ramp' }, asfalt: { lane: 'asfalt' }, grus: { lane: 'grus' }, kullersten: { lane: 'kullersten' }, grand: { lane: 'grand' }, infart: { lane: 'infart' }, uppfart: { lane: 'uppfart' } }
  const SNAP_LANE = 2.5
  // (houses and plots are no hindrance here, as they are to the player's roads: they can be moved after)
  const newEnv = () => ({ ...liveEnv(L), blocked: null, rail: null, free: true, under: true })
  function planNew(kind, P, r) {
    const N = L.net.N, k = NEW[kind], first = P[0], last = P.at(-1)
    if (k.lane) {
      const S = P.map((p, i) => i && i < P.length - 1 ? p : snapLane(p, r))
      const line = S.length < 2 ? S : curveThrough(S.map(p => [p[0], p[1]]))
      const w = LANES[LANE[k.lane]].w
      return { line, w, error: line.length > 1 ? acrossRail(line, w, L.railD) : null }
    }
    // (a ramp has one end on the motorway, the first or the last)
    const w = TYPES[k.type].w, ramp = k.type === 'ramp', fastAt = p => ramp ? motorwayAt(N, p, TYPES.motorvag.w / 2 + r + 2) : null, on = fastAt(first)
    const a = on ? { seg: on.seg.id, at: on.at } : snapAt(N, first, r)
    if (P.length < 2) return { line: [a.at], w, error: null }
    const off = on ? null : fastAt(last)
    if (ramp && !on && !off) return { line: curveThrough(P.map(p => [p[0], p[1]])), w, error: 'En ramp har ena änden på motorvägen.', open: true }
    // (an end put down against a road, though not on its middle, joins it)
    const met = (s, p) => s.node || s.seg || ramp ? s : besideRoad(N, p, w) ?? s
    const b = off ? { seg: off.seg.id, at: off.at } : met(snapAt(N, last, r), last), plan = planRoad(N, k.type, on ? a : met(a, first), b, P.length > 2 ? P.slice(1, -1) : null, newEnv())
    return { line: plan.line, w, a: on ? a : met(a, first), b, error: plan.error ?? acrossRail(plan.line, w, L.railD) }
  }
  // (a small road's end: on the middle of a road under the pointer, or on another small road)
  function snapLane(p, r) {
    const hit = roadNear(L.net.N, p, s => halfOf(s) + r / 2)
    if (hit) { const o = nearestOn(hit.seg.pts, p); return [o.q[0], o.q[1]] }
    return laneNear(lanes, p, Math.max(SNAP_LANE, r))?.q ?? p
  }
  // whether p is on a road or a small road: a new road ends there
  // (a ramp at the road it goes to, or, from there, at the motorway)
  function meetsRoad(p, r, kind, first) {
    const N = L.net.N, reach = s => halfOf(s) + r / 2
    if (NEW[kind].type !== 'ramp') return !!roadNear(N, p, reach) || !!laneNear(lanes, p, SNAP_LANE)
    if (!motorwayAt(N, first, TYPES.motorvag.w / 2 + r + 2)) return !!motorwayAt(N, p, TYPES.motorvag.w / 2 + r + 2)
    return !!roadNear(N, p, s => TYPES[s.type].kind === 'road' ? reach(s) : 0)
  }
  // it built, live and kept: null, or why not
  function buildNew(kind, P, r) {
    const plan = planNew(kind, P, r), k = NEW[kind], pt = p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]
    if (plan.error) return plan.error
    if (plan.line.length < 2 || lenOf(plan.line) < 3) return 'Vägen är för kort.'
    if (k.lane) {
      const i = LANE[k.lane], pts = plan.line.map(pt), lane = { kind: i, w: LANES[i].w, pts }
      setLane(lane, pts)
      local.main.lanes.push({ at: pts[0], add: true, kind: k.lane, pts })
      undo.push({ list: 'lanes', back: () => setLane(lane, null) })
    } else if (!roadEdit({ op: 'build', type: k.type, at: pt(plan.a.at), to: pt(plan.b.at), on: [plan.a, plan.b].map(s => +!!(s.node || s.seg)), under: 1, ...(P.length > 2 && { via: P.slice(1, -1).map(pt), pts: true }) }, newEnv())) return 'Vägen går inte att bygga där.'
    hooks.onMapEdit?.(local)
    return null
  }
  let mapDrag = null, mapMarksDrawn = null
  // a point put on the road under p (Shift+click or Lägg till punkt): whether there was one
  function mapAddPoint(p) {
    const N = L.net.N, hit = roadNear(N, p, halfOf)
    if (!hit || fast(hit.seg, hit.s)) return false
    const e = { op: 'point', at: [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100], late: true }
    applyRoadEdit(N, e)
    const q = N.points.at(-1)
    local.main.roads.push(e)
    undo.push({ list: 'roads', back: () => dropPoint(N, q) })
    hooks.onMapEdit?.(local)
    return true
  }
  const mapMarks = p => ({ points: (L.net.N.points ?? []).filter(q => Math.abs(q[0] - p[0]) < 80 && Math.abs(q[1] - p[1]) < 80), corners: cornersNear(p, 60).map(c => c.mid), angles: angleHandles(p) })

  // ---------- travel between the boards ----------
  // The lights, the moon and the stars go with the player to the scene on show; the camera keeps a view for each board.
  let lastG = null, travelling = null, goingTo = null
  const railDone = () => !!lastG?.rail && railState.p >= 1
  const lovisaOk = () => railDone() && !!lastG?.lovisa?.open
  const views = {}
  const fade = document.createElement('div')
  fade.className = 'mapfade'
  fade.innerHTML = '<p class="entrysay" role="status"></p>'
  // (painted scenes, on the way to a board: src/entry.js)
  const say = t => { fade.lastChild.textContent = t }
  const veilUp = to => { const shown = showScenes(fade, to); fade.classList.add('on'); return shown }
  const veilDown = () => { fade.classList.remove('on'); dropScenes(fade) }
  container.append(fade)
  // Only the board the player is on is kept on the GPU, and on the E18 the one ahead as well (tripdrive.js). Lovisa goes
  // altogether and is built again the next time. The main map keeps its plan, its fleets and its buildings, which the game
  // goes on with, and what is drawn of it is sent again. freeing: what is being let go, a little a frame
  let freeing = Promise.resolve(), mainReady = true, mainJob = null
  const freeSoon = (roots, kept) => { freeing = freeing.then(() => spread(freeSteps(roots, { kept }), createBreather(4))); return freeing }
  function unloadMain() {
    if (!mainReady || where === 'main') return
    mainReady = false
    winter.resting = true
    const own = new Set(mainRest.roots)
    const keep = scene.children.filter(o => !own.has(o))
    if (lv?.scene) keep.push(lv.scene)
    freeSoon(mainRest.roots, held(keep))
  }
  const loadMain = () => mainReady ? Promise.resolve() : mainJob ??= (async () => {
    await freeing
    winter.resting = false
    mainRest.set(false)
    walkMatrices(scene)
    await warm(scene)
    mainReady = true
  })().finally(() => { mainJob = null })
  function unloadLovisa() {
    if (!lvReady || where === 'lovisa') return
    const old = lv
    lv = lvJob = fpLovisa = null; lvReady = false
    fp.forget(old.scene)
    old.dispose()
    freeSoon([...old.scene.children], held([scene])).then(forgetWindows)
  }
  // Lovisa, built when it is asked for: the train, behind its fade, or the car on its way there, a little a frame
  // (sliceMs). Then everything of it made ready on the GPU under the lights it will stand in, so it is there at once
  let lvJob = null, lvReady = false
  function loadLovisa(say = () => {}) {
    lvSay = say
    return lvJob ??= (async () => {
      const { buildLovisa } = await import('./lovisa.js')
      await freeing
      const built = await buildLovisa(container, { quality: curQuality, reduce, winter: winter.on, progress: t => lvSay(t), hooks, worker: chunkPool, sliceMs: () => travelling || tripDrive.holding ? 40 : 4 })
      built.scene.background = bg; built.scene.fog = scene.fog; built.scene.environment = scene.environment; built.scene.environmentNode = scene.environmentNode
      built.emit.setScale(pxScale)
      built.setQuality(curQuality)
      if (lastG) built.sync(lastG, lovisaOk())
      walkMatrices(built.scene)
      await warm(built.scene)
      lv = built
      // (what changed in the game while it was made ready)
      lv.emit.setScale(pxScale)
      lv.setQuality(curQuality)
      if (lastG) lv.sync(lastG, lovisaOk())
      lv.winter.set(winter.on, true)
      lvReady = true
    })().catch(err => { lvJob = null; throw err })
  }
  let lvSay = () => {}
  // compile and send all of root, in view or not, as it will be drawn under the lights on show (three lets go of the main
  // thread between its meshes). root must not be on show yet
  // (one at a time: it keeps its work in one list)
  let warming = Promise.resolve()
  const warm = root => warming = warming.then(() => warmUp(root))
  async function warmUp(root) {
    const culled = []
    root.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o) } })
    try { await renderer.compileAsync?.(root, camera, here()?.scene ?? scene) } catch { /* compiles lazily on first render */ }
    for (const o of culled) o.frustumCulled = true
  }
  // the other board's scene on show: the lights and the sky go with the player
  function showBoard(to) {
    where = to
    const sc = to === 'lovisa' ? lv.scene : scene
    sc.add(hemi, sun, sun.target, sky.moon, sky.moon.target, sky.stars, sky.dome, air)
    shadowLayers()
    sun.shadow.needsUpdate = true
    overlay.show(to === 'main'); lv?.overlay.show(to === 'lovisa')
    overlay.tip(null)
  }
  // the fade's colour over everything at once, clearing again
  function curtain() {
    if (reduce) return
    say(''); dropScenes(fade, true)
    fade.style.transition = 'none'; fade.classList.add('on'); void fade.offsetWidth
    fade.style.transition = ''; fade.classList.remove('on')
  }
  // ---------- the road to Lovisa (tripdrive.js) ----------
  let roadSnowShare = () => 1
  const tripGround = (x, z) => { const t = tripDrive.trip; return t && tripDrive.between(x, z) ? t.plan.ground(x - t.off[0], z - t.off[1]) : groundHere(x, z) }
  const tripDrive = createTripDrive({
    rect: S, where: () => where, body: () => fp.body,
    scene: w => w === 'lovisa' ? lv.scene : scene,
    async load() {
      const [{ createTripSteps }, rules] = await Promise.all([import('./trip.js'), import('./e18trip.js')])
      roadSnowShare = rules.roadSnowShare
      const trip = await spread(createTripSteps({ mainEdge: drawnY, low: curQuality === 'low', worker: chunkPool }), createBreather(3))
      // (the stretch nearest the player built first, so that its ground and its roads are made ready with the rest)
      const s = where === 'lovisa' ? rules.LEN : 0
      while (!trip.ready(s, 0)) { trip.work(s, 3); await new Promise(r => requestAnimationFrame(r)) }
      markCasters(trip.group)
      await warm(trip.group)
      tripOrigin = rules.OFFSET
      return { trip, rules }
    },
    lovisa: { ready: () => lvReady, load: () => loadLovisa(), unload: unloadLovisa },
    main: { ready: () => mainReady, load: loadMain, unload: unloadMain },
    show(to) {
      // (the train back finds the board left as the road left it: its view by the E18)
      views[where] = roadEnd(where)
      closeRoads()
      showBoard(to)
      cloudShade.origin[0] = to === 'lovisa' ? -tripOrigin[0] : 0; cloudShade.origin[1] = to === 'lovisa' ? -tripOrigin[1] : 0
    },
    shift: (dx, dz) => { fp.shift(dx, dz); sun.target.position.x += dx; sun.target.position.z += dz; sun.target.updateMatrixWorld() },
    renew: () => fp.renew(),
    rest: (board, on) => (board === 'lovisa' ? lv?.rest : mainRest)?.set(on),
    hold(on, to) { if (!on) return veilDown(); say(to === 'lovisa' ? 'Lovisa laddas…' : 'Borgå laddas…'); veilUp(to) },
    failed() { fp.leave(true); hooks.onTravelError?.(true, true) },
    arrived: to => hooks.onMap?.(to, true),
  })
  let tripOrigin = [0, 0], mainRest = null
  const tripView = { eye: camera.position, target: controls.target, dist: 0, night: 0, cap: Infinity, player: null }
  function drawTrip(dt, dist) {
    tripView.dist = dist; tripView.night = night; tripView.cap = winterCap(winterK, (here()?.winter ?? winter).fall) * UNITS
    tripDrive.update(dt, tripView)
  }

  // what the first-person places show of the map round them: scripts/storyview.js keeps it in files for the game's page
  // (index.html), which has the places
  const surroundings = () => ({
    height: drawnY, houses, garages, oldTown: oldPorvooHouses, church: places.sites?.cathedral ?? null, season, roads: L.roads, lanes, cv, G, idx, plant: localTrees,
    free: (x, z) => treeRoadD(x, z) > 1.99 && green.free(x, z, .5) && canPlant(x, z),
  })
  // ---------- where the player is, seen from above ----------
  const youMark = createYouMark(container, () => { if (!fp.active && !cine && !roadEd && !travelling) guest?.back() }), youAt = new THREE.Vector3()
  function markYou() {
    const you = fp.active || cine || roadEd || travelling || shooting ? null : guest?.you()
    if (!you || you.board !== where) { youMark.update(null); return }
    youAt.set(you.x, groundHere(you.x, you.z), you.z).project(camera)
    youMark.update(youAt, VW, VH, freeRect(VW, VH, cover), !inViewZ(youAt.z, camera))
  }

  // ---------- the ways in from the map ----------
  // the house and the levels are the page's own (index.html): out here there are only their doors, which the guest knows
  let doorPrompt = null
  function promptDoor(id) {
    if (id === doorPrompt) return
    doorPrompt = id
    hooks.onDoor?.(id ? guest.prompt(id) : null)
  }
  let talkTo = null
  const TALK_D = 9
  const talkNow = () => { const id = talkTo; if (!id) return; const q = upset.find(q => q.v.id === id); if (q) q.talk = false; hooks.onTalk?.(id) }
  const goIn = (id, by) => { if (id && guest) { promptDoor(null); guest.go(id, by) } }
  // on the main map: near a way in its prompt, on its step in; at the wheel only where one drives in
  function doors() {
    const body = guest && where === 'main' && fp.active && !travelling ? fp.body : null, at = !body ? null : fp.mode === 'walk' ? guest.placeAt(body.x, body.z) : fp.mode === 'drive' ? guest.driveAt?.(body.x, body.z, body.h) : null
    if (at?.enter) goIn(at.id, at.by); else promptDoor(at?.near ? at.id : null)
    // on foot by the villagers in the road: a word with them, once for each time they walk out
    const id = where === 'main' && fp.active && fp.mode === 'walk' && !travelling && !doorPrompt ? protests.near(fp.body.x, fp.body.z, TALK_D) : null, to = upset.find(q => q.v.id === id)?.talk ? id : null
    if (to !== talkTo) { talkTo = to; if (!doorPrompt) hooks.onDoor?.(to ? 'Prata' : null) }
  }

  function travel(to, now = false) {
    if (to === where) return Promise.resolve()
    // (on the way somewhere else: there first, then on)
    if (travelling) return goingTo === to ? travelling : travelling.then(() => travel(to, now))
    goingTo = to
    fp.leave(true)
    hooks.onTravelError?.(false)
    travelling = (async () => {
      say(to === 'lovisa' ? 'Tåget går till Lovisa…' : 'Tåget går till Borgå…')
      if (!now) hooks.onTravel?.(to)
      const shown = veilUp(to)
      if (!now) await Promise.all([shown, !reduce && new Promise(r => setTimeout(r, 450))])
      await (to === 'lovisa' ? loadLovisa(say) : loadMain())
      closeRoads()
      views[where] = { target: controls.target.clone(), pos: camera.position.clone() }
      fly = cine = null
      if (follow) { follow = null; hooks.onFollow?.(null) }
      showBoard(to)
      fp.travelled()
      tripDrive.moved()
      if (to === 'lovisa') unloadMain(); else unloadLovisa()
      const v = views[to]
      if (v) { controls.target.copy(v.target); camera.position.copy(v.pos); controls.update() }
      else setView(view(lv.home[0], lv.home[1], 330, .92, 0))
      hooks.onMap?.(to)
    })().catch(err => {
      console.error(err)
      hooks.onTravelError?.(true)
    }).finally(() => {
      veilDown()
      travelling = null
    })
    return travelling
  }

  // the network's node nearest the traffic graph's node at p (the debug tools' junctions are the graph's), and a node's
  // K name (debuglog.js nameNodes, as the debug mode's tags)
  const junctionNode = p => nodeAt(L.net.N, p)
  const kOfNode = nid => {
    const nd = L.net.N.nodes[nid]
    let best = '', bd = 6
    for (const n of nameNodes(L.net.graph.nodes)) { const d = Math.hypot(n.x - nd.x, n.z - nd.z); if (d < bd) { bd = d; best = n.id } }
    return best
  }
  const api = {
    // (a script that steps the world itself can have it held still from the start, before any frame runs with the
    // real clock's dt: globalThis.__startPaused, scripts/trafficbench.cjs, so a seeded run gives the same result)
    paused: !!globalThis.__startPaused,
    // frames drawn so far (scripts/junctionshot.cjs: a picture taken after the camera moved, not one left from before)
    drawn: 0,
    openRoads,
    closeRoads,
    fps: 0,
    cpuMs: 0,
    // the frame budget's step (budget.js STEPS: 0, all of it) and its frame rate
    get budget() { return { step: budget.step, fps: Math.round(budget.fps), on: budgetOn, ...budget.settings } },
    meta, N, L,
    get info() { return { calls: renderer.info.render.drawCalls ?? renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, waiting, planting, trees: forest.count } },
    debug: import.meta.env.DEV ? { protests, roadblocks, placing: () => (placing ??= makePlacing()), L, lanes, TIPS, weather, renderer, scene, camera, controls, terrain, roads, forest, yards, houses, houseMesh, sites, vehicles, infra, ways, pick, THREE, lovisa: () => lv, tabletop, watcher: hindharMan, signs, surroundings, labels: places.labels, landmarks, lotFloor, trees: localTrees, aprons: () => aprons } : null,
    setView,
    // first person (firstperson.js): 'walk', 'drive' or null; into it at (x, z) on the main map (as zooming in
    // does), into the car or out of it, and back to the map
    get walking() { const m = fp.mode; return m === 'walk' || m === 'drive' || m === 'crash' || m === 'boat' ? m : null },
    // the Esc just now freed the captured mouse (main.js): not one to go back by
    // (esc: when the Esc that ended the pause went down, if it is still held: mouselock.js)
    storyRest(on, esc) { keys.clear(); zoom.drop(); if (esc) mouseLock.escHeld(esc); mouseLock.want(!on && fp.active) },
    storyEscUp: () => mouseLock.escUp(),
    get mouseEscaping() { return mouseLock.escaping },
    // in where a way in is near
    goIn: () => doorPrompt ? goIn(doorPrompt) : talkNow(),
    // make({ scene, emit, ground, renew, map }) → the guest (above): it holds the clock from now on, unless its tod is null. renew(): its solids have changed;
    // map(): the main map as it is, for the GPS in the car (story/gps.js)
    host(make) { guest = make({ scene, emit, ground: drawnY, board: () => where, renew: () => fp.renew(), map: () => ({ cv, G, roads: L.roads, lanes, houses, garages, oldTown: oldPorvooHouses, church: places.sites?.cathedral, churchScale: globalThis.__church ?? 1, ways, motorway }) }); manualStart = null; fp.renew() },
    get guest() { return guest },
    // where the clock and the year have got to (climate.js)
    clock: () => ({ tod, year: yearT }),
    // (and where they have got to while the player was elsewhere: the map was kept, story/outing.js)
    setClock(c) { tod = c.tod; yearT = c.year; changeSeason() },
    // the browser has taken the graphics card from it: nothing more is drawn here
    get lost() { return !!renderer._isDeviceLost },
    // the car's speed in km/h while driving it, else null (main.js's speedometer)
    get driveSpeed() { return fp.speed },
    // Drivetrain readout for the driving HUD
    get driveBox() { return fp.driven?.box ?? null },
    // (the car driven is seen from its driver's seat)
    get cockpit() { return fp.cockpit },
    // the player's cars out on the map, by kind (walk.js SIZES), each { x, z, h, board } or null; and into one of them from the map
    // (prepareCars: first, for the kinds that will be out: null, or a promise when there is something to load)
    prepareCars: kinds => fp.prepare(kinds),
    setCars: at => fp.setCars(at),
    cars: () => fp.cars(),
    // the boat from the cabin (boatride.js): where it lies, or null for none (spare: where it is put if nobody could get to it there), and into it
    setBoat: (at, spare) => fp.setBoat(at, spare),
    boat: () => fp.boatAt,
    takeBoat: (instant = false) => !travelling && !cine && !roadEd && where === 'main' && fp.takeBoat(instant),
    driveCar: (kind, instant = false) => !travelling && !cine && !roadEd && fp.drive(kind, instant),
    // (yaw: the way to face; at once, without the dive from the map)
    enterWalk: (x, z, yaw = null, instant = false) => !travelling && !cine && !roadEd && fp.enter(x, z, yaw, instant),
    // where the player is, on foot, at the wheel or over the map, as JSON; and back there in a world just built, which is
    // what a setting that loads the page again needs (story/resume.js). Whether it could be done
    keep: () => ({ board: where, fp: fp.keep(), view: { target: (fp.mapView?.target ?? controls.target).toArray(), eye: (fp.mapView?.pos ?? camera.position).toArray() } }),
    async putBack({ board, fp: body, view: v }) {
      await travel(board === 'lovisa' ? 'lovisa' : 'main', true)
      if (where !== board) return false
      if (body) {
        // (out on the road between the boards: it has to be there first)
        if ((body.x < S.x0 || body.x > S.x1 || body.z < S.z0 || body.z > S.z1) && !await tripDrive.open()) return false
        return fp.putBack(body)
      }
      controls.target.fromArray(v.target); camera.position.fromArray(v.eye); controls.update()
      return true
    },
    // before going into first person from the map: a rise out of it still under way is over at once, and the board is that
    // one. A promise when that takes a while (the train), else null
    readyFor(board) {
      if (fp.active) fp.leave(true)
      return travelling || where !== board ? Promise.resolve(travelling).then(() => travel(board)) : null
    },
    // an ending or the like has the camera
    get filming() { return !!cine },
    toggleCar: () => fp.toggleCar(),
    toggleView: () => fp.toggleView(),
    leaveWalk: () => fp.leave(),
    walkState: () => fp.state(),
    // (now: at once, without the flight)
    home: now => now === true ? (fly = null, setView(where === 'lovisa' ? view(lv.home[0], lv.home[1], 330, .92, 0) : home())) : where === 'lovisa' ? flyTo(view(lv.home[0], lv.home[1], 330, .92, 0)) : flyTo(home()),
    // a place on the main map: from Lovisa the player is taken home first
    flyTo: async (x, z, dist, phi, theta) => { await travel('main'); flyTo(view(x, z, dist, phi, theta)) },
    // a place by latitude and longitude
    flyToLatLon: (lat, lon, dist = 200, phi = .9, theta = 0) => { const [x, z] = project(S, lat, lon); flyTo(view(x, z, dist, phi, theta)) },
    // go to the other board: 'main' or 'lovisa'
    travel: to => travel(to),
    get where() { return where },
    // Albert sabotages Lovisa's power station and the data centre: the camera goes to Lovisa to watch it burn
    async albert() {
      await travel('lovisa')
      if (!lv) return
      if (lastG) lv.sync(lastG, lovisaOk())
      flyTo(view(lv.SITES.dc[0] + 20, lv.SITES.dc[1] + 40, 260, .9, .5), 2.6)
    },
    get night() { return night },
    // what the camera hears (world/listen.js), with the eased night and winter so the sound crossfades with the light
    hear(dc) {
      const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), l = Math.hypot(r.x, r.z) || 1, p = camera.position
      const out = (where === 'lovisa' ? lv.listen : listen)(controls.target.x, controls.target.z, p.distanceTo(controls.target), r.x / l, r.z / l, [p.x, p.y, p.z], where === 'lovisa' || !dc ? 0 : sites.dcs.map(d => [d.position.x, d.position.z]))
      out.night = night; out.winter = winterK
      // (the cars and trucks round the camera, and how much of it all comes into the car one sits in)
      const dist = p.distanceTo(controls.target)
      heardNow.length = 0; (where === 'lovisa' ? lv.vehicles : vehicles).nearVehicles(p.x, p.z, p.y, earReach(dist), heardNow, 400)
      out.cars = trafficEar(heardNow, p, r.x / l, r.z / l, dist)
      out.cabin = fp.active && fp.mode === 'drive' && fp.cockpit ? 1 : 0
      out.rain = weather.rain; out.thunder = weather.thunder; out.autumn = autumn.value
      return out
    },
    // developer mode on or off (main.js DEV): shift-click sends a vehicle home, B shows the collision boxes
    setDev(on) { dev = !!on; if (!dev) vehicles.showBoxes(false) },
    // the panel's cover (main.js): now skips the slide
    setCover(c, now = false) { if (shooting) return; coverTo = { ...c }; if (now) { cover = { ...c }; frameView() } },
    setWeather(mode) { weather.setMode(mode) },
    setTime(mode) {
      if (!TIME_MODES.includes(mode) || mode === timeMode) return
      manualStart = mode === 'cycle' ? null : tod
      timeMode = mode
    },
    setSeason(mode) { if (!SEASONS.includes(mode)) return; seasonMode = mode; changeSeason() },
    setTimeOfDay(v) { manualStart = null; tod = v },
    // where the map begins, as a glide to it has it (glide.js): in a free part { w, h } of the window, or with cover over it; and how wide the camera sees, degrees
    homePose({ cover: c, ...room } = {}) { const { target: [x, y, z], dist, phi, theta } = home(room.w ? room : viewWindow(VW, VH, c ?? coverTo).free); return { x, y, z, dist, phi, theta } },
    get aspect() { return VW / VH },
    // the next frame at ms on a clock that is the film's own (opts.capture)
    captureFrame: ms => frame(ms),
    get scene() { return scene },
    get renderer() { return renderer },
    setLens(fov) { if (camera.fov !== fov) { camera.fov = fov; frameView() } },
    // for scripted footage: fn(dt) returns a view { target, dist, phi, theta } every frame; null hands the camera back
    cinematic(fn) { cine = fn },
    // the follow chip's arrows: the next (dir 1) or previous (-1) kind of vehicle
    followCycle,
    setAutoFollow(on) { autoFollow = !!on },
    stopFollow() { follow = null; if (fly) fly.follow = null },
    // debug mode's tools (main.js DEV_TOOLS): the junction they act on (debugmode.js selected: { id, name }), n
    // vehicles of a kind summoned to it (vehicles.js debugSummon; 'bil': background cars queued up each arm), all of
    // them gone again, and queues of background cars standing on every way into it (debugQueue)
    debugSelected() { const j = dm.selected(); return j && { id: j.id, name: j.name } },
    // ----- the junction editor (src/devtools/junctionedit.js, developer mode): the junction it acts on (the selected one, as
    // the debug tools'), its shape drawn top-down (junctionplot.js), and its tuning (junctiontune.js) tried out live
    // (nid: that node instead, as junctionList gives it: the editor's own page and its Föregående/Nästa)
    junction(nid) {
      const j = nid == null ? dm.selected() : api.junctionList().find(r => r.nid === nid)
      const nd = j && (nid == null ? junctionNode(j.node.p) : L.net.N.nodes[nid])
      if (!nd) return null
      return {
        nid: nd.id, kid: nid == null ? j.id : j.kid, name: j.name, x: nd.x, z: nd.z, key: nd.tuneKey ?? keyOf(nd.x, nd.z),
        round: nd.tune?.round ?? 1, cornerTunes: { ...nd.tune?.corners }, move: [...(nd.moved ?? [0, 0])],
        corners: (L.net.shapes[nd.id]?.corners ?? []).map((c, i) => ({ i, from: c.from, to: c.to, ...bends(c.pts) })),
      }
    },
    // every junction on the main map in K order (debuglog.js nameNodes: roundabouts, lights and three arms or more; not
    // two roads meeting end to end), each with its network node: { nid, kid, name, kind }
    junctionList: () => where === 'main' ? junctionList(L.net.graph.nodes, L.net.N) : [],
    junctionPlot(nid, R = 30, size = 600) {
      const nd = L.net.N.nodes[nid]
      return nd ? plotSvg(L.net.N, L.net.shapes, [nd.x, nd.z], R, { size, pick: nid, label: id => kOfNode(id) }) : ''
    },
    // (round, corners: { i: times }, move: [dx, dz] from where the import put it; the network changed and drawn again
    // as the road tool's changes are, the traffic's graph with it)
    tuneJunction(nid, { round = 1, corners = {}, move = [0, 0] } = {}) {
      const nd = L.net.N.nodes[nid]
      if (!nd || where !== 'main') return false
      nd.tuneKey ??= keyOf(nd.x, nd.z)
      nd.tune = { round, corners: { ...corners } }
      const was = nd.moved ?? [0, 0], dx = move[0] - was[0], dz = move[1] - was[1]
      nd.moved = [move[0], move[1]]
      applyRoad(N => {
        const segs = Object.values(N.segs).filter(s => s.a === nid || s.b === nid).map(s => s.id)
        moveNode(N, nd, dx, dz)
        return { changed: dx || dz ? segs : [], nodes: [nid] }
      })
      return true
    },
    // ----- pictures of a place (scripts/junctionshot.cjs): the camera set straight over (x, z), north up, near enough
    // that R units each way fill the shorter side (tilt: radians from straight down), nothing followed or flying and no vehicle taking the view
    // (the whole canvas framed: no panel's cover offsetting the view, and none taken from main.js after)
    shotAt(x, z, R = 30, tilt = 0) {
      follow = null; fly = null; autoFollow = false
      shooting = true; cover = {}; coverTo = {}; frameView()
      const half = Math.min(Math.tan(camera.fov * Math.PI / 360), Math.tan(camera.fov * Math.PI / 360) * camera.aspect)
      setView(view(x, z, Math.max(controls.minDistance, R / half), Math.max(controls.minPolarAngle, tilt), 0))
    },
    // ----- looking round (scripts/look.js): the camera held at { x, z, up (over the ground), yaw, pitch, fov (degrees),
    // dist (0: stood there; else that far back from there, looking at it) } on the board on show until lookFrom(null)
    lookFrom(p) {
      wake(4000)
      if (!p) { heldCam = null; return null }
      if (fp.active) fp.leave(true)
      follow = null; fly = null; autoFollow = false
      shooting = true; cover = {}; coverTo = {}
      camera.fov = p.fov ?? 60; frameView()
      const ground = groundHere(p.x, p.z)
      const at = heldPose({ ...p, y: ground + (p.up ?? 0) }, groundHere, (e, d, max) => rayGround(e, d, groundHere, max))
      heldCam = { eye: new THREE.Vector3(at.eye.x, at.eye.y, at.eye.z), target: new THREE.Vector3(at.target.x, at.target.y, at.target.z) }
      return { x: at.eye.x, y: at.eye.y, z: at.eye.z, ground }
    },
    // where (x, z) is on the picture, -1..1 each way (0, 0: the middle), and whether anything else has the camera
    shotCheck(x, z) {
      camera.updateMatrixWorld()
      const v = new THREE.Vector3(x, groundHere(x, z), z).project(camera)
      return { at: [v.x, -v.y], following: !!follow, flying: !!fly, cine: !!cine, where, drawn: api.drawn }
    },
    // the junction plot (junctionplot.js) drawn through the camera onto the picture: w × h pixels, transparent
    shotOverlay(nid, R = 30, w, h) {
      const nd = L.net.N.nodes[nid]
      if (!nd) return ''
      camera.updateMatrixWorld()
      const v = new THREE.Vector3()
      const proj = (x, z) => { v.set(x, groundHere(x, z), z).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] }
      return plotSvg(L.net.N, L.net.shapes, [nd.x, nd.z], R, { proj, w, h, pick: nid, label: id => kOfNode(id) })
    },
    // the map editor's mode ('roads', 'new', 'type', 'houses', 'height', 'remove', 'mark' or null: off), undoing its last edit, and the edits made since load
    mapEditMode(m) {
      if (where !== 'main') return false
      mapDrag ??= createMapDrag({ el, controls, scene, ground: groundUnder, yAt: (x, z) => L.height(x, z), pick: mapPick, drop: mapDrop, place: placeHouse, onChoose: t => hooks.onMapChoose?.(t && { name: t.name, w: t.w, d: t.d, fixed: t.fixed, keep: t.keep, road: t.road }), net: () => L.net.N,
        half: sg => halfOf(sg) - 1.5, marks: mapMarks, addPoint: mapAddPoint, onAdding: on => hooks.onMapAdding?.(on),
        lift: (dy, t) => hooks.onMapLift?.(dy, t), plan: planNew, build: buildNew, meets: meetsRoad, reach: () => Math.max(1.5, camera.position.distanceTo(controls.target) * .012), onDraw: s => hooks.onMapDraw?.(s), onMark: pts => hooks.onMapMark?.(pts.map(p => p.map(v => Math.round(v * 10) / 10))) })
      mapDrag.setMode(m || null)
      return true
    },
    // the next click on a road puts a point on it (Lägg till punkt)
    mapEditAdd(on) { mapDrag?.setAdding(on); return !!mapDrag?.adding },
    // Ny väg: the kind of road drawn (NEW), and what the panel's buttons do ('done': build it, 'back': the last point
    // off, 'stop': none of it)
    mapNewKind(k) { if (NEW[k]) mapDrag?.setKind(k) },
    mapDraw(what) { mapDrag?.draw(what) },
    // Nytt hus: the kind to put down; and Hus's and Nytt hus's buttons ('left', 'right', 'bigger', 'smaller', 'gone')
    mapHouseKind(k) { if (NEW_HOUSES[k]) mapDrag?.setHouse(k, ...sizeOf(k)) },
    mapAdjust(what) { mapDrag?.adjust(what) },
    // Vägtyp: the kind a road clicked becomes (NEW), and whether its whole street does
    mapTypeTo(k, all) { if (NEW[k]) { typeTo = k; typeAll = !!all } },
    mapEditUndo() {
      const u = undo.pop()
      if (!u) return false
      mapDrag?.choose(null)
      u.back()
      // (a road put back may be in a garage's way, or no longer)
      rehouse([])
      for (const l of u.lists ?? [u.list]) local.main[l].pop()
      hooks.onMapEdit?.(local)
      return true
    },
    mapEditsLocal: () => local,
    // (how many of the edits can be undone: those made since the page was loaded; and those that found nothing at load)
    mapEditUndoable: () => undo.length,
    mapEditsMissedAll: () => [...missedEdits, ...missedRoads],
    mapEditsMissed: () => missedEdits.filter(e => JSON.stringify(local.main).includes(JSON.stringify(e))),
    // ----- the map check (src/devtools/mapcheck.js): the map's squares (mapchunks.js), the view straight over one with its edge
    // drawn, the marks put on the map, and what lies at a point: { k (the junction near it), street, type }
    mapChunks: () => mapChunks(S, L.net.N),
    mapSquare(c, now = false) {
      wake(2000)
      mapMarksDrawn ??= createMapMarks(scene, (x, z) => L.height(x, z))
      mapMarksDrawn.square(c)
      if (!c) return
      const half = Math.min(1, camera.aspect) * Math.tan(camera.fov * Math.PI / 360), v = view(c.x, c.z, CHUNK / 2 * 1.06 / half, controls.minPolarAngle, 0)
      follow = null
      if (now) { fly = null; setView(v) } else flyTo(v, .9)
    },
    mapMarks(list) { (mapMarksDrawn ??= createMapMarks(scene, (x, z) => L.height(x, z))).marks(list) },
    mapFly([x, z], dist = 90) { flyTo(view(x, z, dist, .45, 0), .9) },
    mapWhere(p) {
      const N = L.net.N, hit = roadNear(N, p, 25), nd = nodeNear(N, p, 40)
      return { k: (nd && kOfNode(nd.id)) || null, street: hit?.seg.street ?? null, type: hit?.seg.type ?? null }
    },
    mapTrees(on) { forest.group.visible = on; wake() },
    // the map check's page: the map alone, no traffic, drawn only when something changes (still)
    mapStill() {
      if (still) return
      still = true
      vehicles.root.visible = false
      for (const t of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'click', 'input', 'resize']) window.addEventListener(t, () => wake(), { capture: true, passive: true })
      wake(8000)
    },
    mapRoads: () => Object.values(L.net.N.segs).map(s => ({ type: s.type, pts: s.pts })),
    // every kerb corner on the map still too tight, kinked or crossing another junction's, worst first
    junctionTight: () => tightCorners(L.net.N, L.net.shapes).map(r => { const nd = L.net.N.nodes[r.nid]; return { nid: r.nid, i: r.i, what: r.what, x: nd.x, z: nd.z, k: kOfNode(r.nid) } }),
    // the view onto a node, from above (then the junction nearest its middle, so this one, is the one the tools act on)
    junctionGo(nid) { const nd = L.net.N.nodes[nid]; if (nd) flyTo(view(nd.x, nd.z, 60, .35, Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z))) },
    debugSummon(kind, n = 10) { const j = dm.selected(); return j ? vehicles.debugSummon(kind, j.node, n) : 0 },
    debugUnsummon: () => vehicles.debugUnsummon(),
    debugSummoned: () => vehicles.summonedCount,
    debugQueueAll(n = 8) {
      const j = dm.selected()
      if (!j) return 0
      const ids = [...new Set(j.node.m.map(m => m.id))]
      return ids.reduce((a, id) => a + vehicles.debugQueue(id, ids.find(o => o !== id) ?? id, n).length, 0)
    },
    // what is followed now (or being flown to, to follow): for scripts and tests
    get followed() { return following() },
    // (for the vehicles' pieces of the port: what can be followed, and an event to go and look at)
    followable, eventAt,
    // a gravel run to Hax, and the truck breaking down on the way; Pedro sabotages Jokerit's dump truck i
    // Kreppelby's night cruise: night falls, and old cars cruise the street past the towers for dur seconds
    cruise(dur) {
      if (!infra.routes.cruise) return
      vehicles.cruise.go(dur)
      snowifyScene(scene)
      // (in the story's game the hour is the story's: they cruise by day too)
      if (!guest) cruiseNight = performance.now() / 1000 + dur
      sites.beacon(...KREPPELBY, 0xff5fa8)
      if (autoFollow) eventAt(vehicles.cruise.list[0], 70)
      else if (!reduce) flyTo(view(KREPPELBY[0], KREPPELBY[1], 120, .95, .45), 2.5)
    },
    haxGo: dur => { vehicles.hax.go(dur); if (autoFollow) eventAt(vehicles.hax.obj) },
    haxBreak: () => { if (vehicles.hax.break()) eventAt(vehicles.hax.obj) },
    jokeritCrash: i => eventAt(vehicles.dumpers.destroy(i)),
    // debug mode's stress test: more background cars (debug.js)
    setStress(k) { vehicles.setStress?.(k) },
    // debug mode (main.js, src/devtools/debug.js): the collision boxes, the roads and routes, the marks and the traffic log
    setDebug: on => dm.set(on),
    debugStats: (held = 10) => dm.stats(held),
    debugLog: (meta, details) => dm.log(meta, details),
    debugLogClear: () => dm.clear(),
    // (for scripts, the dev tools' fast-forward: the main board's traffic on by secs of world time in steps of dt, as
    // fast as it computes, not drawn, with the debug log kept as in play. The world stands still between calls while
    // paused is set, so a script steps it alone: api.paused = true, then debugStep as often as it likes)
    debugStep(secs, dt = 1 / 30) {
      for (let u = 0; u < secs; u += dt) {
        clock += dt
        vehicles.update(clock, dt, reduce, night)
        dm.sample(clock, dt)
      }
    },
    // (for scripts: a queue of cars on a road, back from the junction with another, and how many have not yet passed it:
    // vehicles.js debugQueue)
    debugQueue: (id, toward, n) => vehicles.debugQueue(id, toward, n),
    debugQueueLeft: ids => vehicles.debugQueueLeft(ids),
    debugQueueState: ids => vehicles.debugQueueState(ids),
    debugClaims: (x, z) => vehicles.debugClaims(x, z),
    debugLights: () => vehicles.lightsList?.() ?? null,
    debugReport: () => dm.report(),
    debugShot: (maxW = 1600) => dm.shot(maxW),
    showBoxes: on => vehicles.showBoxes(on),
    debugRoads: () => where === 'lovisa' ? { L: lv.L, infra: lv.infra } : { L, infra },
    debugVehicles: () => vehicles,
    backend,
    setDynamicRes(on) { dynamicRes = !!on; budget = newBudget(); applyBudget() },
    setQuality(q) {
      const low = q === 'low', was = curQuality
      curQuality = low ? 'low' : 'high'
      // (each quality has steps of its own: it starts again from all of it)
      if (curQuality !== was) budget = newBudget()
      applyBudget()
      renderer.setPixelRatio(pixelRatio())
      resize()
      const shadowOn = !low
      renderer.shadowMap.enabled = shadowOn
      sun.castShadow = shadowOn
      if (shadowOn) sun.shadow.needsUpdate = true
      scene.environmentIntensity = shadowOn ? .5 : 0
      setParallax(!low)
      terrain.setQuality(low)
      forest.setQuality(low)
      plants?.setQuality(low)
      yards?.setQuality(low)
      roads.setQuality(low)
      winter.setQuality(curQuality)
      globe.setQuality(curQuality)
      emit.setQuality(curQuality)
      sky.setQuality(curQuality)
      markCasters(scene)
      lv?.setQuality(curQuality)
      tripDrive.trip?.setQuality(curQuality === 'low')
    },
    screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera), r = el.getBoundingClientRect(); return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height } },
    label: (...a) => overlay.label(...a),
    unlabel: id => overlay.unlabel(id),
    tip: (...a) => overlay.tip(...a),
    sync,
    place,
    get placing() { return placeTool },
    pop: (pos, text, cls) => overlay.pop(pos, text, cls),
    kuvert: () => sites.envelope(),
    // a lobster dinner with the council at the town hall
    dinner() { sites.beacon(...SITES.townhall, 0xe4b45c) },
    // a Laxfest in Saxby, by the rapids below Strömsberg
    laxfest() { sites.party(28, SITES.laxfest, 'lax'); sites.beacon(...SITES.laxfest, 0xe9b8a8); look(SITES.laxfest[0] - 12, SITES.laxfest[1], 110) },
    benkkuFall() { sites.benkkuFall(); look(sites.benkkuObj.position.x, sites.benkkuObj.position.z, 80) },
    // a beacon over where a project is built (the dump trucks' jobs come with them, issue #142)
    project(id) {
      // (the dump trucks drive to its building site for a while; from the airport's terminal on it needs them no more:
      // its dirt roads and digs are gone then, infra.js haulRoads)
      const job = infra.routes.jobs[id]
      if (job && id !== 'p_air3' && id !== 'p_air4') vehicles.dumpers.job(job, 480)
      if (id === 'p_air3') for (const k of ['p_air1', 'p_air2']) if (infra.routes.jobs[k]) vehicles.dumpers.endJob(infra.routes.jobs[k])
      showHauls()
      const at = !putting && PROJECT_AT[id]?.()
      if (at) sites.beacon(at[0], at[1])
    },
    // the airport's last step: the terminal and the runway go up, then the plane takes off and the camera follows it
    async buildAirport() {
      await travel('main', true)
      flyTo(view(AIR.x, AIR.y + 45, 330, .88, 0), 2.4)
      await sites.buildAirport(reduce ? .3 : 7)
      vehicles.plane.show(true)
      overlay.label('air', 'Helsingfors-Tjusterby flygplats', AIR.x, AIR.y + 63, 'big')
      airState.air = 'done'
      if (!reduce) { follow = vehicles.plane.obj; hooks.onFollow?.('flyg') }
    },
  }
  setView(home())
  mainRest = createRest(scene, [hemi, sun, sun.target, sky.moon, sky.moon.target, sky.stars, sky.dome, air])
  // The groups whose every object stands where its geometry is (no position, turn or scale of its own: the terrain, road,
  // forest and house chunks, the sea), about 1100 objects: the walk over the scene each frame (scenewalk.js) passes them
  // by, their matrices all the identity they start as. Every 2 s each is looked at again, and one where
  // something has been moved since is walked as before (checkStill).
  const STILL = new Set(['roads', 'ground', 'forest', 'houses', 'lanes', 'sea', 'lakes and rivers', 'oldPorvoo', 'porvooBridges', 'bales', 'crops', 'beach things', 'rocks'])
  const stills = scene.children.filter(o => STILL.has(o.name))
  const identity = m => { const e = m.elements; for (let i = 0; i < 16; i++) if (e[i] !== (i % 5 === 0 ? 1 : 0)) return false; return true }
  const unmoved = o => (o.matrixAutoUpdate || identity(o.matrix)) && o.position.x === 0 && o.position.y === 0 && o.position.z === 0 && o.quaternion.x === 0 && o.quaternion.y === 0 && o.quaternion.z === 0 && o.scale.x === 1 && o.scale.y === 1 && o.scale.z === 1 && !o.matrixWorldNeedsUpdate
  const allUnmoved = g => { let ok = true; g.traverse(o => { if (ok && !unmoved(o)) ok = false }); return ok }
  for (const g of stills) if (allUnmoved(g)) g.matrixWorldAutoUpdate = false
  checkStill = () => { for (const g of stills) if (!g.matrixWorldAutoUpdate && !allUnmoved(g)) { g.matrixWorldAutoUpdate = true; if (import.meta.env.DEV) console.warn(`world: something in '${g.name}' moved; its matrices are updated every frame again`) } }
  // (and the casters' layer over all of it, the frozen and hidden parts the walk passes by too)
  const checkStill0 = checkStill
  checkStill = () => { checkStill0(); markCasters(scene) }
  // Pre-compile WebGPU/WebGL 2 pipelines while the loading veil is still up to avoid a first-frame stall
  markCasters(scene); shadowLayers()
  walkMatrices(scene)
  try { await renderer.compileAsync?.(scene, camera) } catch { /* compiles lazily on first render */ }
  if (opts.capture) last = 0; else requestAnimationFrame(frame)
  // (?bench: the production build's benchmark, tests/browser/performance.pw.js, reads fps, cpuMs and info)
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('bench')) window.__world = api
  return new Proxy(api, { get: (t, k) => k in t ? t[k] : typeof k === 'string' && k !== 'then' ? noop : undefined })
}
