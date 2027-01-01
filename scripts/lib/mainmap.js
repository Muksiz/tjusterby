// The main map as the game builds it (src/world/index.js), headless: the map's network, ground and places from
// public/map/main/, the game's places used on it, the car parks' roads laid, the player's road actions replayed, and
// the land the road code asks for (roadland.js), with the parks and the traffic lights as the world gives them. No DOM.
//
// - buildMain({ actions }): a fresh one, { S, meta, places, base, N, L, natural, water, laid }.
// - mainMap(): the same without actions, built once and shared until restoreMap().
// - mainRoutes(M = mainMap()): the fleets' routes on it, as index.js builds them, the tips and digs moved onto it
//   (fleet.js placeDirt; cached for mainMap()'s).
// - mainBoard({ actions, fields }): a fresh map with its fleets' routes and vehicles, the vehicles bought: { L, scene,
//   infra, vehicles } (what roadtool.js applyLive takes). fields: the farm fields for the tractors (none otherwise).
// - mainSea(M = mainMap()): the sea's distance field on it (L.sdf) and the fishing spot moved to open water, as
//   index.js does.
// - restoreMap(): puts back the shared tables these change (call it in afterAll).
//
// Water is the ground under sea level here: the game reads it from the ground picture, which needs a canvas. There
// are no fields (the ground picture too).
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three'
import { MAPS } from '../../src/world/scale.js'
import { makeGrid, unpackHeights } from '../../src/world/ground.js'
import { placeHamari } from '../../src/world/hamari.js'
import { useGamePlaces } from '../../src/world/game.js'
import { layAll, parksOn, tuckRingArms } from '../../src/world/lots.js'
import { roadLand } from '../../src/world/roadland.js'
import { levelJunctions } from '../../src/world/junctiongrade.js'
import { tuneNet, movedPlaces } from '../../src/world/junctiontune.js'
import { editNet, editHouses, editLanes, lateRoads, lastRoads } from '../../src/world/mapedit.js'
import { clearOfMotorway, reroute, strandedLanes } from '../../src/world/roadclear.js'
import { easeKinks, followRoads } from '../../src/world/roadkinks.js'
import { levelPads, padsOf } from '../../src/world/level.js'
import { lotPads, lotBeds } from '../../src/world/sights.js'
import { homesteadPads } from '../../src/world/homestead.js'
import { playerHomePads, withPlayerHomeDrive } from '../../src/world/playerhome.js'
import { ROAD_UP } from '../../src/world/ground.js'
import { streets, cloneNet, setRoadActions, replay, keepWhole, streetNet } from '../../src/world/roadgraph.js'
import { pickLights } from '../../src/world/junctions.js'
import { SITES, DC_SPOTS, TJ, OLD_AT, oldAt, TIPS, HAULS, sitePads, siteGround, snigelLevel } from '../../src/world/land.js'
import { seaSdf, fishSpot } from '../../src/world/sea.js'
import { FISH_SPOT } from '../../src/world/fishspot.js'
import { AIR, KREPPELBY } from '../../src/world/data.js'
import { setBoard, BOARD, clipToBoard } from '../../src/world/geo.js'
import { railway, placeStations, isStation } from '../../src/world/railway.js'
import { layStationRoads } from '../../src/world/stationroads.js'
import { roadSurface, waterOf } from '../../src/world/board.js'
import { createRoadblocks } from '../../src/world/protestplan.js'
import { finish } from '../../src/world/slices.js'
import { routeKit } from '../../src/world/infra.js'
import { faceStreets, placeDirt, fleetRoutes, fleetRoutesSteps, junctionRoutes } from '../../src/world/fleet.js'
import { placeStop, busRoutes, busRoutesSteps } from '../../src/world/buses.js'
import { planner, smallStreets, byLimit } from '../../src/world/ways.js'
import { levelPlot, onPlot, cutPlot } from '../../src/world/airport.js'
import { buildVehicles } from '../../src/world/vehicles.js'
import { planTown, dirtClear } from '../../src/world/townplan.js'
import { planRefinery, closeRefineryRoad, clipLanes } from '../../src/world/refinery.js'
import { CATHEDRAL_HILL } from '../../src/world/props.js'
import { GLOBE_AT } from '../../src/world/globeplan.js'
import { cutHammars } from '../../src/world/cuts.js'
import { oldTownLanes } from '../../src/world/oldstreets.js'
import { laneList, laneIndex } from '../../src/world/lanes.js'
import { motorwayOf } from '../../src/world/motorway.js'
import { mapLimits, townAt, HEAVY } from '../../src/world/speeds.js'

export const ROOT = new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
export const DIR = ROOT + 'public/map/main/'
export const S = MAPS.main

let keep = null, shared = null, sharedRoutes = null
const files = {}
const file = (name, read) => files[name] ??= read(DIR + name)

export function buildMain({ actions = [] } = {}) {
  keep ??= { fish: { ...FISH_SPOT }, tips: structuredClone(TIPS), hauls: structuredClone(HAULS), sites: structuredClone(SITES), dc: structuredClone(DC_SPOTS), tj: [...TJ], air: [AIR.x, AIR.y], krep: [...KREPPELBY], f: OLD_AT.f, board: { ...BOARD } }
  setRoadActions({})
  setBoard(S)
  const meta = file('meta.json', f => JSON.parse(readFileSync(f, 'utf8')))
  const places = file(meta.places, f => {
    const p = JSON.parse(readFileSync(f, 'utf8'))
    placeHamari(p.game)
    placeStations(p.game)
    if (p.game.cathedral) {
      p.sites.cathedral = [...CATHEDRAL_HILL]
      p.game.cathedral = CATHEDRAL_HILL.slice(0, 2)
      p.rooms.cathedral = 25
    }
    return p
  })
  useGamePlaces(S, structuredClone(places.game ?? {}))
  if (places.sites?.kungsporten) SITES.kungsA = places.sites.kungsporten[2]
  const H = meta.height
  const raw = file(H.file, f => {
    const raw = readFileSync(f), hb = H.deflated ? inflateSync(raw) : raw
    return makeGrid(H, unpackHeights(new Int16Array(hb.buffer, hb.byteOffset, hb.byteLength / 2), H.w, H.d, false), .01).at
  })
  const water = (x, z) => raw(x, z) <= 0
  let natural = raw
  const base = file(meta.roads, f => JSON.parse(readFileSync(f, 'utf8')))
  // as index.js: the roads into the roundabouts tucked under their rings, the car parks' roads laid, the player's
  // roads replayed
  const N = cloneNet(base)
  // (as index.js: the junctions tuned in the junction editor)
  tuneNet(N, 'main')
  // (and the map editor's roads, mapedit.js)
  const missedRoads = editNet(N, 'main')
  const rerouted = reroute(N)
  clearOfMotorway(N)
  const eased = easeKinks(N)
  // (as index.js: the streets across the airport's plot and in the flood's way marked, the fleets' routes keep off them)
  const cuts = [cutPlot(N).cut, cutHammars(N)]
  // (as index.js: Hamnvägen ends at the refinery's gate)
  closeRefineryRoad(N)
  tuckRingArms(N)
  // (as index.js: fitted on a copy first, the ground levelled under the places where they stand, then laid for real)
  // (as index.js: Östbanan's bed in the ground, railway.js)
  const line = railway({ ground: natural, wetAt: pictureWater(meta) })
  natural = line.height(natural)
  const fitted = layAll(cloneNet(N), { rect: S, natural, water, game: places.game })
  natural = levelPads(natural, [...padsOf(places.game, places.rooms).filter(p => !isStation(p.key)), ...homesteadPads(N, ROAD_UP), ...playerHomePads(N, ROAD_UP), ...lotPads()], { water }).height
  // (Snigel's lot levelled where the lots put it, before its road is laid on the ground: land.js siteGround, at its
  // roundabout's height)
  const snigelY = snigelLevel(fitted, N)
  natural = siteGround(natural, snigelY)
  const laid = layAll(N, { rect: S, natural, water, game: places.game, again: fitted })
  // (the ground levelled under Snigel's lot, where the lots put it: land.js sitePads)
  N.pads = [...sitePads(natural, snigelY), ...lotBeds(ROAD_UP)]
  const env = { ground: natural, water, waterY: () => 0 }
  layStationRoads(N, line.stations, env)
  // (as index.js: the map editor's roads taken away and built)
  lateRoads(N, 'main', undefined, env, missedRoads)
  eased.push(...easeKinks(N))
  tuckRingArms(N)
  keepWhole(N)
  const wholeNet = actions.length ? streetNet(N) : null, wholeWeight = wholeNet ? smallStreets(wholeNet.roads, N) : null
  // (as index.js: the streets across the airport's plot and in the flood's way marked, the fleets' routes keep off them)
  replay(N, actions, env)
  // (as roads.js buildRoads: every junction levelled before the streets are read)
  levelJunctions(N)
  lastRoads(N, 'main')
  const L = roadLand(N, streets(N), { natural, water })
  // Östbanan's line where the game lays it (index.js), what a road can't be built across but over its tunnels
  L.railLine = clipToBoard(line.line, 0)
  L.railY = line.railY; L.railD = line.railD
  L.net.env = { ...env, rail: (x, z) => L.railD(x, z) }
  const { parks, meets } = parksOn(L.roads, laid)
  Object.assign(L.map, { parks, meets, works: [], lights: pickLights(L.net.graph, N, L.roads), home: TJ, carEvery: 360, haxRoad: 'Haxvägen' })
  roadSurface(L)
  const cutNames = new Set(cuts.flatMap(c => c.names))
  const cutIds = new Set(L.roads.filter(r => cutNames.has(r.name)).map(r => r.id))
  const allLanes = laneList(file(meta.lanes, f => JSON.parse(readFileSync(f, 'utf8'))))
  editLanes(allLanes, 'main')
  followRoads(allLanes, eased)
  const stranded = strandedLanes(allLanes, rerouted)
  const lanes = allLanes.filter(l => !stranded.includes(l))
  L.laneD = laneIndex(withPlayerHomeDrive(clipLanes(oldTownLanes(lanes, CATHEDRAL_HILL)), N)).dist
  // (what world/vehicles.js reads besides: the runway's height, and the fields: none here)
  Object.assign(L, { airH: levelPlot(natural).airH, fields: [] })
  return { S, meta, places, base, N, L, natural, water, laid, wholeNet, wholeWeight, cutIds, stranded }
}

export const mainMap = () => shared ??= buildMain()

// water as the game has it (board.js waterOf): from the ground picture, the brooks and rivers too
// (its kinds, a byte a pixel, and its frame: pictureKinds)
export function pictureKinds(meta) {
  const G = meta.ground
  const idx = file(G.file, f => {
    // (an 8-bit RGBA PNG, not interlaced: the kind is each pixel's red)
    const png = readFileSync(f), chunks = []
    for (let p = 8; p < png.length; p += png.readUInt32BE(p) + 12) if (png.toString('latin1', p + 4, p + 8) === 'IDAT') chunks.push(png.subarray(p + 8, p + 8 + png.readUInt32BE(p)))
    // (a channel is filtered by its own bytes alone, so the red is read without the other three)
    const raw = inflateSync(Buffer.concat(chunks)), w = G.w, row = w * 4, out = new Uint8Array(w * G.h)
    for (let j = 0; j < G.h; j++) {
      const at = j * (row + 1), type = raw[at], o = j * w
      for (let i = 0; i < w; i++) {
        const v = raw[at + 1 + i * 4], a = i ? out[o + i - 1] : 0, b = j ? out[o - w + i] : 0
        if (type === 0) out[o + i] = v
        else if (type === 1) out[o + i] = v + a
        else if (type === 2) out[o + i] = v + b
        else if (type === 3) out[o + i] = v + ((a + b) >> 1)
        else {
          const c = i && j ? out[o - w + i - 1] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
          out[o + i] = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)
        }
      }
    }
    return out
  })
  return { idx, G }
}
function pictureWater(meta) {
  const { idx, G } = pictureKinds(meta)
  return waterOf(idx, G).water
}

// the houses and places as index.js lays them out (townplan.js), Borgå's cathedral moved to its hill
export function mainTown(M) {
  const places = M.places
  const hlist = file(M.meta.houses, f => JSON.parse(readFileSync(f, 'utf8'))).map(r => [...r])
  // (as index.js: the houses the map editor moved, mapedit.js)
  editHouses(hlist, 'main')
  return planTown({ places, hlist, water: pictureWater(M.meta), L: M.L, laidLots: M.laid, refPlan: planRefinery(), globeAt: oldAt(...GLOBE_AT), moved: movedPlaces(M.N), stranded: M.stranded })
}

// (each routes' kit and street planner, for the summoned vehicles' ways: mainBoard's infra.junctionRoutes)
const kits = new WeakMap()
export function mainRoutes(M = mainMap()) {
  if (M === shared && sharedRoutes) return sharedRoutes
  const { L, N, wholeNet, wholeWeight } = M
  const fleetNet = L.net.cut.size && wholeNet ? wholeNet : L.net
  // (the background cars' trips weigh the streets as the game does: index.js)
  L.roadWeight = smallStreets(L.roads, N)
  const town = mainTown(M), houses = town.allHouses
  L.speedLimit = mapLimits(L.roads, N, wholeNet?.roads, townAt(houses))
  // (by time at the trucks' top speed, as index.js: ways.js byLimit)
  const fleetTime = byLimit(fleetNet.roads, L.speedLimit, HEAVY, fleetNet === wholeNet ? wholeWeight : L.roadWeight)
  const bars = [], ways = planner(fleetNet.graph, { weight: fleetTime.weight, rates: fleetTime.rates, ok: r => r.kind !== 'e18' && !M.cutIds.has(r.id), motorway: motorwayOf(fleetNet.roads), bars })
  faceStreets(ways)
  // (the tips and haul tracks moved onto the map, on open ground off the streets and clear of the houses)
  const water = pictureWater(M.meta)
  placeDirt(ways, dirtClear({ water, roadD: L.roadD, laneD: L.laneD, hg: town.freeOf([]) }), { line: L.railLine, railD: L.railD, station: SITES.station, onPlot: (x, z) => onPlot(x, z, 10) }, water)
  L.stops = {}
  const st = placeStop(ways, new Map(fleetNet.roads.map(r => [r.id, r])))
  if (st) L.stops.busA = st
  const kit = routeKit(L, Object.fromEntries(fleetNet.roads.map(r => [r.id, clipToBoard(r.line, .2)])))
  const routes = { ...fleetRoutes(L, kit, ways), ...busRoutes(L, kit, ways, L.stops.busA) }
  if (M === shared) sharedRoutes = routes
  kits.set(routes, { kit, ways, bars })
  return routes
}

// The map with its traffic. opts.on: put the traffic on a map already built (mainMap()), which the test file may share:
// only for tests that leave the map itself as it is. Without it the map is built anew.
export function mainBoard(opts) {
  const M = opts?.on ?? buildMain(opts), { L } = M, scene = new THREE.Scene()
  // (fields for the tractors, when a test gives some: the map's own need the ground picture)
  if (opts?.fields) L.fields = opts.fields
  const routes = mainRoutes(M), K = kits.get(routes)
  const infra = { routes, closed: Object.assign(new Set(), { gen: 0 }), cutRoad() {}, refresh() {}, junctionRoutes: node => junctionRoutes(L, K.kit, node, { P: K.ways }) }
  // (the particles and the sounds: every call does nothing)
  const emit = new Proxy({}, { get: () => () => ({ set() {} }) })
  // (opts.rail: a railway for the trains, as infra.js buildRail gives the game: { path, portalS }; none by default)
  const vehicles = buildVehicles(L, scene, infra, opts?.rail ?? {}, emit, new Proxy({}, { get: () => () => {} }))
  vehicles.trucks?.set(4); vehicles.buses?.set(2); vehicles.dumpers?.set(3)
  return { ...M, scene, infra, vehicles }
}

// the villagers' road blocks on a board of mainBoard's, as index.js sets them up (protestplan.js); the detours are worked out at once
export function mainBlocks({ L, infra, vehicles }, { run = async steps => finish(steps) } = {}) {
  const { routes } = infra, { kit, ways, bars } = kits.get(routes)
  return createRoadblocks({
    roads: L.net.graph.roads, routes, planner: ways, bars, vehicles, y: s => L.roadY(s.x, s.z, s.id), run,
    remake: function* () { return { ...yield* fleetRoutesSteps(L, kit, ways), ...yield* busRoutesSteps(L, kit, ways, L.stops.busA) } },
    ok: (x, z) => !L.isWater(x, z),
  })
}

export function mainSea(M = mainMap()) {
  const { L, water } = M
  L.sdf ??= seaSdf(water, S)
  const p = fishSpot(L.sdf, oldAt(keep.fish.x, keep.fish.z))
  if (p) { FISH_SPOT.x = p[0]; FISH_SPOT.z = p[1] }
  return M
}

export function restoreMap() {
  if (!keep) return
  Object.assign(FISH_SPOT, keep.fish)
  for (const k of Object.keys(TIPS)) TIPS[k] = keep.tips[k]
  for (const k of Object.keys(HAULS)) HAULS[k] = keep.hauls[k]
  Object.assign(SITES, keep.sites); keep.dc.forEach((d, i) => { DC_SPOTS[i] = d }); TJ[0] = keep.tj[0]; TJ[1] = keep.tj[1]
  AIR.x = keep.air[0]; AIR.y = keep.air[1]; KREPPELBY[0] = keep.krep[0]; KREPPELBY[1] = keep.krep[1]; OLD_AT.f = keep.f
  setBoard(keep.board)
  setRoadActions({})
  keep = null; shared = null; sharedRoutes = null
}

// Open ground on map M for test roads: a box `w` east by `d` south from its corner O, on land, with no street, water
// or railway within `clear` of it, searched from the map's middle out so it is the same every run. Returns
// [O, [O.x + w, O.z]]: its north edge, a road along it.
export function openGround(M = mainMap(), { w = 80, d = 0, clear = 40 } = {}) {
  const { N, L, natural } = M, segs = Object.values(N.segs)
  const near = (x, z) => segs.some(s => s.pts.some(p => Math.abs(p[0] - x) < clear && Math.hypot(p[0] - x, p[1] - z) < clear))
  const ok = (x, z) => natural(x, z) > .5 && L.railD(x, z) > clear && !near(x, z)
  const pts = []
  for (let u = 0; u <= w; u += Math.min(20, w / 2 || 1)) for (let v = 0; v <= d; v += Math.min(20, d / 2 || 1)) pts.push([u, v])
  const cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2
  for (let r = 0; r < Math.max(S.x1 - S.x0, S.z1 - S.z0) / 2; r += 23) for (let k = 0; k < Math.max(1, r / 6); k++) {
    const t = k / Math.max(1, r / 6) * Math.PI * 2, x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r
    if (pts.every(([u, v]) => ok(x + u, z + v))) return [[x, z], [x + w, z]]
  }
  throw new Error('no open ground')
}
